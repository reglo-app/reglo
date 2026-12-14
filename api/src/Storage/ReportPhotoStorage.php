<?php

namespace App\Storage;

use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\File\UploadedFile;

/**
 * Photos of the reports (US-20), sent by people without account: the real
 * type is checked, then the image is re-encoded as WebP under a random name,
 * outside the public folder (rule 4). Re-encoding drops the metadata (GPS
 * position, phone model) and anything else hidden in the file.
 */
final class ReportPhotoStorage
{
    public const MAX_BYTES = 10 * 1024 * 1024;
    /** Longest side kept, in pixels: enough to see the problem. */
    public const MAX_SIDE = 1600;
    /** Larger images would need too much memory to decode. */
    private const MAX_PIXELS = 25_000_000;
    private const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
    private const FILE_NAME_PATTERN = '/^[0-9a-f]{32}\.webp$/';

    public function __construct(
        #[Autowire(param: 'app.uploads_dir')]
        private readonly string $uploadsDir,
    ) {
    }

    /**
     * @return string the random file name to keep on the report
     *
     * @throws InvalidReportPhotoException
     */
    public function store(UploadedFile $file): string
    {
        if (\in_array($file->getError(), [\UPLOAD_ERR_INI_SIZE, \UPLOAD_ERR_FORM_SIZE], true)
            || ($file->isValid() && $file->getSize() > self::MAX_BYTES)) {
            throw new InvalidReportPhotoException(InvalidReportPhotoException::TOO_LARGE);
        }

        // getMimeType() reads the content, not the name or the client header
        if (!$file->isValid() || !\in_array($file->getMimeType(), self::ALLOWED_TYPES, true)) {
            throw new InvalidReportPhotoException(InvalidReportPhotoException::INVALID_IMAGE);
        }

        $size = @getimagesize($file->getPathname());
        if (false === $size || $size[0] < 1 || $size[1] < 1 || $size[0] * $size[1] > self::MAX_PIXELS) {
            throw new InvalidReportPhotoException(InvalidReportPhotoException::INVALID_IMAGE);
        }

        $source = @imagecreatefromstring((string) file_get_contents($file->getPathname()));
        if (false === $source) {
            throw new InvalidReportPhotoException(InvalidReportPhotoException::INVALID_IMAGE);
        }

        $fileName = bin2hex(random_bytes(16)).'.webp';
        $this->writeReduced($source, $this->path($fileName));

        return $fileName;
    }

    public function path(string $fileName): string
    {
        if (1 !== preg_match(self::FILE_NAME_PATTERN, $fileName)) {
            throw new \InvalidArgumentException('Not a stored report photo.');
        }

        return $this->directory().'/'.$fileName;
    }

    public function delete(string $fileName): void
    {
        $path = $this->path($fileName);

        if (is_file($path)) {
            unlink($path);
        }
    }

    private function writeReduced(\GdImage $source, string $path): void
    {
        $width = imagesx($source);
        $height = imagesy($source);
        $ratio = min(1, self::MAX_SIDE / max($width, $height));
        $newWidth = max(1, (int) round($width * $ratio));
        $newHeight = max(1, (int) round($height * $ratio));

        $image = imagecreatetruecolor($newWidth, $newHeight);
        // A transparent image is shown on white
        imagefill($image, 0, 0, (int) imagecolorallocate($image, 255, 255, 255));
        imagecopyresampled($image, $source, 0, 0, 0, 0, $newWidth, $newHeight, $width, $height);

        if (!imagewebp($image, $path, 80)) {
            throw new \RuntimeException('The report photo could not be saved.');
        }
    }

    private function directory(): string
    {
        $directory = $this->uploadsDir.'/reports';

        if (!is_dir($directory) && !mkdir($directory, 0o770, true) && !is_dir($directory)) {
            throw new \RuntimeException('The uploads folder cannot be created.');
        }

        return $directory;
    }
}
