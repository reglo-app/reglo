<?php

namespace App\Entity;

/** What an employee reports from the shop floor (US-20). */
enum ReportKind: string
{
    /** Something that could hurt someone. */
    case Danger = 'danger';
    /** Nobody was hurt, but it was close. */
    case NearMiss = 'near_miss';
    case Pollution = 'pollution';
    case Other = 'other';

    /** Same words as the web app (web/src/lib/reports/labels.ts). */
    public function label(): string
    {
        return match ($this) {
            self::Danger => 'Situation dangereuse',
            self::NearMiss => 'Presque-accident',
            self::Pollution => 'Fuite ou pollution',
            self::Other => 'Autre problème',
        };
    }
}
