<?php

namespace App\Controller;

use App\Entity\IncidentReport;
use App\Entity\ReportKind;
use App\Mailer\NewReportMailer;
use App\Repository\ReportingPlaceRepository;
use App\Storage\InvalidReportPhotoException;
use App\Storage\ReportPhotoStorage;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Log\LoggerInterface;
use Symfony\Component\HttpFoundation\File\UploadedFile;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;
use Symfony\Component\Routing\Attribute\Route;

/**
 * The form behind the QR code of a place (US-20): anyone on site reports a
 * danger without account. Outside the firewall (security.yaml): whoever is
 * logged in on this phone, the report goes to the organization of the place,
 * and nobody's account is linked to it.
 */
#[Route('/api/public/reporting-places/{token}', name: 'public_report_', requirements: ['token' => '[0-9a-f]{32}'])]
final class PublicReportController
{
    public const UNKNOWN_PLACE = 'Ce QR code ne fonctionne plus. Prévenez directement votre responsable.';
    public const TOO_MANY = 'Beaucoup de signalements viennent d\'être envoyés depuis ce lieu. Réessayez dans quelques minutes, ou prévenez directement votre responsable.';

    private const PHOTO_MESSAGES = [
        InvalidReportPhotoException::TOO_LARGE => 'Cette photo est trop lourde (10 Mo maximum).',
        InvalidReportPhotoException::INVALID_IMAGE => 'Cette photo ne peut pas être lue. Choisissez une image JPEG, PNG ou WebP.',
    ];

    public function __construct(
        private readonly ReportingPlaceRepository $places,
    ) {
    }

    /** What the form shows before the person writes anything. */
    #[Route('', name: 'place', methods: ['GET'])]
    public function place(string $token): JsonResponse
    {
        $place = $this->places->findActiveByToken($token);

        return null === $place ? self::unknownPlace() : new JsonResponse([
            'placeName' => $place->getName(),
            'organizationName' => $place->getOrganization()?->getName(),
        ]);
    }

    /**
     * Multipart form: "kind", "description", optional "contact" and "photo".
     * The answer holds nothing of the report: the sender cannot read it back.
     */
    #[Route('/reports', name: 'send', methods: ['POST'])]
    public function send(
        string $token,
        Request $request,
        ReportPhotoStorage $photos,
        EntityManagerInterface $entityManager,
        RateLimiterFactoryInterface $publicReportLimiter,
        NewReportMailer $mailer,
        LoggerInterface $logger,
    ): JsonResponse {
        $place = $this->places->findActiveByToken($token);
        if (null === $place) {
            return self::unknownPlace();
        }

        $input = $this->readInput($request);
        if ($input instanceof JsonResponse) {
            return $input;
        }

        // Per place, so that no IP address has to be kept (GDPR).
        if (!$publicReportLimiter->create('place-'.$place->getId())->consume()->isAccepted()) {
            return self::error(self::TOO_MANY, 'too_many_reports', Response::HTTP_TOO_MANY_REQUESTS);
        }

        $photoFile = null;
        if (null !== $input['photo']) {
            try {
                $photoFile = $photos->store($input['photo']);
            } catch (InvalidReportPhotoException $exception) {
                return self::invalid(['photo' => self::PHOTO_MESSAGES[$exception->reason]]);
            }
        }

        $report = new IncidentReport($place, $input['kind'], $input['description'], $input['contact'], $photoFile);
        try {
            $entityManager->persist($report);
            $entityManager->flush();
        } catch (\Throwable $exception) {
            // No photo without its report.
            if (null !== $photoFile) {
                $photos->delete($photoFile);
            }

            throw $exception;
        }

        try {
            $mailer->send($report);
        } catch (TransportExceptionInterface $exception) {
            // The report is in the app all the same: only the notice is lost.
            $logger->error('New report e-mail could not be sent.', ['exception' => $exception]);
        }

        return new JsonResponse(['received' => true], Response::HTTP_CREATED);
    }

    /**
     * @return array{kind: ReportKind, description: string, contact: ?string, photo: ?UploadedFile}|JsonResponse
     */
    private function readInput(Request $request): array|JsonResponse
    {
        $fields = $request->request->all();
        $text = static fn (string $name): string => \is_string($fields[$name] ?? null) ? trim(mb_scrub($fields[$name], 'UTF-8')) : '';
        $errors = [];

        $kind = ReportKind::tryFrom($text('kind'));
        if (null === $kind) {
            $errors['kind'] = 'Choisissez ce que vous signalez.';
        }

        $description = str_replace("\0", '', $text('description'));
        if (mb_strlen($description) < IncidentReport::DESCRIPTION_MIN_LENGTH) {
            $errors['description'] = 'Décrivez ce que vous avez vu en quelques mots.';
        } elseif (mb_strlen($description) > IncidentReport::DESCRIPTION_MAX_LENGTH) {
            $errors['description'] = \sprintf('La description ne doit pas dépasser %d caractères.', IncidentReport::DESCRIPTION_MAX_LENGTH);
        }

        $contact = str_replace("\0", '', $text('contact'));
        if (mb_strlen($contact) > IncidentReport::CONTACT_MAX_LENGTH) {
            $errors['contact'] = \sprintf('Ce champ ne doit pas dépasser %d caractères.', IncidentReport::CONTACT_MAX_LENGTH);
        }

        $photo = $request->files->get('photo');
        // An empty file field of a form: no photo chosen.
        if (!$photo instanceof UploadedFile || \UPLOAD_ERR_NO_FILE === $photo->getError()) {
            $photo = null;
        }

        if (null === $kind || [] !== $errors) {
            return self::invalid($errors);
        }

        return ['kind' => $kind, 'description' => $description, 'contact' => '' === $contact ? null : $contact, 'photo' => $photo];
    }

    /**
     * @param array<string, string> $fields
     */
    private static function invalid(array $fields): JsonResponse
    {
        return new JsonResponse([
            'error' => 'Le signalement n\'est pas envoyé : corrigez les champs signalés.',
            'code' => 'invalid_report',
            'fields' => $fields,
        ], Response::HTTP_UNPROCESSABLE_ENTITY);
    }

    /** Unknown and turned off codes get the same answer. */
    private static function unknownPlace(): JsonResponse
    {
        return self::error(self::UNKNOWN_PLACE, 'unknown_place', Response::HTTP_NOT_FOUND);
    }

    private static function error(string $message, string $code, int $status): JsonResponse
    {
        return new JsonResponse(['error' => $message, 'code' => $code], $status);
    }
}
