<?php

namespace App\Entity;

/**
 * Number of sites of an organization, as a range (onboarding). The value
 * is the key used by the web app.
 */
enum OrganizationSiteCount: string
{
    case One = '1';
    case From2To5 = '2_5';
    case MoreThan5 = '6_plus';
}
