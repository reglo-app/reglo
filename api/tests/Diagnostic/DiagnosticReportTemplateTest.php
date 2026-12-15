<?php

namespace App\Tests\Diagnostic;

use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Twig\Environment;

/**
 * US-08: the reminder of the method in the PDF summary links to the full
 * notice of the web app.
 */
final class DiagnosticReportTemplateTest extends KernelTestCase
{
    public function testTheReminderLinksToTheFullNotice(): void
    {
        $twig = static::getContainer()->get(Environment::class);

        $html = $twig->render('pdf/diagnostic.html.twig', [
            'organization' => 'Atelier Test',
            'date' => '15 décembre 2026',
            'global' => 62,
            'maturity' => 'Maîtrisé',
            'coverage' => 100,
            'pillars' => [],
            'gaps' => [],
            'questionnaireVersion' => 'qhse-provisoire-1',
            'algoVersion' => '1.0.0',
            'logo' => null,
            'methodUrl' => 'https://app.reglo.site/diagnostic/methode',
        ]);

        self::assertStringContainsString('Comment le score est calculé', $html);
        self::assertStringContainsString('<a href="https://app.reglo.site/diagnostic/methode">', $html);
        self::assertStringContainsString('Questionnaire qhse-provisoire-1', $html);
    }
}
