<?php

namespace App\Mailer;

use App\Entity\User;
use App\Security\PasswordResetManager;
use Symfony\Bridge\Twig\Mime\TemplatedEmail;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Mailer\MailerInterface;
use Symfony\Component\Mime\Address;

/**
 * Forgotten password (US-02): the link to choose a new password, then the
 * notice that the password changed, so a reset the user did not ask for is
 * noticed.
 */
final class PasswordResetMailer
{
    public function __construct(
        private readonly MailerInterface $mailer,
        private readonly PasswordResetManager $resetManager,
        #[Autowire(env: 'APP_WEB_URL')]
        private readonly string $webUrl,
        #[Autowire(env: 'MAILER_FROM')]
        private readonly string $from,
        #[Autowire(param: 'app.password_reset_ttl')]
        private readonly int $ttl,
    ) {
    }

    public function sendResetLink(User $user): void
    {
        $token = $this->resetManager->issue($user);

        $this->mailer->send($this->email($user, 'Réinitialisez votre mot de passe Réglo', 'password_reset', [
            'reset_url' => rtrim($this->webUrl, '/').'/reset-password?token='.$token,
            'valid_minutes' => intdiv($this->ttl, 60),
        ]));
    }

    public function sendPasswordChangedNotice(User $user): void
    {
        $this->mailer->send($this->email($user, 'Votre mot de passe Réglo a été modifié', 'password_changed', [
            'login_url' => rtrim($this->webUrl, '/').'/login',
            'forgot_url' => rtrim($this->webUrl, '/').'/forgot-password',
        ]));
    }

    /**
     * @param array<string, mixed> $context
     */
    private function email(User $user, string $subject, string $template, array $context): TemplatedEmail
    {
        return (new TemplatedEmail())
            ->from(new Address($this->from, 'Réglo'))
            ->to($user->getEmail())
            ->subject($subject)
            ->htmlTemplate(\sprintf('emails/%s.html.twig', $template))
            ->textTemplate(\sprintf('emails/%s.txt.twig', $template))
            ->context(['first_name' => $user->getFirstName()] + $context);
    }
}
