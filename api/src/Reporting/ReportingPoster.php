<?php

namespace App\Reporting;

use App\Entity\ReportingPlace;
use App\Pdf\PdfRenderer;
use BaconQrCode\Common\ErrorCorrectionLevel;
use BaconQrCode\Renderer\GDLibRenderer;
use BaconQrCode\Writer;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * The A4 poster of a place (US-20), to print and put on the wall: the QR
 * code opens the report form of this place on any phone.
 */
final class ReportingPoster
{
    public function __construct(
        private readonly PdfRenderer $renderer,
        #[Autowire(env: 'APP_WEB_URL')]
        private readonly string $webUrl,
    ) {
    }

    public function url(ReportingPlace $place): string
    {
        return \sprintf('%s/signaler/%s', rtrim($this->webUrl, '/'), $place->getToken());
    }

    public function pdf(ReportingPlace $place): string
    {
        // Level Q: still readable with a quarter of the code dirty or torn.
        $png = (new Writer(new GDLibRenderer(900)))->writeString($this->url($place), ecLevel: ErrorCorrectionLevel::Q());

        return $this->renderer->render('pdf/reporting_poster.html.twig', [
            'organization' => $place->getOrganization()?->getName(),
            'place' => $place->getName(),
            'qrCode' => 'data:image/png;base64,'.base64_encode($png),
            'url' => $this->url($place),
            'logo' => $this->renderer->logo(),
        ]);
    }
}
