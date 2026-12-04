<?php

namespace App\Pdf;

use Dompdf\Dompdf;
use Dompdf\Options;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Twig\Environment;

/**
 * Renders a Twig template as an A4 PDF with Dompdf, on the server. Nothing
 * is loaded from outside (no remote file, no PHP, no JavaScript): images
 * are given as data URIs, and only the assets folder can be read.
 */
final class PdfRenderer
{
    public function __construct(
        private readonly Environment $twig,
        #[Autowire('%kernel.project_dir%')]
        private readonly string $projectDir,
        #[Autowire('%kernel.cache_dir%')]
        private readonly string $cacheDir,
    ) {
    }

    /**
     * @param array<string, mixed> $data
     */
    public function render(string $template, array $data): string
    {
        $html = $this->twig->render($template, $data);

        $fontCache = $this->cacheDir.'/dompdf';
        if (!is_dir($fontCache)) {
            mkdir($fontCache, recursive: true);
        }
        $options = (new Options())
            ->setDefaultFont('DejaVu Sans')
            ->setIsRemoteEnabled(false)
            ->setIsPhpEnabled(false)
            ->setIsJavascriptEnabled(false)
            ->setFontCache($fontCache)
            ->setTempDir($fontCache)
            ->setChroot([$this->projectDir.'/assets']);

        $dompdf = new Dompdf($options);
        $dompdf->setPaper('A4');
        $dompdf->loadHtml($html, 'UTF-8');
        $dompdf->render();

        return (string) $dompdf->output();
    }

    /**
     * The REGLO logo for the header of a PDF; null if the file is missing.
     */
    public function logo(): ?string
    {
        $logo = $this->projectDir.'/assets/email/reglo-symbol.png';

        return is_file($logo) ? 'data:image/png;base64,'.base64_encode((string) file_get_contents($logo)) : null;
    }

    /**
     * "23 novembre 2026".
     */
    public static function frenchDate(\DateTimeImmutable $date): string
    {
        $months = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

        return \sprintf('%d %s %d', (int) $date->format('j'), $months[(int) $date->format('n') - 1], (int) $date->format('Y'));
    }
}
