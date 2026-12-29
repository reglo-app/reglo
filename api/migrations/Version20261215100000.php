<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Mandatory onboarding of a new client: profile of the organization
 * (sector, headcount, number of sites) and whether the onboarding is still
 * to do. Existing organizations are not sent back to the onboarding.
 */
final class Version20261215100000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Add the profile and onboarding state of organizations';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE organization ADD sector VARCHAR(32) DEFAULT NULL');
        $this->addSql('ALTER TABLE organization ADD headcount VARCHAR(16) DEFAULT NULL');
        $this->addSql('ALTER TABLE organization ADD site_count VARCHAR(16) DEFAULT NULL');
        $this->addSql('ALTER TABLE organization ADD onboarding_pending BOOLEAN DEFAULT false NOT NULL');
        $this->addSql('ALTER TABLE organization ADD onboarding_completed_at TIMESTAMP(0) WITHOUT TIME ZONE DEFAULT NULL');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE organization DROP sector');
        $this->addSql('ALTER TABLE organization DROP headcount');
        $this->addSql('ALTER TABLE organization DROP site_count');
        $this->addSql('ALTER TABLE organization DROP onboarding_pending');
        $this->addSql('ALTER TABLE organization DROP onboarding_completed_at');
    }
}
