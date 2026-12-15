<?php

namespace App\Tests\Security;

use App\Security\SecurityHeadersListener;
use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\ResponseEvent;
use Symfony\Component\HttpKernel\HttpKernelInterface;

final class SecurityHeadersListenerTest extends TestCase
{
    public function testEveryHeaderIsSetInProduction(): void
    {
        $response = $this->handle(new Response(), debug: false);

        foreach (SecurityHeadersListener::HEADERS as $name => $value) {
            self::assertSame($value, $response->headers->get($name), $name);
        }
    }

    public function testThePolicyIsLeftOutInDebugMode(): void
    {
        $response = $this->handle(new Response(), debug: true);

        self::assertFalse($response->headers->has('Content-Security-Policy'));
        self::assertSame('nosniff', $response->headers->get('X-Content-Type-Options'));
        self::assertSame('DENY', $response->headers->get('X-Frame-Options'));
    }

    public function testThePolicyOfAControllerIsKept(): void
    {
        $response = new Response();
        $response->headers->set('Content-Security-Policy', "default-src 'none'; sandbox");

        $response = $this->handle($response, debug: false);

        self::assertSame("default-src 'none'; sandbox", $response->headers->get('Content-Security-Policy'));
        self::assertSame('DENY', $response->headers->get('X-Frame-Options'));
    }

    public function testAFileFramedByTheWebAppMayBeFramedBySameOrigin(): void
    {
        $response = new Response();
        $response->headers->set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'self'");

        $response = $this->handle($response, debug: false);

        self::assertSame('SAMEORIGIN', $response->headers->get('X-Frame-Options'));
    }

    public function testSubRequestsAreLeftAlone(): void
    {
        $response = $this->handle(new Response(), debug: false, type: HttpKernelInterface::SUB_REQUEST);

        self::assertFalse($response->headers->has('X-Content-Type-Options'));
    }

    private function handle(Response $response, bool $debug, int $type = HttpKernelInterface::MAIN_REQUEST): Response
    {
        $event = new ResponseEvent($this->createStub(HttpKernelInterface::class), new Request(), $type, $response);
        (new SecurityHeadersListener($debug))($event);

        return $event->getResponse();
    }
}
