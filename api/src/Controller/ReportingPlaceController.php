<?php

namespace App\Controller;

use App\Entity\ReportingPlace;
use App\Entity\User;
use App\Reporting\ReportingPoster;
use App\Repository\ReportingPlaceRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpFoundation\Exception\JsonException;
use Symfony\Component\HttpFoundation\HeaderUtils;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/**
 * The places of the organization that have a QR code (US-20).
 * Administrators manage them; members also see them and print the posters.
 * Another organization's place is never found (OrganizationFilter).
 */
#[Route('/api/reporting-places', name: 'reporting_place_')]
#[IsGranted('ROLE_MEMBER')]
final class ReportingPlaceController
{
    /** Far more than a company needs; stops a runaway script. */
    public const MAX_PLACES = 100;

    public function __construct(
        private readonly ReportingPlaceRepository $repository,
        private readonly EntityManagerInterface $entityManager,
        private readonly ReportingPoster $poster,
    ) {
    }

    #[Route('', name: 'list', methods: ['GET'])]
    public function list(): JsonResponse
    {
        return new JsonResponse(array_map($this->view(...), $this->repository->findAllByName()));
    }

    /** Body: {"name"}. */
    #[Route('', name: 'create', methods: ['POST'])]
    #[IsGranted('ROLE_ADMIN')]
    public function create(Request $request, #[CurrentUser] User $user): JsonResponse
    {
        $organization = $user->getOrganization();
        if (null === $organization) {
            return self::error('Votre compte n\'appartient à aucune organisation.', 'no_organization', Response::HTTP_FORBIDDEN);
        }

        $name = trim(JsonBody::string($request, 'name'));
        $error = $this->nameError($name, null);
        if (null !== $error) {
            return self::error($error, 'invalid_name');
        }
        if ($this->repository->count([]) >= self::MAX_PLACES) {
            return self::error(\sprintf('Vous avez atteint la limite de %d lieux.', self::MAX_PLACES), 'too_many_places');
        }

        $place = new ReportingPlace($organization, $name);
        $this->entityManager->persist($place);
        $this->entityManager->flush();

        return new JsonResponse($this->view($place), Response::HTTP_CREATED);
    }

    /** Body: {"name"} and/or {"active"}: false turns the QR code off. */
    #[Route('/{id}', name: 'update', requirements: ['id' => '\d+'], methods: ['PATCH'])]
    #[IsGranted('ROLE_ADMIN')]
    public function update(int $id, Request $request): JsonResponse
    {
        $place = $this->repository->find($id);
        if (null === $place) {
            return self::notFound();
        }

        try {
            $body = $request->toArray();
        } catch (JsonException) {
            $body = [];
        }

        if (\array_key_exists('name', $body)) {
            $name = \is_string($body['name']) ? trim($body['name']) : '';
            $error = $this->nameError($name, $place);
            if (null !== $error) {
                return self::error($error, 'invalid_name');
            }
            $place->rename($name);
        }
        if (\is_bool($body['active'] ?? null)) {
            $place->setActive($body['active']);
        }
        $this->entityManager->flush();

        return new JsonResponse($this->view($place));
    }

    /** The reports already received keep the name of the place. */
    #[Route('/{id}', name: 'delete', requirements: ['id' => '\d+'], methods: ['DELETE'])]
    #[IsGranted('ROLE_ADMIN')]
    public function delete(int $id): Response
    {
        $place = $this->repository->find($id);
        if (null === $place) {
            return self::notFound();
        }

        $this->entityManager->remove($place);
        $this->entityManager->flush();

        return new Response(status: Response::HTTP_NO_CONTENT);
    }

    /** The A4 poster with the QR code, to print. */
    #[Route('/{id}/poster', name: 'poster', requirements: ['id' => '\d+'], methods: ['GET'])]
    public function poster(int $id): Response
    {
        $place = $this->repository->find($id);
        if (null === $place) {
            return self::notFound();
        }

        $fileName = \sprintf('affiche-signalement-%d.pdf', (int) $place->getId());

        return new Response($this->poster->pdf($place), headers: [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => HeaderUtils::makeDisposition(HeaderUtils::DISPOSITION_ATTACHMENT, $fileName),
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store',
        ]);
    }

    private function nameError(string $name, ?ReportingPlace $current): ?string
    {
        if ('' === $name) {
            return 'Donnez un nom au lieu, par exemple « Atelier A ».';
        }
        if (mb_strlen($name) > ReportingPlace::NAME_MAX_LENGTH) {
            return \sprintf('Le nom ne doit pas dépasser %d caractères.', ReportingPlace::NAME_MAX_LENGTH);
        }
        foreach ($this->repository->findAllByName() as $place) {
            if ($place !== $current && mb_strtolower($place->getName()) === mb_strtolower($name)) {
                return 'Un lieu porte déjà ce nom.';
            }
        }

        return null;
    }

    /**
     * Shape of ReportingPlace in web/src/lib/api/types.ts.
     *
     * @return array<string, mixed>
     */
    private function view(ReportingPlace $place): array
    {
        return [
            'id' => (string) $place->getId(),
            'name' => $place->getName(),
            'active' => $place->isActive(),
            // Address behind the QR code
            'url' => $this->poster->url($place),
            'createdAt' => $place->getCreatedAt()->format(\DATE_ATOM),
        ];
    }

    private static function error(string $message, string $code, int $status = Response::HTTP_UNPROCESSABLE_ENTITY): JsonResponse
    {
        return new JsonResponse(['error' => $message, 'code' => $code], $status);
    }

    private static function notFound(): JsonResponse
    {
        return self::error('Ce lieu n\'existe pas ou a été supprimé.', 'not_found', Response::HTTP_NOT_FOUND);
    }
}
