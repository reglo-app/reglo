<?php

namespace App\Mailer;

use App\Entity\IncidentReport;
use App\Entity\OrganizationRole;
use App\Entity\User;
use App\Repository\UserRepository;
use Symfony\Bridge\Twig\Mime\TemplatedEmail;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Mailer\MailerInterface;
use Symfony\Component\Mime\Address;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;

/**
 * Tells the administrators that a report arrived (US-20). Neither the text,
 * the contact nor the photo leaves the app: the e-mail only links to it.
 * Limited per organization, as the form is public: past the limit, the
 * reports are still in the app and in its notifications.
 */
final class NewReportMailer
{
    public function __construct(
        private readonly MailerInterface $mailer,
        private readonly UserRepository $users,
        private readonly RateLimiterFactoryInterface $reportNoticeLimiter,
        #[Autowire(env: 'APP_WEB_URL')]
        private readonly string $webUrl,
        #[Autowire(env: 'MAILER_FROM')]
        private readonly string $from,
    ) {
    }

    public function send(IncidentReport $report): void
    {
        $organization = $report->getOrganization();
        if (null === $organization || !$this->reportNoticeLimiter->create('organization-'.$organization->getId())->consume()->isAccepted()) {
            return;
        }

        $admins = array_filter(
            $this->users->findMembersOf($organization),
            static fn (User $user): bool => $user->isActivated() && OrganizationRole::Admin === $user->getOrganizationRole(),
        );

        // One e-mail each: administrators do not see each other's address.
        foreach ($admins as $admin) {
            $this->mailer->send((new TemplatedEmail())
                ->from(new Address($this->from, 'Réglo'))
                ->to($admin->getEmail())
                ->subject(\sprintf('Nouveau signalement : %s', $report->getPlaceName()))
                ->htmlTemplate('emails/new_report.html.twig')
                ->textTemplate('emails/new_report.txt.twig')
                ->context([
                    'first_name' => $admin->getFirstName(),
                    'kind' => $report->getKind()->label(),
                    'place' => $report->getPlaceName(),
                    'reports_url' => rtrim($this->webUrl, '/').'/signalements',
                ]));
        }
    }
}
