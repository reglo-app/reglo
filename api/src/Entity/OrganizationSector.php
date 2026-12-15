<?php

namespace App\Entity;

/**
 * Business sector of an organization, chosen during the onboarding of its
 * first administrator. The value is the key used by the web app, which
 * shows the French labels.
 */
enum OrganizationSector: string
{
    case Industry = 'industry';
    case Construction = 'construction';
    case Retail = 'retail';
    case HealthSocial = 'health_social';
    case FoodService = 'food_service';
    case Services = 'services';
    case TransportLogistics = 'transport_logistics';
    case Other = 'other';
}
