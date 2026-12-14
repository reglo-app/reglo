<?php

namespace App\Repository;

use App\Entity\ReportingPlace;
use App\Tenant\OrganizationFilter;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * Places of the organization of the logged-in user (OrganizationFilter),
 * except the lookup by token of the public form.
 *
 * @extends ServiceEntityRepository<ReportingPlace>
 */
class ReportingPlaceRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, ReportingPlace::class);
    }

    /**
     * @return list<ReportingPlace>
     */
    public function findAllByName(): array
    {
        return $this->findBy([], ['name' => 'ASC', 'id' => 'ASC']);
    }

    /**
     * The person who scans a poster is not logged in, so no organization is
     * known: the filter is suspended for this lookup only. Null when the QR
     * code was turned off.
     */
    public function findActiveByToken(string $token): ?ReportingPlace
    {
        $filters = $this->getEntityManager()->getFilters();
        $suspended = $filters->isEnabled(OrganizationFilter::NAME);

        if ($suspended) {
            $filters->suspend(OrganizationFilter::NAME);
        }

        try {
            return $this->findOneBy(['token' => $token, 'active' => true]);
        } finally {
            if ($suspended) {
                $filters->restore(OrganizationFilter::NAME);
            }
        }
    }
}
