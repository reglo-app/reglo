<?php

namespace App\Security;

use App\Entity\User;
use App\Repository\LoginAttemptRepository;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\RateLimiter\RequestRateLimiterInterface;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\RateLimiter\RateLimit;
use Symfony\Component\Security\Http\SecurityRequestAttributes;

/**
 * Protection of the login against brute force (US-02): every 5 failures in a
 * row on an e-mail address, it is blocked for 1, 5, then 15 minutes.
 *
 * The limit is per address, not per IP: the login goes through the Next.js
 * server, so the API sees the same IP for every user. Unknown addresses are
 * counted too: a block never tells that an account exists.
 *
 * An attempt is counted before the password is checked, and forgotten when
 * the login succeeds. A new password also lifts the block
 * (PasswordResetController): nobody can be kept out of their account.
 */
final class LoginRateLimiter implements RequestRateLimiterInterface
{
    /** Failures in a row before each block. */
    public const MAX_FAILURES = 5;

    /** Length of the block in seconds, by number of failures in a row. */
    public const BLOCKS = [5 => 60, 10 => 300, 15 => 900];

    /** Failures are forgotten this long after the last attempt, in seconds. */
    public const MEMORY = 86400;

    public function __construct(
        private readonly LoginAttemptRepository $attempts,
        #[Autowire(param: 'kernel.secret')]
        #[\SensitiveParameter]
        private readonly string $secret,
    ) {
    }

    public function consume(Request $request): RateLimit
    {
        $now = new \DateTimeImmutable();
        $this->attempts->deleteOlderThan($now->modify(\sprintf('-%d seconds', self::MEMORY)));

        $hash = $this->hash(self::emailOf($request));
        $failures = $this->attempts->countAttempt($hash, $now, self::MAX_FAILURES, array_map(
            static fn (int $seconds): \DateTimeImmutable => $now->modify(\sprintf('+%d seconds', $seconds)),
            self::BLOCKS,
        ));

        if (null === $failures) {
            return new RateLimit(0, $this->attempts->findBlockedUntil($hash) ?? $now, false, self::MAX_FAILURES);
        }

        return new RateLimit((self::MAX_FAILURES - $failures % self::MAX_FAILURES) % self::MAX_FAILURES, $now, true, self::MAX_FAILURES);
    }

    public function reset(Request $request): void
    {
        $this->clear(self::emailOf($request));
    }

    /** Forgets the failures of an address and lifts its block. */
    public function clear(string $email): void
    {
        $this->attempts->forget($this->hash($email));
    }

    /** Set by the listener of Symfony before each call. */
    private static function emailOf(Request $request): string
    {
        $email = $request->attributes->get(SecurityRequestAttributes::LAST_USERNAME);

        return \is_string($email) ? $email : '';
    }

    private function hash(string $email): string
    {
        return hash_hmac('sha256', User::normalizeEmail($email), $this->secret);
    }
}
