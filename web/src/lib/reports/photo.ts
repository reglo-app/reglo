/** Longest side sent, in pixels: same as the API keeps. */
const MAX_SIDE = 1600;

/**
 * Reduces a phone photo before sending it: a few hundred kB instead of
 * several MB on a mobile network, the right way up (the orientation is only
 * in the metadata) and without its metadata (GPS position). If the browser
 * cannot read it, the file is sent as is and the API decides.
 */
export async function shrinkPhoto(file: File): Promise<File> {
    try {
        const image = await createImageBitmap(file, {
            imageOrientation: "from-image",
        });
        const ratio = Math.min(
            1,
            MAX_SIDE / Math.max(image.width, image.height),
        );
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * ratio));
        canvas.height = Math.max(1, Math.round(image.height * ratio));
        const context = canvas.getContext("2d");
        if (!context) return file;

        // JPEG has no transparency
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        image.close();

        const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, "image/jpeg", 0.82),
        );
        return blob
            ? new File([blob], "photo.jpg", { type: "image/jpeg" })
            : file;
    } catch {
        return file;
    }
}
