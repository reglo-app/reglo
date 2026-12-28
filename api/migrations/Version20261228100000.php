<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * US-02: failed logins in a row per e-mail address (hashed), to block an
 * address for a while after too many of them.
 */
final class Version20261228100000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Add the failed login attempts';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE TABLE login_attempt (email_hash VARCHAR(64) NOT NULL, failures INT NOT NULL, last_attempt_at TIMESTAMP(0) WITHOUT TIME ZONE NOT NULL, blocked_until TIMESTAMP(0) WITHOUT TIME ZONE DEFAULT NULL, PRIMARY KEY (email_hash))');
        $this->addSql('CREATE INDEX idx_login_attempt_last_attempt_at ON login_attempt (last_attempt_at)');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE login_attempt');
    }
}
