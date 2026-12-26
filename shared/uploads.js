export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGE_PIXELS = 20_000_000;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const IMAGE_BUCKET = 'portfolio-images';

// Only files created by this app in this project's bucket can be deleted.
export function managedImagePath(value, projectUrl) {
  try {
    const image = new URL(value);
    const project = new URL(projectUrl);
    const prefix = `/storage/v1/object/public/${IMAGE_BUCKET}/`;
    if (image.origin !== project.origin || image.search || image.hash || !image.pathname.startsWith(prefix)) return null;
    const path = image.pathname.slice(prefix.length);
    return /^images\/\d{4}-(0[1-9]|1[0-2])\/[a-f0-9-]{36}\.webp$/.test(path) ? path : null;
  } catch { return null; }
}
