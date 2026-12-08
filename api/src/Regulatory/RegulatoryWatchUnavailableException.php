<?php

namespace App\Regulatory;

/**
 * The regulatory texts could not be read (data service down, slow or
 * answering something unexpected): the page says so, nothing else breaks.
 */
final class RegulatoryWatchUnavailableException extends \RuntimeException
{
}
