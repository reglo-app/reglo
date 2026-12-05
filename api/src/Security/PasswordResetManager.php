<?php

namespace App\Security;

use App\Entity\PasswordResetToken;
use App\Entity\User;
use App\Repository\PasswordResetTokenRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * Issues and resolves single-use password reset tokens (US-02). The plain
 * token is only sent in the e-mail, the database keeps its SHA-256 hash.
 */
final class PasswordResetManager
{
    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly PasswordResetTokenRepository $repository,
        #[Autowire(param: 'app.password_reset_ttl')]
        private readonly int $ttl,
    ) {
    }

    /**
     * Replaces the previous links of the user: only the latest one works.
     */
    public function issue(User $user): string
    {
        $this->repository->deleteAllForUser($user);

        $plainToken = bin2hex(random_bytes(32));
        $expiresAt = new \DateTimeImmutable(\sprintf('+%d seconds', $this->ttl));

        $this->entityManager->persist(new PasswordResetToken($user, self::hash($plainToken), $expiresAt));
        $this->entityManager->flush();

        return $plainToken;
    }

    /**
     * Returns the stored token if it exists, is not expired and its user can
     * log in (activated).
     */
    public function findValid(string $plainToken): ?PasswordResetToken
    {
        $token = '' === $plainToken ? null : $this->repository->findOneByTokenHash(self::hash($plainToken));

        if (null === $token || $token->isExpired() || !$token->getUser()->isActivated()) {
            return null;
        }

        return $token;
    }

    /**
     * Deletes every link of the user once the new password is set.
     */
    public function consume(PasswordResetToken $token): void
    {
        $this->repository->deleteAllForUser($token->getUser());
    }

    /**
     * When the latest link of the user was sent, or null.
     */
    public function latestFor(User $user): ?\DateTimeImmutable
    {
        return $this->repository->findLatestForUser($user)?->getCreatedAt();
    }

    public static function hash(string $plainToken): string
    {
        return hash('sha256', $plainToken);
    }
}
