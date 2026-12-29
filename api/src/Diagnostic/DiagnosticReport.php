<?php

namespace App\Diagnostic;

use App\Entity\Diagnostic;
use App\Pdf\PdfRenderer;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * The summary of a submitted diagnostic as a PDF (US-07), with the content
 * of the result page: organization, date, global score, scores by pillar
 * and by theme, priority gaps and a reminder of the method. Rendered on the
 * server from a Twig template (PdfRenderer); nothing is loaded from outside.
 */
final class DiagnosticReport
{
    private const TIME_ZONE = 'Europe/Paris';

    public function __construct(
        private readonly PdfRenderer $renderer,
        private readonly Questionnaire $questionnaire,
        #[Autowire(env: 'APP_WEB_URL')]
        private readonly string $webUrl,
    ) {
    }

    /**
     * The PDF file. The diagnostic must be submitted (with its score).
     */
    public function render(Diagnostic $diagnostic): string
    {
        return $this->renderer->render('pdf/diagnostic.html.twig', $this->data($diagnostic));
    }

    /**
     * "reglo-diagnostic-2026-11-23.pdf": the day it was submitted, in France.
     */
    public static function fileName(Diagnostic $diagnostic): string
    {
        $date = ($diagnostic->getSubmittedAt() ?? $diagnostic->getUpdatedAt())->setTimezone(new \DateTimeZone(self::TIME_ZONE));

        return \sprintf('reglo-diagnostic-%s.pdf', $date->format('Y-m-d'));
    }

    /**
     * @return array<string, mixed>
     */
    private function data(Diagnostic $diagnostic): array
    {
        $score = $diagnostic->getScore() ?? [];
        $pillarScores = \is_array($score['pillars'] ?? null) ? $score['pillars'] : [];
        $themeScores = \is_array($score['themes'] ?? null) ? $score['themes'] : [];

        $pillars = [];
        $pillarLabels = [];
        foreach ($this->questionnaire->toArray()['pillars'] as $pillar) {
            $pillarLabels[$pillar['id']] = $pillar['label'];
            if (!\array_key_exists($pillar['id'], $pillarScores)) {
                continue;
            }
            $themes = [];
            foreach ($pillar['themes'] ?? [] as $theme) {
                if (\array_key_exists($theme['id'], $themeScores)) {
                    $themes[] = ['label' => $theme['label'], 'score' => self::round($themeScores[$theme['id']])];
                }
            }
            $pillars[] = [
                'label' => $pillar['label'],
                'score' => self::round($pillarScores[$pillar['id']]),
                'themes' => $themes,
            ];
        }

        $gaps = [];
        foreach (\is_array($score['gaps'] ?? null) ? $score['gaps'] : [] as $gap) {
            $gaps[] = [
                'label' => $gap['label'] ?? '',
                'pillar' => $pillarLabels[$gap['pillar'] ?? ''] ?? '',
                'gain' => self::round($gap['potential_points'] ?? null),
                'cappedForProof' => true === ($gap['capped_for_proof'] ?? false),
            ];
        }

        $submittedAt = ($diagnostic->getSubmittedAt() ?? $diagnostic->getUpdatedAt())->setTimezone(new \DateTimeZone(self::TIME_ZONE));
        $coverage = $score['coverage'] ?? null;

        return [
            'organization' => $diagnostic->getOrganization()?->getName() ?? '',
            'date' => PdfRenderer::frenchDate($submittedAt),
            'global' => self::round($score['global'] ?? null),
            'maturity' => \is_string($score['maturity'] ?? null) ? $score['maturity'] : null,
            'coverage' => is_numeric($coverage) ? (int) round((float) $coverage * 100) : null,
            'pillars' => $pillars,
            'gaps' => $gaps,
            'questionnaireVersion' => $diagnostic->getQuestionnaireVersion(),
            'algoVersion' => \is_string($score['algoVersion'] ?? null) ? $score['algoVersion'] : null,
            'logo' => $this->renderer->logo(),
            // US-08: the full notice on how the score is computed
            'methodUrl' => rtrim($this->webUrl, '/').'/diagnostic/methode',
        ];
    }

    private static function round(mixed $value): ?int
    {
        return is_numeric($value) ? (int) round((float) $value) : null;
    }
}
