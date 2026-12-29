<?php

namespace App\Tests\Controller;

use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * CYB-02: security headers on the API responses, public or refused. The
 * Content-Security-Policy is checked by the unit test of the listener (it
 * is left out in debug mode, which the test environment uses).
 */
final class SecurityHeadersTest extends WebTestCase
{
    /** @return iterable<string, array{string}> */
    public static function paths(): iterable
    {
        yield 'public route' => ['/health'];
        yield 'refused without a session' => ['/api/auth/me'];
        yield 'unknown route' => ['/api/does-not-exist'];
    }

    #[DataProvider('paths')]
    public function testSecurityHeadersAreSent(string $path): void
    {
        $client = static::createClient();
        $client->request('GET', $path);

        self::assertResponseHeaderSame('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        self::assertResponseHeaderSame('X-Content-Type-Options', 'nosniff');
        self::assertResponseHeaderSame('Referrer-Policy', 'strict-origin-when-cross-origin');
        self::assertSame('deny', strtolower((string) $client->getResponse()->headers->get('X-Frame-Options')));
        self::assertResponseHasHeader('Permissions-Policy');
    }
}
