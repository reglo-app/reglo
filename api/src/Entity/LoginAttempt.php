<?php

namespace App\Entity;

use App\Repository\LoginAttemptRepository;
use Doctrine\ORM\Mapping as ORM;

/**
 * Failed logins in a row on one e-mail address (US-02), whether an account
 * exists or not. The address itself is not stored, only its keyed hash.
 *
 * Read and written with atomic queries only (see LoginAttemptRepository).
 */
#[ORM\Entity(repositoryClass: LoginAttemptRepository::class)]
#[ORM\Table(name: 'login_attempt')]
#[ORM\Index(name: 'idx_login_attempt_last_attempt_at', columns: ['last_attempt_at'])]
class LoginAttempt
{
    public function __construct(
        #[ORM\Id]
        #[ORM\Column(length: 64)]
        private string $emailHash,

        #[ORM\Column]
        private int $failures,

        #[ORM\Column]
        private \DateTimeImmutable $lastAttemptAt,

        #[ORM\Column(nullable: true)]
        private ?\DateTimeImmutable $blockedUntil = null,
    ) {
    }

    public function getEmailHash(): string
    {
        return $this->emailHash;
    }

    public function getFailures(): int
    {
        return $this->failures;
    }

    public function getLastAttemptAt(): \DateTimeImmutable
    {
        return $this->lastAttemptAt;
    }

    public function getBlockedUntil(): ?\DateTimeImmutable
    {
        return $this->blockedUntil;
    }
}
