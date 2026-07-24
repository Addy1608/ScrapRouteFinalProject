export function getUser() {
  try {
    const raw = localStorage.getItem("userInfo");
    if (!raw) return null;
    const stored = JSON.parse(raw);
    if (!stored || typeof stored !== "object") return null;
    const u = stored.user || stored.userInfo || stored;
    if (!u || typeof u !== "object") return null;
    return u;
  } catch {
    return null;
  }
}

/** True when a JWT session exists in storage (source of truth for route guards). */
export function isAuthenticated() {
  const u = getUser();
  return !!(u && typeof u.token === "string" && u.token.length > 4 && u.email);
}

/**
 * Normalizes role values stored in localStorage into one of:
 * USER | VENDOR | FIELD_AGENT | ADMIN | GUEST
 */
export function getRole() {
  if (!isAuthenticated()) return "GUEST";

  const u = getUser();

  const raw =
    u?.role ??
    u?.category ??
    u?.userType ??
    "USER";

  const norm = String(raw)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/-+/g, "_");

  if (norm === "vendor") return "VENDOR";
  if (norm === "field_agent" || norm === "agent" || norm === "fieldagent") return "FIELD_AGENT";
  if (norm === "admin" || norm === "administrator") return "ADMIN";

  if (norm === "user" || norm === "seller" || norm === "customer") return "USER";

  return norm.toUpperCase();
}
