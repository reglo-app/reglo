<?php

namespace App\Entity;

/** Life of a report (US-20): it waits until a member handles it. */
enum ReportStatus: string
{
    case New = 'new';
    /** Became an action of the action plan. */
    case Converted = 'converted';
    /** Closed without action, with a reason. */
    case Dismissed = 'dismissed';
}
