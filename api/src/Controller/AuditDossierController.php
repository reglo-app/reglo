<?php

namespace App\Controller;

use App\Audit\AuditDossier;
use App\Entity\QhsePillar;
use App\Entity\User;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\ResponseHeaderBag;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/**
 * "Prêt pour le contrôle" (US-19): the dossier to give to an auditor, as a
 * ZIP. Optional filter: domain (QHSE key). Administrators and members only:
 * readers do not take every document at once.
 */
final class AuditDossierController
{
    #[Route('/api/audit-dossier', name: 'audit_dossier', methods: ['GET'])]
    #[IsGranted('ROLE_MEMBER')]
    public function __invoke(Request $request, #[CurrentUser] User $user, AuditDossier $dossier): Response
    {
        if (null === $user->getOrganization()) {
            return self::error('Votre compte n\'appartient à aucune organisation.', 'no_organization', Response::HTTP_FORBIDDEN);
        }

        $domain = $request->query->getString('domain');
        $pillar = QhsePillar::tryFrom($domain);
        if (null === $pillar && '' !== $domain) {
            return self::error('Choisissez un des quatre domaines QHSE, ou tous.', 'invalid_filter', Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $response = new BinaryFileResponse($dossier->build($user, $pillar));
        $response->deleteFileAfterSend();
        $response->headers->set('Content-Type', 'application/zip');
        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->setPrivate();
        $response->headers->addCacheControlDirective('no-store');
        $response->setContentDisposition(ResponseHeaderBag::DISPOSITION_ATTACHMENT, $dossier->fileName($pillar));

        return $response;
    }

    private static function error(string $message, string $code, int $status): JsonResponse
    {
        return new JsonResponse(['error' => $message, 'code' => $code], $status);
    }
}
