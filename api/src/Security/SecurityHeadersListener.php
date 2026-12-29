<?php

namespace App\Security;

use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpKernel\Event\ResponseEvent;
use Symfony\Component\HttpKernel\KernelEvents;

/**
 * Security headers on every API response (CYB-02). The API only answers
 * JSON and files: nothing it sends may run as a page or be framed by
 * another site.
 *
 * A header already set by a controller is kept: the file responses set
 * their own Content-Security-Policy (a PDF preview may be framed by the
 * web app, see DocumentController). In debug mode (local development) the
 * policy is left out: Swagger UI and the profiler load scripts.
 */
#[AsEventListener(event: KernelEvents::RESPONSE, priority: -10)]
final class SecurityHeadersListener
{
    public const HEADERS = [
        // Browsers ignore it over plain HTTP (local development).
        'Strict-Transport-Security' => 'max-age=31536000; includeSubDomains',
        'X-Content-Type-Options' => 'nosniff',
        'X-Frame-Options' => 'DENY',
        'Referrer-Policy' => 'strict-origin-when-cross-origin',
        'Content-Security-Policy' => "default-src 'none'; frame-ancestors 'none'",
        'Permissions-Policy' => 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    ];

    public function __construct(
        #[Autowire('%kernel.debug%')]
        private readonly bool $debug,
    ) {
    }

    public function __invoke(ResponseEvent $event): void
    {
        if (!$event->isMainRequest()) {
            return;
        }

        $headers = $event->getResponse()->headers;

        foreach (self::HEADERS as $name => $value) {
            if ($this->debug && 'Content-Security-Policy' === $name) {
                continue;
            }
            if (!$headers->has($name)) {
                $headers->set($name, $value);
            }
        }

        // Inline PDF previews are framed by the web app (same origin).
        if (str_contains((string) $headers->get('Content-Security-Policy'), "frame-ancestors 'self'")) {
            $headers->set('X-Frame-Options', 'SAMEORIGIN');
        }
    }
}
