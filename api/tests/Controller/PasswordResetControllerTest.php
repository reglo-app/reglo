<?php

namespace App\Tests\Controller;

use App\Controller\PasswordResetController;
use App\Security\LoginRateLimiter;
use App\Security\PasswordPolicy;
use Symfony\Component\Mime\Email;

/**
 * US-02, forgotten password. The user of ProfileTestCase is activated, with
 * the password ProfileTestCase::PASSWORD.
 */
final class PasswordResetControllerTest extends ProfileTestCase
{
    private const NEW_PASSWORD = 'a-brand-new-passphrase';

    public function testAnActivatedUserReceivesASingleUseLink(): void
    {
        $this->client->jsonRequest('POST', '/api/password/forgot', ['email' => ' Claire.Dupont@ACME.test ']);

        self::assertResponseStatusCodeSame(202);
        self::assertEmailCount(1);
        $email = self::getMailerMessage();
        self::assertInstanceOf(Email::class, $email);
        self::assertEmailAddressContains($email, 'To', self::EMAIL);
        self::assertSame('Réinitialisez votre mot de passe Réglo', $email->getSubject());
        self::assertEmailTextBodyContains($email, 'valable 60 minutes');
        // Only the hash of the token is stored.
        $token = $this->tokenFrom($email);
        $stored = $this->entityManager->getConnection()->fetchOne('SELECT token_hash FROM password_reset_token');
        self::assertSame(hash('sha256', $token), $stored);
    }

    public function testTheAnswerIsTheSameWhenNoEmailIsSent(): void
    {
        $pending = $this->createUser('pending@acme.test', $this->organization);
        $this->entityManager->getConnection()->executeStatement('UPDATE app_user SET activated_at = NULL WHERE id = ?', [$pending->getId()]);

        foreach (['nobody@acme.test', 'pending@acme.test', '', 'pas-un-email'] as $address) {
            $this->client->jsonRequest('POST', '/api/password/forgot', ['email' => $address]);
            self::assertResponseStatusCodeSame(202);
            self::assertSame('', (string) $this->client->getResponse()->getContent());
        }
        self::assertEmailCount(0);
    }

    public function testASecondLinkIsNotSentRightAway(): void
    {
        $this->client->jsonRequest('POST', '/api/password/forgot', ['email' => self::EMAIL]);
        $this->client->jsonRequest('POST', '/api/password/forgot', ['email' => self::EMAIL]);

        self::assertResponseStatusCodeSame(202);
        self::assertEmailCount(0);
        self::assertSame(1, (int) $this->entityManager->getConnection()->fetchOne('SELECT COUNT(*) FROM password_reset_token'));
    }

    public function testTheLinkIsCheckedBeforeTheForm(): void
    {
        $token = $this->requestLink();

        $this->client->jsonRequest('POST', '/api/password/check', ['token' => $token]);
        self::assertResponseIsSuccessful();
        self::assertSame(['email' => self::EMAIL], $this->responseData());

        $this->client->jsonRequest('POST', '/api/password/check', ['token' => str_repeat('a', 64)]);
        self::assertResponseStatusCodeSame(410);
        self::assertSame(['error' => PasswordResetController::INVALID_LINK, 'code' => 'invalid_token'], $this->responseData());
    }

    public function testANewPasswordReplacesTheOldOneAndClosesEverySession(): void
    {
        $session = $this->issueToken($this->user);
        $token = $this->requestLink();

        $this->client->jsonRequest('POST', '/api/password/reset', ['token' => $token, 'password' => self::NEW_PASSWORD]);

        self::assertResponseStatusCodeSame(204);
        // The notice: a reset the user did not ask for is noticed.
        self::assertEmailCount(1);
        $notice = self::getMailerMessage();
        self::assertInstanceOf(Email::class, $notice);
        self::assertSame('Votre mot de passe Réglo a été modifié', $notice->getSubject());

        self::assertFalse($this->isTokenValid($session));
        self::assertFalse($this->isTokenValid($this->token));
        $this->client->jsonRequest('POST', '/api/auth/login', ['email' => self::EMAIL, 'password' => self::PASSWORD]);
        self::assertResponseStatusCodeSame(401);
        $this->client->jsonRequest('POST', '/api/auth/login', ['email' => self::EMAIL, 'password' => self::NEW_PASSWORD]);
        self::assertResponseIsSuccessful();
    }

    public function testANewPasswordLiftsTheBlockOfTheLogin(): void
    {
        for ($i = 0; $i < LoginRateLimiter::MAX_FAILURES; ++$i) {
            $this->client->jsonRequest('POST', '/api/auth/login', ['email' => self::EMAIL, 'password' => 'wrong-password-123']);
        }
        $this->client->jsonRequest('POST', '/api/auth/login', ['email' => self::EMAIL, 'password' => self::PASSWORD]);
        self::assertResponseStatusCodeSame(429);

        $token = $this->requestLink();
        $this->client->jsonRequest('POST', '/api/password/reset', ['token' => $token, 'password' => self::NEW_PASSWORD]);
        self::assertResponseStatusCodeSame(204);

        $this->client->jsonRequest('POST', '/api/auth/login', ['email' => self::EMAIL, 'password' => self::NEW_PASSWORD]);
        self::assertResponseIsSuccessful();
    }

    public function testTheLinkWorksOnlyOnce(): void
    {
        $token = $this->requestLink();
        $this->client->jsonRequest('POST', '/api/password/reset', ['token' => $token, 'password' => self::NEW_PASSWORD]);

        $this->client->jsonRequest('POST', '/api/password/reset', ['token' => $token, 'password' => 'yet-another-passphrase']);

        self::assertResponseStatusCodeSame(410);
        self::assertSame(0, (int) $this->entityManager->getConnection()->fetchOne('SELECT COUNT(*) FROM password_reset_token'));
    }

    public function testAnExpiredLinkIsRefused(): void
    {
        $token = $this->requestLink();
        $this->entityManager->getConnection()->executeStatement("UPDATE password_reset_token SET expires_at = NOW() - INTERVAL '1 minute'");

        $this->client->jsonRequest('POST', '/api/password/reset', ['token' => $token, 'password' => self::NEW_PASSWORD]);

        self::assertResponseStatusCodeSame(410);
        $this->client->jsonRequest('POST', '/api/auth/login', ['email' => self::EMAIL, 'password' => self::PASSWORD]);
        self::assertResponseIsSuccessful();
    }

    public function testAWeakPasswordIsRefusedAndTheLinkStillWorks(): void
    {
        $token = $this->requestLink();

        $this->client->jsonRequest('POST', '/api/password/reset', ['token' => $token, 'password' => 'court']);

        self::assertResponseStatusCodeSame(422);
        self::assertSame(['error' => PasswordPolicy::errorMessage(), 'code' => 'weak_password'], $this->responseData());
        $this->client->jsonRequest('POST', '/api/password/check', ['token' => $token]);
        self::assertResponseIsSuccessful();
    }

    /**
     * Asks for a link and returns the token of the e-mail.
     */
    private function requestLink(): string
    {
        $this->client->jsonRequest('POST', '/api/password/forgot', ['email' => self::EMAIL]);
        $email = self::getMailerMessage();
        self::assertInstanceOf(Email::class, $email);

        return $this->tokenFrom($email);
    }

    private function tokenFrom(Email $email): string
    {
        self::assertSame(1, preg_match('#/reset-password\?token=([0-9a-f]{64})#', (string) $email->getTextBody(), $matches));

        return $matches[1];
    }
}
