<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Evidence documents (US-18): last valid day, null when they do not expire.
 */
final class Version20261201134234 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Add the validity date of evidence documents (US-18)';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE document ADD valid_until DATE DEFAULT NULL');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE document DROP valid_until');
    }
}
