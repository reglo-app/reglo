<?php

namespace App\Tests\Controller;

use App\Controller\DiagnosticController;
use App\Diagnostic\Questionnaire;
use App\Entity\Organization;
use App\Entity\OrganizationRole;
use App\Entity\User;
use App\Onboarding\OnboardingGateListener;
use App\Platform\AccountProvisioner;
use App\Tests\DataServiceMock;
use App\Tests\Tenant\TenantIsolationTestCase;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Component\HttpClient\Response\MockResponse;

/**
 * Mandatory onboarding of a new client: profile of the organization, then
 * the first diagnostic, before anything else. Organization A has just been
 * created (onboarding pending); organization B uses REGLO already.
 */
final class OnboardingTest extends TenantIsolationTestCase
{
    private const PROFILE = ['name' => 'Atelier Martin', 'sector' => 'industry', 'headcount' => '10_49', 'siteCount' => '1'];

    protected function setUp(): void
    {
        parent::setUp();
        DataServiceMock::reset();
        $this->organizationA->requireOnboarding();
        $this->entityManager->flush();
    }

    public function testANewClientCreatedByTheRegloTeamStartsWithTheOnboarding(): void
    {
        $admin = static::getContainer()->get(AccountProvisioner::class)
            ->createOrganization('Globex', 'admin@globex.test', 'Camille', 'Martin');

        self::assertTrue($admin->getOrganization()?->isOnboardingPending());
        self::assertFalse($this->organizationB->isOnboardingPending());
    }

    public function testLoginAndCurrentUserTellTheWebAppTheOnboardingIsPending(): void
    {
        $this->requestAs($this->userA, 'GET', '/api/auth/me');
        self::assertResponseIsSuccessful();
        $me = $this->json();
        self::assertFalse($me['organization']['onboardingCompleted']);

        $this->requestAs($this->userB, 'GET', '/api/auth/me');
        self::assertTrue($this->json()['organization']['onboardingCompleted']);
    }

    public function testTheLoginAnswerSaysWhetherTheOnboardingIsPending(): void
    {
        $hasher = static::getContainer()->get('security.user_password_hasher');
        $this->userA->activate($hasher->hashPassword($this->userA, 'correct horse battery'));
        $this->entityManager->flush();

        $this->client->request('POST', '/api/auth/login', server: ['CONTENT_TYPE' => 'application/json'], content: json_encode(['email' => 'admin@a.test', 'password' => 'correct horse battery'], \JSON_THROW_ON_ERROR));

        self::assertResponseIsSuccessful();
        self::assertTrue($this->json()['onboardingPending']);
    }

    /**
     * @return iterable<string, array{string, string}>
     */
    public static function closedRoutes(): iterable
    {
        yield 'actions' => ['GET', '/api/actions'];
        yield 'create an action' => ['POST', '/api/actions'];
        yield 'documents' => ['GET', '/api/documents'];
        yield 'members' => ['GET', '/api/users'];
        yield 'invitations' => ['GET', '/api/invitations'];
        yield 'invite' => ['POST', '/api/invitations'];
        yield 'history' => ['GET', '/api/diagnostics'];
        yield 'trainings' => ['GET', '/api/trainings'];
        yield 'news' => ['GET', '/api/news'];
        yield 'reports' => ['GET', '/api/reports'];
        yield 'audit dossier' => ['GET', '/api/audit-dossier'];
    }

    #[DataProvider('closedRoutes')]
    public function testTheAdministratorReachesNothingElseUntilTheDiagnosticIsSubmitted(string $method, string $uri): void
    {
        $this->requestAs($this->userA, $method, $uri, 'GET' === $method ? null : []);

        self::assertResponseStatusCodeSame(403);
        self::assertSame(['error' => OnboardingGateListener::ADMIN_MESSAGE, 'code' => 'onboarding_required'], $this->json());
    }

    #[DataProvider('closedRoutes')]
    public function testAnotherOrganizationIsNotAffected(string $method, string $uri): void
    {
        $this->requestAs($this->userB, $method, $uri, 'GET' === $method ? null : []);

        self::assertNotSame(403, $this->client->getResponse()->getStatusCode());
    }

    /**
     * @return iterable<string, array{OrganizationRole}>
     */
    public static function otherRoles(): iterable
    {
        yield 'member' => [OrganizationRole::Member];
        yield 'reader' => [OrganizationRole::Reader];
    }

    #[DataProvider('otherRoles')]
    public function testOtherMembersWaitForTheDiagnosticButKeepTheirAccount(OrganizationRole $role): void
    {
        $colleague = $this->colleague($role);

        foreach (['/api/questionnaire', '/api/diagnostics/current', '/api/diagnostics/latest/result', '/api/actions'] as $uri) {
            $this->requestAs($colleague, 'GET', $uri);
            self::assertResponseStatusCodeSame(403, $uri);
            self::assertSame(['error' => OnboardingGateListener::MEMBER_MESSAGE, 'code' => 'onboarding_pending'], $this->json());
        }
        $this->requestAs($colleague, 'PUT', '/api/diagnostics/current/answers', ['questionId' => 'quality.pilotage.01', 'value' => 'yes']);
        self::assertResponseStatusCodeSame(403);

        // Own account (and personal data, GDPR) and where the onboarding stands
        $this->requestAs($colleague, 'GET', '/api/auth/me');
        self::assertResponseIsSuccessful();
        $this->requestAs($colleague, 'GET', '/api/me/export');
        self::assertResponseIsSuccessful();
        $this->requestAs($colleague, 'GET', '/api/organization');
        self::assertResponseIsSuccessful();
        self::assertFalse($this->json()['onboardingCompleted']);
    }

    public function testTheAdministratorDescribesTheOrganization(): void
    {
        $this->requestAs($this->userA, 'PATCH', '/api/organization', self::PROFILE);

        self::assertResponseIsSuccessful();
        self::assertSame([
            'id' => (string) $this->organizationA->getId(),
            'name' => 'Atelier Martin',
            'sector' => 'industry',
            'headcount' => '10_49',
            'siteCount' => '1',
            'onboardingCompleted' => false,
        ], $this->json());
        self::assertSame(
            ['name' => 'Atelier Martin', 'sector' => 'industry', 'headcount' => '10_49', 'site_count' => '1'],
            $this->connection()->fetchAssociative('SELECT name, sector, headcount, site_count FROM organization WHERE id = ?', [$this->organizationA->getId()]),
        );
        // Only its own organization: B is untouched.
        self::assertNull($this->connection()->fetchOne('SELECT sector FROM organization WHERE id = ?', [$this->organizationB->getId()]));
    }

    public function testInvalidValuesAreRefusedFieldByField(): void
    {
        $this->requestAs($this->userA, 'PATCH', '/api/organization', ['name' => '  ', 'sector' => 'mining', 'headcount' => 12, 'siteCount' => null]);

        self::assertResponseStatusCodeSame(422);
        $body = $this->json();
        self::assertSame('invalid_organization', $body['code']);
        self::assertSame(['name', 'sector', 'headcount', 'siteCount'], array_keys($body['fields']));
        self::assertSame('Organization A', $this->connection()->fetchOne('SELECT name FROM organization WHERE id = ?', [$this->organizationA->getId()]));
    }

    public function testTheNameOfAnotherOrganizationIsRefused(): void
    {
        $this->requestAs($this->userA, 'PATCH', '/api/organization', ['name' => 'organization b'] + self::PROFILE);

        self::assertResponseStatusCodeSame(422);
        self::assertSame('Une organisation porte déjà ce nom.', $this->json()['fields']['name']);
    }

    /**
     * @return iterable<string, array{OrganizationRole, bool}>
     */
    public static function rolesForTheProfile(): iterable
    {
        yield 'member, onboarding pending' => [OrganizationRole::Member, true];
        yield 'reader, onboarding pending' => [OrganizationRole::Reader, true];
        yield 'member, onboarding done' => [OrganizationRole::Member, false];
        yield 'reader, onboarding done' => [OrganizationRole::Reader, false];
    }

    #[DataProvider('rolesForTheProfile')]
    public function testOnlyAnAdministratorChangesTheProfile(OrganizationRole $role, bool $pending): void
    {
        if (!$pending) {
            $this->organizationA->completeOnboarding(new \DateTimeImmutable());
            $this->entityManager->flush();
        }

        $this->requestAs($this->colleague($role), 'PATCH', '/api/organization', self::PROFILE);

        self::assertResponseStatusCodeSame(403);
        self::assertNull($this->connection()->fetchOne('SELECT sector FROM organization WHERE id = ?', [$this->organizationA->getId()]));
    }

    public function testAPlatformAdministratorHasNoOrganizationHere(): void
    {
        $platformAdmin = $this->createUser('team@reglo.test', null);
        $this->entityManager->flush();

        $this->requestAs($platformAdmin, 'GET', '/api/organization');

        self::assertResponseStatusCodeSame(403);
        self::assertSame('no_organization', $this->json()['code']);
    }

    public function testTheDiagnosticCannotBeSubmittedBeforeTheProfile(): void
    {
        $this->answerEverything();

        $this->requestAs($this->userA, 'POST', '/api/diagnostics/current/submit');

        self::assertResponseStatusCodeSame(409);
        self::assertSame(['error' => DiagnosticController::PROFILE_INCOMPLETE, 'code' => 'organization_incomplete'], $this->json());
        self::assertTrue($this->isPending($this->organizationA));
    }

    public function testTheFirstDiagnosticEndsTheOnboardingForTheWholeOrganization(): void
    {
        $member = $this->colleague(OrganizationRole::Member);
        $this->requestAs($this->userA, 'PATCH', '/api/organization', self::PROFILE);
        $this->answerEverything();

        $this->requestAs($this->userA, 'POST', '/api/diagnostics/current/submit');

        self::assertResponseIsSuccessful();
        self::assertFalse($this->isPending($this->organizationA));
        self::assertNotNull($this->connection()->fetchOne('SELECT onboarding_completed_at FROM organization WHERE id = ?', [$this->organizationA->getId()]));

        $this->requestAs($this->userA, 'GET', '/api/diagnostics/latest/result');
        self::assertResponseIsSuccessful();
        self::assertSame(62.5, $this->json()['score']['global']);

        // The whole app is open now, to the administrator and to the others
        $this->requestAs($this->userA, 'GET', '/api/invitations');
        self::assertResponseIsSuccessful();
        $this->requestAs($member, 'GET', '/api/actions');
        self::assertResponseIsSuccessful();
    }

    public function testAFailedScoreKeepsTheOnboardingPending(): void
    {
        $this->requestAs($this->userA, 'PATCH', '/api/organization', self::PROFILE);
        $this->answerEverything();
        DataServiceMock::$handler = static fn (): MockResponse => new MockResponse('{}', ['http_code' => 500]);

        $this->requestAs($this->userA, 'POST', '/api/diagnostics/current/submit');

        self::assertResponseStatusCodeSame(503);
        self::assertTrue($this->isPending($this->organizationA));
    }

    private function colleague(OrganizationRole $role): User
    {
        $user = $this->createUser($role->value.'@a.test', $this->organizationA)->setOrganizationRole($role);
        $this->entityManager->flush();

        return $user;
    }

    private function isPending(Organization $organization): bool
    {
        return (bool) $this->connection()->fetchOne('SELECT onboarding_pending FROM organization WHERE id = ?', [$organization->getId()]);
    }

    private function answerEverything(): void
    {
        foreach (static::getContainer()->get(Questionnaire::class)->toArray()['pillars'] as $pillar) {
            foreach ($pillar['themes'] as $theme) {
                foreach ($theme['questions'] as $question) {
                    $this->requestAs($this->userA, 'PUT', '/api/diagnostics/current/answers', [
                        'questionId' => $question['id'],
                        'value' => match ($question['type']) {
                            'yes_no' => 'yes',
                            'scale' => 0,
                            'single_choice' => $question['options'][0]['id'],
                            'multi_choice' => [],
                            default => 'Texte',
                        },
                    ]);
                    self::assertResponseIsSuccessful();
                }
            }
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function json(): array
    {
        return (array) json_decode((string) $this->client->getResponse()->getContent(), true, flags: \JSON_THROW_ON_ERROR);
    }
}
