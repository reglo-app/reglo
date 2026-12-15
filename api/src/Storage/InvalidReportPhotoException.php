<?php

namespace App\Storage;

/**
 * The uploaded file cannot be the photo of a report. The code tells why.
 */
final class InvalidReportPhotoException extends \RuntimeException
{
    public const TOO_LARGE = 'photo_too_large';
    public const INVALID_IMAGE = 'invalid_photo';

    public function __construct(
        public readonly string $reason,
    ) {
        parent::__construct(\sprintf('Invalid report photo: %s.', $reason));
    }
}
