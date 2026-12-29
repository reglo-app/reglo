<?php

namespace App\Controller;

use App\Mailer\PasswordResetMailer;
use App\Repository\UserRepository;
use App\Security\AccessTokenManager;
use App\Security\LoginRateLimiter;
use App\Security\PasswordPolicy;
use App\Security\PasswordResetManager;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Log\LoggerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Forgotten password (US-02). Public routes: the link of the e-mail is the
 * proof of identity. The request never tells whether an account exists.
 */
#[Route('/api/password', name: 'password_')]
final class PasswordResetController
{
    public const INVALID_LINK = 'Ce lien de réinitialisation a expiré ou a déjà été utilisé.';

    /** A new link can be asked at most once per period, in seconds. */
    public const RESEND_COOLDOWN = 60;

    public function __construct(
        private readonly PasswordResetManager $resetManager,
    ) {
    }

    /**
     * Body: {"email"}. Always 202: the same answer whether the account
     * exists, is not activated yet or was just sent a link.
     */
    #[Route('/forgot', name: 'forgot', methods: ['POST'])]
    public function forgot(Request $request, UserRepository $users, PasswordResetMailer $mailer, LoggerInterface $logger): Response
    {
        $user = $users->findOneByEmail(JsonBody::string($request, 'email'));
        $latest = null === $user ? null : $this->resetManager->latestFor($user);
        $tooSoon = null !== $latest && $latest > new \DateTimeImmutable(\sprintf('-%d seconds', self::RESEND_COOLDOWN));

        if (null !== $user && $user->isActivated() && !$tooSoon) {
            try {
                $mailer->sendResetLink($user);
            } catch (TransportExceptionInterface $exception) {
                $logger->error('Password reset e-mail could not be sent.', ['exception' => $exception]);
            }
        }

        return new Response(status: Response::HTTP_ACCEPTED);
    }

    /**
     * Lets the web app show the right screen before the user types anything.
     */
    #[Route('/check', name: 'check', methods: ['POST'])]
    public function check(Request $request): JsonResponse
    {
        $token = $this->resetManager->findValid(JsonBody::string($request, 'token'));

        return null === $token
            ? self::invalidLink()
            : new JsonResponse(['email' => $token->getUser()->getEmail()]);
    }

    /**
     * Body: {"token", "password"}. Every session of the user is closed, the
     * login is unblocked after too many failures and a notice is sent.
     */
    #[Route('/reset', name: 'reset', methods: ['POST'])]
    public function reset(
        Request $request,
        UserPasswordHasherInterface $passwordHasher,
        AccessTokenManager $accessTokens,
        LoginRateLimiter $loginLimiter,
        EntityManagerInterface $entityManager,
        PasswordResetMailer $mailer,
        LoggerInterface $logger,
    ): Response {
        $token = $this->resetManager->findValid(JsonBody::string($request, 'token'));
        if (null === $token) {
            return self::invalidLink();
        }

        $password = JsonBody::string($request, 'password');
        if (!PasswordPolicy::isAcceptable($password)) {
            return new JsonResponse(['error' => PasswordPolicy::errorMessage(), 'code' => 'weak_password'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $user = $token->getUser();
        $user->setPassword($passwordHasher->hashPassword($user, $password));
        $this->resetManager->consume($token);
        $accessTokens->revokeAllForUser($user);
        $entityManager->flush();
        $loginLimiter->clear($user->getEmail());

        try {
            $mailer->sendPasswordChangedNotice($user);
        } catch (TransportExceptionInterface $exception) {
            // The password is changed all the same: only the notice is lost.
            $logger->error('Password changed notice could not be sent.', ['exception' => $exception]);
        }

        return new Response(status: Response::HTTP_NO_CONTENT);
    }

    private static function invalidLink(): JsonResponse
    {
        return new JsonResponse(['error' => self::INVALID_LINK, 'code' => 'invalid_token'], Response::HTTP_GONE);
    }
}
