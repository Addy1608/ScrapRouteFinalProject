/** Normalize upload item images for display (MongoDB `images` + legacy `image`). */
export function getUploadImageList(item) {
  if (!item) return [];
  const raw = Array.isArray(item.images) ? item.images.filter(Boolean) : [];
  if (item.image && typeof item.image === "string" && item.image.trim()) {
    if (!raw.includes(item.image)) return [item.image, ...raw];
  }
  return raw.length ? raw : item.image ? [item.image] : [];
}
