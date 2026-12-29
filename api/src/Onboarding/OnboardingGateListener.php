<?php

namespace App\Onboarding;

use App\Entity\User;
use Symfony\Bundle\SecurityBundle\Security;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\KernelEvents;

/**
 * Mandatory onboarding of a new client: until its first diagnostic is
 * submitted, its administrators can only reach what the onboarding needs
 * (profile of the organization, questionnaire, diagnostic, score), and its
 * other members only their own account. Checked here, for every API route,
 * so a new route is closed by default. Runs after the firewall (priority 8).
 */
#[AsEventListener(event: KernelEvents::REQUEST, priority: 4)]
final class OnboardingGateListener
{
    public const ADMIN_MESSAGE = 'Terminez d\'abord la mise en route de votre organisation : le diagnostic QHSE est obligatoire.';
    public const MEMBER_MESSAGE = 'Votre organisation termine sa mise en route. Vous aurez accès à REGLO dès que le diagnostic QHSE sera validé.';

    /**
     * Open to every member: own account (profile, password, personal data,
     * logout) and the organization, to know where the onboarding stands.
     *
     * @var list<array{string, string}> [methods regex, path regex]
     */
    private const EVERYONE = [
        ['.*', '#^/api/(auth|me)(/|$)#'],
        ['GET', '#^/api/organization$#'],
    ];

    /** Open to the administrators: the steps of the onboarding. */
    private const ADMINISTRATORS = [
        ['PATCH', '#^/api/organization$#'],
        ['GET', '#^/api/questionnaire$#'],
        ['GET', '#^/api/diagnostics/current$#'],
        ['PUT', '#^/api/diagnostics/current/answers$#'],
        ['POST', '#^/api/diagnostics/current/submit$#'],
        ['GET', '#^/api/diagnostics/latest/result$#'],
    ];

    public function __construct(
        private readonly Security $security,
    ) {
    }

    public function __invoke(RequestEvent $event): void
    {
        $request = $event->getRequest();
        $path = $request->getPathInfo();

        if (!$event->isMainRequest() || !str_starts_with($path, '/api/')) {
            return;
        }

        $user = $this->security->getUser();
        if (!$user instanceof User || true !== $user->getOrganization()?->isOnboardingPending()) {
            return;
        }

        $method = $request->getMethod();
        $isAdmin = $this->security->isGranted('ROLE_ADMIN');

        if (self::allows(self::EVERYONE, $method, $path) || ($isAdmin && self::allows(self::ADMINISTRATORS, $method, $path))) {
            return;
        }

        $event->setResponse(new JsonResponse(
            $isAdmin
                ? ['error' => self::ADMIN_MESSAGE, 'code' => 'onboarding_required']
                : ['error' => self::MEMBER_MESSAGE, 'code' => 'onboarding_pending'],
            Response::HTTP_FORBIDDEN,
        ));
    }

    /**
     * @param list<array{string, string}> $rules
     */
    private static function allows(array $rules, string $method, string $path): bool
    {
        foreach ($rules as [$methods, $pattern]) {
            if (1 === preg_match('#^('.$methods.')$#', $method) && 1 === preg_match($pattern, $path)) {
                return true;
            }
        }

        return false;
    }
}
