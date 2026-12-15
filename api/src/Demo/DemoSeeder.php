<?php

namespace App\Demo;

use App\Diagnostic\Questionnaire;
use App\Diagnostic\ScoreCalculator;
use App\Entity\Action;
use App\Entity\ActionStatus;
use App\Entity\Diagnostic;
use App\Entity\Document;
use App\Entity\DocumentAccess;
use App\Entity\DocumentAccessKind;
use App\Entity\IncidentReport;
use App\Entity\LessonCompletion;
use App\Entity\Organization;
use App\Entity\QuestionDocument;
use App\Entity\ReportingPlace;
use App\Entity\User;
use App\Pdf\PdfRenderer;
use App\Platform\OrganizationEraser;
use App\Repository\OrganizationRepository;
use App\Storage\DocumentStorage;
use App\Training\TrainingCatalog;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\Clock\ClockInterface;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

/**
 * Creates the demo organization (DemoData) with a story: a first
 * diagnostic 3 months ago, actions done since, a better second diagnostic,
 * late actions and documents to renew. The scores are computed by the data
 * service, like in the application. No e-mail is sent.
 *
 * Every date is set relative to today, so the demo always looks current.
 * Only the demo organization is touched.
 */
final class DemoSeeder
{
    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly OrganizationRepository $organizations,
        private readonly OrganizationEraser $eraser,
        private readonly UserPasswordHasherInterface $passwordHasher,
        private readonly Questionnaire $questionnaire,
        private readonly ScoreCalculator $scoreCalculator,
        private readonly DocumentStorage $storage,
        private readonly PdfRenderer $renderer,
        private readonly TrainingCatalog $catalog,
        private readonly ClockInterface $clock,
    ) {
    }

    public function exists(): ?Organization
    {
        return $this->organizations->findOneBy(['name' => DemoData::ORGANIZATION]);
    }

    /**
     * Deletes the demo organization with its accounts, data and files.
     */
    public function erase(): void
    {
        $organization = $this->exists();
        if (null !== $organization) {
            $this->eraser->erase($organization);
            // The database deleted the rest in cascade: forget what was loaded.
            $this->entityManager->clear();
        }
    }

    /**
     * @return list<array{email: string, name: string, role: string}> the accounts created
     *
     * @throws \App\Diagnostic\ScoreUnavailableException when the data service fails
     */
    public function seed(string $plainPassword): array
    {
        if (null !== $this->exists()) {
            throw new \LogicException('The demo organization already exists.');
        }

        $organization = new Organization(DemoData::ORGANIZATION);
        $this->entityManager->persist($organization);
        $users = $this->createTeam($organization, $plainPassword);
        $this->entityManager->flush();

        $main = $users[DemoData::MAIN_USER];
        $first = $this->submitDiagnostic($organization, $main, DemoData::FIRST_ANSWERS);
        $actions = $this->createActions($organization, $users);
        $documents = $this->createDocuments($organization, $users, $actions);
        $second = $this->submitDiagnostic($organization, $main, array_merge(DemoData::FIRST_ANSWERS, DemoData::SECOND_ANSWERS_CHANGES));
        $this->completeLessons($users);
        $this->recordAccesses($users, $documents);

        $this->setDates($organization, $users, $first, $second, $actions, $documents);
        $this->createReports($organization, $main, $actions);

        $accounts = [];
        foreach (DemoData::TEAM as $key => [$firstName, $lastName, , $role]) {
            $accounts[] = ['email' => $users[$key]->getEmail(), 'name' => $firstName.' '.$lastName, 'role' => $role->value];
        }

        return $accounts;
    }

    /**
     * @return array<string, User>
     */
    private function createTeam(Organization $organization, string $plainPassword): array
    {
        $users = [];
        $hash = null;
        foreach (DemoData::TEAM as $key => [$firstName, $lastName, $jobTitle, $role]) {
            $user = new User(self::email($firstName, $lastName));
            // One hash for everybody: hashing is slow on purpose.
            $hash ??= $this->passwordHasher->hashPassword($user, $plainPassword);
            $user->setName($firstName, $lastName)
                ->setJobTitle($jobTitle)
                ->setOrganization($organization)
                ->setOrganizationRole($role)
                ->activate($hash);
            $this->entityManager->persist($user);
            $users[$key] = $user;
        }

        return $users;
    }

    /**
     * @param array<string, mixed> $answers
     */
    private function submitDiagnostic(Organization $organization, User $by, array $answers): Diagnostic
    {
        $diagnostic = new Diagnostic($organization, $this->questionnaire->version(), $by);
        foreach ($answers as $questionId => $value) {
            $error = $this->questionnaire->answerError($questionId, $value, false);
            if (null !== $error) {
                throw new \LogicException(\sprintf('Demo answer to "%s": %s', $questionId, $error));
            }
            $diagnostic->answer($questionId, $value, false, $by);
        }
        $this->entityManager->persist($diagnostic);
        $this->entityManager->flush();

        $diagnostic->submit($this->scoreCalculator->compute($diagnostic));
        $this->entityManager->flush();

        return $diagnostic;
    }

    /**
     * @param array<string, User> $users
     *
     * @return array<string, Action>
     */
    private function createActions(Organization $organization, array $users): array
    {
        $actions = [];
        foreach (DemoData::ACTIONS as $key => [$title, $pillar, $type, $dueDay, $assignee, $status]) {
            $action = new Action($organization, $title, DemoData::ACTION_DESCRIPTIONS[$key], $pillar, $type, $this->day($dueDay), $users[$assignee], $users[DemoData::MAIN_USER]);
            // Step by step, like on the board: the history keeps every move.
            foreach (ActionStatus::cases() as $step) {
                if ($step === $action->getStatus() || array_search($step, ActionStatus::cases(), true) > array_search($status, ActionStatus::cases(), true)) {
                    continue;
                }
                $action->moveTo($step, $users[$assignee]);
            }
            $this->entityManager->persist($action);
            $actions[$key] = $action;
        }
        $this->entityManager->flush();

        return $actions;
    }

    /**
     * @param array<string, User>   $users
     * @param array<string, Action> $actions
     *
     * @return array<string, Document>
     */
    private function createDocuments(Organization $organization, array $users, array $actions): array
    {
        $documents = [];
        foreach (DemoData::DOCUMENTS as $fileName => [$title, $pillar, $author, , $validDay, $questionId, $actionKey, $lines]) {
            $isCsv = str_ends_with($fileName, '.csv');
            $content = $isCsv
                ? implode("\n", $lines)."\n"
                : $this->renderer->render('pdf/demo_document.html.twig', [
                    'title' => $title,
                    'organization' => $organization->getName(),
                    'pillar' => $pillar->label(),
                    'paragraphs' => $lines,
                ]);

            $storedName = bin2hex(random_bytes(16));
            file_put_contents($this->storage->path($storedName), $content);

            $document = new Document($organization, $fileName, $storedName, $isCsv ? 'text/csv' : 'application/pdf', \strlen($content), $pillar, $users[$author]);
            $document->setValidUntil(null === $validDay ? null : $this->day($validDay));
            $this->entityManager->persist($document);
            if (null !== $questionId) {
                $this->entityManager->persist(new QuestionDocument($document, $questionId, $users[$author]));
            }
            if (null !== $actionKey) {
                $actions[$actionKey]->attachDocument($document);
            }
            $documents[$fileName] = $document;
        }
        $this->entityManager->flush();

        return $documents;
    }

    /**
     * @param array<string, User> $users
     */
    private function completeLessons(array $users): void
    {
        foreach (DemoData::LESSONS as $userKey => $courses) {
            foreach ($courses as $courseId => $lessonIds) {
                foreach ($lessonIds as $lessonId) {
                    if (null !== $this->catalog->lesson($courseId, $lessonId)) {
                        $this->entityManager->persist(new LessonCompletion($users[$userKey], $courseId, $lessonId));
                    }
                }
            }
        }
        $this->entityManager->flush();
    }

    /**
     * @param array<string, User>     $users
     * @param array<string, Document> $documents
     */
    private function recordAccesses(array $users, array $documents): void
    {
        foreach (DemoData::ACCESSES as [$userKey, $fileName, $kind]) {
            $this->entityManager->persist(new DocumentAccess($documents[$fileName], $users[$userKey], DocumentAccessKind::from($kind)));
        }
        $this->entityManager->flush();
    }

    /**
     * Places with their QR code and reports received from them (US-20),
     * handled by the main user the day after.
     *
     * @param array<string, Action> $actions
     */
    private function createReports(Organization $organization, User $by, array $actions): void
    {
        $places = [];
        foreach (DemoData::PLACES as $name) {
            $places[$name] = new ReportingPlace($organization, $name);
            $this->entityManager->persist($places[$name]);
        }

        $reports = [];
        foreach (DemoData::REPORTS as $index => [$place, $kind, $description, $contact, , $actionKey, $reason]) {
            $report = new IncidentReport($places[$place], $kind, $description, $contact, null);
            if (null !== $actionKey) {
                $report->convertTo($actions[$actionKey], $by);
            } elseif (null !== $reason) {
                $report->dismiss($reason, $by);
            }
            $this->entityManager->persist($report);
            $reports[$index] = $report;
        }
        $this->entityManager->flush();

        $connection = $this->entityManager->getConnection();
        foreach (DemoData::REPORTS as $index => [, , , , $day]) {
            // Today's report: a moment ago, never later in the day
            $receivedAt = 0 === $day ? $this->clock->now()->modify('-10 minutes') : $this->moment($day, 8);
            $connection->executeStatement(
                'UPDATE incident_report SET created_at = :received, handled_at = CASE WHEN handled_at IS NULL THEN NULL ELSE CAST(:handled AS TIMESTAMP) END WHERE id = :id',
                ['received' => $receivedAt->format('Y-m-d H:i:sP'), 'handled' => $this->moment($day + 1, 11)->format('Y-m-d H:i:sP'), 'id' => $reports[$index]->getId()],
            );
        }
    }

    /**
     * The entities are dated "now" when created: plain SQL moves them to
     * the days of the story.
     *
     * @param array<string, User>     $users
     * @param array<string, Action>   $actions
     * @param array<string, Document> $documents
     */
    private function setDates(Organization $organization, array $users, Diagnostic $first, Diagnostic $second, array $actions, array $documents): void
    {
        $connection = $this->entityManager->getConnection();
        $update = function (string $sql, array $parameters) use ($connection): void {
            $connection->executeStatement($sql, array_map(
                static fn (mixed $value): mixed => $value instanceof \DateTimeImmutable ? $value->format('Y-m-d H:i:sP') : $value,
                $parameters,
            ));
        };

        $created = $this->moment(DemoData::CREATED_DAY, 9);
        $update('UPDATE organization SET created_at = ? WHERE id = ?', [$created, $organization->getId()]);
        foreach (DemoData::TEAM as $key => [, , , , $seenDay]) {
            // Every demo account is activated, so each role can be shown;
            // "never seen" only leaves the last activity empty.
            $update('UPDATE app_user SET created_at = ?, activated_at = ?, last_seen_at = ? WHERE id = ?', [
                $created,
                $created,
                null === $seenDay ? null : $this->moment(-$seenDay, 16),
                $users[$key]->getId(),
            ]);
        }

        foreach ([[$first, DemoData::FIRST_DIAGNOSTIC_DAY], [$second, DemoData::SECOND_DIAGNOSTIC_DAY]] as [$diagnostic, $day]) {
            $start = $this->moment($day - 2, 10);
            $submitted = $this->moment($day, 15);
            $update('UPDATE diagnostic SET started_at = ?, updated_at = ?, submitted_at = ? WHERE id = ?', [$start, $submitted, $submitted, $diagnostic->getId()]);
            $update('UPDATE diagnostic_answer SET answered_at = ? WHERE diagnostic_id = ?', [$start, $diagnostic->getId()]);
        }

        foreach (DemoData::ACTIONS as $key => [, , , $dueDay, , , $createdDay]) {
            $action = $actions[$key];
            $createdAt = $this->moment($createdDay, 11);
            // Moves spread between the creation and the day before the due
            // date (or yesterday), so a done action is done in time.
            // The first change is the creation itself.
            $lastDay = min($dueDay - 1, -1);
            $changes = $action->getStatusChanges()->toArray();
            $created = array_shift($changes);
            \assert(null !== $created);
            $update('UPDATE action_status_change SET changed_at = ? WHERE id = ?', [$createdAt, $created->getId()]);
            $updatedAt = $createdAt;
            foreach ($changes as $index => $change) {
                $day = $createdDay + intdiv(($lastDay - $createdDay) * ($index + 1), \count($changes));
                $updatedAt = $this->moment(max($day, $createdDay), 14);
                $update('UPDATE action_status_change SET changed_at = ? WHERE id = ?', [$updatedAt, $change->getId()]);
            }
            $update('UPDATE qhse_action SET created_at = ?, updated_at = ? WHERE id = ?', [$createdAt, $updatedAt, $action->getId()]);
        }

        foreach (DemoData::DOCUMENTS as $fileName => [, , , $addedDay]) {
            $update('UPDATE document SET created_at = ? WHERE id = ?', [$this->moment($addedDay, 10), $documents[$fileName]->getId()]);
            $update('UPDATE question_document SET linked_at = ? WHERE document_id = ?', [$this->moment($addedDay, 10), $documents[$fileName]->getId()]);
        }
        foreach (DemoData::ACCESSES as [$userKey, $fileName, , $day]) {
            $update('UPDATE document_access SET accessed_at = ? WHERE document_id = ? AND accessed_by_id = ?', [$this->moment($day, 11), $documents[$fileName]->getId(), $users[$userKey]->getId()]);
        }

        // Lessons followed between the two diagnostics.
        $update('UPDATE lesson_completion SET completed_at = ? WHERE organization_id = ?', [$this->moment(-30, 12), $organization->getId()]);
    }

    /** A day relative to today, at midnight (due dates, validity). */
    private function day(int $days): \DateTimeImmutable
    {
        return $this->today()->modify(\sprintf('%+d days', $days));
    }

    /** A moment of a day relative to today, in France. */
    private function moment(int $days, int $hour): \DateTimeImmutable
    {
        return $this->day($days)->setTime($hour, 0);
    }

    private function today(): \DateTimeImmutable
    {
        return $this->clock->now()->setTimezone(new \DateTimeZone('Europe/Paris'))->setTime(0, 0);
    }

    /** "Océane Mercier" => "oceane.mercier@atelier-demo.test". */
    public static function email(string $firstName, string $lastName): string
    {
        // Not iconv: its transliteration depends on the C library (Alpine).
        $ascii = static fn (string $text): string => strtr(mb_strtolower($text), ['é' => 'e', 'è' => 'e', 'ê' => 'e', 'ë' => 'e', 'î' => 'i', 'ï' => 'i', 'ô' => 'o', 'ç' => 'c', 'à' => 'a']);

        return \sprintf('%s.%s@%s', $ascii($firstName), $ascii($lastName), DemoData::EMAIL_DOMAIN);
    }
}
