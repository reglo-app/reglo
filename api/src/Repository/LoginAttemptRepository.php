<?php

namespace App\Repository;

use App\Entity\LoginAttempt;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<LoginAttempt>
 */
class LoginAttemptRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, LoginAttempt::class);
    }

    /**
     * Counts an attempt and returns the new count, or null when the address
     * is blocked: a refused attempt changes nothing, so it never makes the
     * block longer.
     *
     * One single statement: attempts sent at the same time are counted one
     * by one and cannot get past the limit.
     *
     * @param array<int, \DateTimeImmutable> $blocks end of the block by
     *                                               number of failures
     */
    public function countAttempt(string $emailHash, \DateTimeImmutable $now, int $step, array $blocks): ?int
    {
        $cases = '';
        $parameters = ['hash' => $emailHash, 'now' => $now, 'step' => $step];
        $types = ['now' => Types::DATETIME_IMMUTABLE, 'step' => Types::INTEGER];
        krsort($blocks);
        foreach ($blocks as $failures => $until) {
            $cases .= \sprintf(' WHEN login_attempt.failures + 1 >= :failures%1$d THEN CAST(:until%1$d AS TIMESTAMP)', $failures);
            $parameters['failures'.$failures] = $failures;
            $parameters['until'.$failures] = $until;
            $types['failures'.$failures] = Types::INTEGER;
            $types['until'.$failures] = Types::DATETIME_IMMUTABLE;
        }

        $count = $this->getEntityManager()->getConnection()->fetchOne(<<<SQL
            INSERT INTO login_attempt (email_hash, failures, last_attempt_at, blocked_until)
            VALUES (:hash, 1, :now, NULL)
            ON CONFLICT (email_hash) DO UPDATE SET
                failures = login_attempt.failures + 1,
                last_attempt_at = EXCLUDED.last_attempt_at,
                blocked_until = CASE
                    WHEN (login_attempt.failures + 1) % :step <> 0 THEN NULL
                    {$cases}
                END
            WHERE login_attempt.blocked_until IS NULL OR login_attempt.blocked_until <= EXCLUDED.last_attempt_at
            RETURNING failures
            SQL, $parameters, $types);

        return false === $count ? null : (int) $count;
    }

    public function findBlockedUntil(string $emailHash): ?\DateTimeImmutable
    {
        $until = $this->getEntityManager()->getConnection()->fetchOne(
            'SELECT blocked_until FROM login_attempt WHERE email_hash = ?',
            [$emailHash],
        );

        return \is_string($until) ? new \DateTimeImmutable($until) : null;
    }

    public function forget(string $emailHash): void
    {
        $this->getEntityManager()->getConnection()->delete('login_attempt', ['email_hash' => $emailHash]);
    }

    public function deleteOlderThan(\DateTimeImmutable $date): void
    {
        $this->getEntityManager()->getConnection()->executeStatement(
            'DELETE FROM login_attempt WHERE last_attempt_at < ?',
            [$date],
            [Types::DATETIME_IMMUTABLE],
        );
    }
}
