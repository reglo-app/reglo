<?php

namespace App\Controller;

use App\Entity\IncidentReport;
use App\Entity\OrganizationRole;
use App\Entity\ReportStatus;
use App\Entity\User;
use App\Repository\IncidentReportRepository;
use App\Storage\ReportPhotoStorage;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/**
 * Reports received through the QR codes (US-20). Every role consults them;
 * administrators and members close them (readers are refused by
 * security.yaml) or turn them into an action: POST /api/actions with
 * "reportId". Another organization's report is never found
 * (OrganizationFilter).
 */
#[Route('/api/reports', name: 'report_')]
final class IncidentReportController
{
    public const ALREADY_HANDLED = 'Ce signalement a déjà été traité.';

    public function __construct(
        private readonly IncidentReportRepository $repository,
        private readonly EntityManagerInterface $entityManager,
        private readonly ReportPhotoStorage $photos,
    ) {
    }

    /** Latest first. Optional filter: status. */
    #[Route('', name: 'list', methods: ['GET'])]
    public function list(Request $request, #[CurrentUser] User $user): JsonResponse
    {
        $value = $request->query->getString('status');
        $status = ReportStatus::tryFrom($value);
        if (null === $status && '' !== $value) {
            return self::error('Ce filtre n\'existe pas.', 'invalid_filter');
        }

        return new JsonResponse(array_map(
            static fn (IncidentReport $report): array => self::view($report, $user),
            $this->repository->findLatest($status),
        ));
    }

    #[Route('/{id}', name: 'show', requirements: ['id' => '\d+'], methods: ['GET'])]
    public function show(int $id, #[CurrentUser] User $user): JsonResponse
    {
        $report = $this->repository->find($id);

        return null === $report ? self::notFound() : new JsonResponse(self::view($report, $user));
    }

    /** Always an image made by ReportPhotoStorage, never the file received. */
    #[Route('/{id}/photo', name: 'photo', requirements: ['id' => '\d+'], methods: ['GET'])]
    public function photo(int $id): Response
    {
        $fileName = $this->repository->find($id)?->getPhotoFile();
        if (null === $fileName || !is_file($this->photos->path($fileName))) {
            return self::notFound();
        }

        $response = new BinaryFileResponse($this->photos->path($fileName));
        $response->headers->set('Content-Type', 'image/webp');
        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->headers->set('Content-Security-Policy', "default-src 'none'; sandbox");
        $response->setPrivate();
        $response->headers->addCacheControlDirective('no-store');

        return $response;
    }

    /** Body: {"reason"}, required: others must understand why. */
    #[Route('/{id}/dismiss', name: 'dismiss', requirements: ['id' => '\d+'], methods: ['POST'])]
    public function dismiss(int $id, Request $request, #[CurrentUser] User $user): JsonResponse
    {
        $report = $this->repository->find($id);
        if (null === $report) {
            return self::notFound();
        }

        $reason = trim(JsonBody::string($request, 'reason'));
        if ('' === $reason) {
            return self::error('Expliquez en quelques mots pourquoi aucune action n\'est nécessaire.', 'invalid_reason');
        }
        if (mb_strlen($reason) > IncidentReport::REASON_MAX_LENGTH) {
            return self::error(\sprintf('Le motif ne doit pas dépasser %d caractères.', IncidentReport::REASON_MAX_LENGTH), 'invalid_reason');
        }
        if (ReportStatus::New !== $report->getStatus()) {
            return self::error(self::ALREADY_HANDLED, 'already_handled', Response::HTTP_CONFLICT);
        }

        $report->dismiss($reason, $user);
        $this->entityManager->flush();

        return new JsonResponse(self::view($report, $user));
    }

    /** A report closed by mistake waits to be handled again. */
    #[Route('/{id}/reopen', name: 'reopen', requirements: ['id' => '\d+'], methods: ['POST'])]
    public function reopen(int $id, #[CurrentUser] User $user): JsonResponse
    {
        $report = $this->repository->find($id);
        if (null === $report) {
            return self::notFound();
        }
        if (ReportStatus::Dismissed !== $report->getStatus()) {
            return self::error('Seul un signalement classé sans suite peut être rouvert.', 'not_dismissed', Response::HTTP_CONFLICT);
        }

        $report->reopen();
        $this->entityManager->flush();

        return new JsonResponse(self::view($report, $user));
    }

    /**
     * For good, with its photo: abusive content, or a person asking for
     * their data to be erased (GDPR). The action made from it stays.
     */
    #[Route('/{id}', name: 'delete', requirements: ['id' => '\d+'], methods: ['DELETE'])]
    #[IsGranted('ROLE_ADMIN')]
    public function delete(int $id): Response
    {
        $report = $this->repository->find($id);
        if (null === $report) {
            return self::notFound();
        }

        $photoFile = $report->getPhotoFile();
        $this->entityManager->remove($report);
        $this->entityManager->flush();
        if (null !== $photoFile) {
            $this->photos->delete($photoFile);
        }

        return new Response(status: Response::HTTP_NO_CONTENT);
    }

    /**
     * Shape of IncidentReport in web/src/lib/api/types.ts. The contact left
     * by the person is only for those who handle the reports.
     *
     * @return array<string, mixed>
     */
    private static function view(IncidentReport $report, User $user): array
    {
        $action = $report->getAction();

        return [
            'id' => (string) $report->getId(),
            'placeName' => $report->getPlaceName(),
            'kind' => $report->getKind()->value,
            'description' => $report->getDescription(),
            'contact' => OrganizationRole::Reader === $user->getOrganizationRole() ? null : $report->getContact(),
            'hasPhoto' => null !== $report->getPhotoFile(),
            'status' => $report->getStatus()->value,
            'createdAt' => $report->getCreatedAt()->format(\DATE_ATOM),
            'handledAt' => $report->getHandledAt()?->format(\DATE_ATOM),
            'handledBy' => DocumentView::person($report->getHandledBy()),
            'dismissReason' => $report->getDismissReason(),
            'action' => null === $action ? null : ['id' => (string) $action->getId(), 'title' => $action->getTitle()],
        ];
    }

    private static function error(string $message, string $code, int $status = Response::HTTP_UNPROCESSABLE_ENTITY): JsonResponse
    {
        return new JsonResponse(['error' => $message, 'code' => $code], $status);
    }

    private static function notFound(): JsonResponse
    {
        return self::error('Ce signalement n\'existe pas ou a été supprimé.', 'not_found', Response::HTTP_NOT_FOUND);
    }
}
