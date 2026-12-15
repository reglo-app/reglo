<?php

namespace App\Repository;

use App\Entity\Action;
use App\Entity\IncidentReport;
use App\Entity\ReportStatus;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * Reports of the organization of the logged-in user (OrganizationFilter).
 *
 * @extends ServiceEntityRepository<IncidentReport>
 */
class IncidentReportRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, IncidentReport::class);
    }

    /**
     * Latest first, with the person who handled them.
     *
     * @return list<IncidentReport>
     */
    public function findLatest(?ReportStatus $status): array
    {
        $query = $this->createQueryBuilder('r')
            ->leftJoin('r.handledBy', 'u')
            ->addSelect('u')
            ->leftJoin('r.action', 'a')
            ->addSelect('a')
            ->orderBy('r.createdAt', 'DESC')
            ->addOrderBy('r.id', 'DESC');

        if (null !== $status) {
            $query->where('r.status = :status')->setParameter('status', $status);
        }

        return $query->getQuery()->getResult();
    }

    public function findOneByAction(Action $action): ?IncidentReport
    {
        return $this->findOneBy(['action' => $action]);
    }
}
