<?php

namespace App\Entity;

/**
 * Number of employees of an organization, all sites together, as a range
 * (onboarding). The value is the key used by the web app.
 */
enum OrganizationHeadcount: string
{
    case From1To9 = '1_9';
    case From10To49 = '10_49';
    case From50To249 = '50_249';
    case From250 = '250_plus';
}
