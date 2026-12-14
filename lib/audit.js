/**
 * Server-side audit actor helper (`lib/audit.js`)
 * --------------------------------------------------------------------------
 * Resolves `createdBy` / `updatedBy` strictly from verified server session or
 * RBAC context — NEVER from client request bodies. Nullable audit columns keep
 * all pre-existing MySQL rows backward-compatible (`null`).
 */

export function resolveAuditActor(actor, fallback = "system") {
  if (!actor) return fallback;
  if (typeof actor === "string") {
    const trimmed = actor.trim();
    return trimmed ? trimmed.slice(0, 191) : fallback;
  }

  const email = actor.email || actor.user?.email;
  if (email && String(email).trim()) {
    return String(email).trim().toLowerCase().slice(0, 191);
  }

  const id = actor.id ?? actor.user?.id;
  if (id !== undefined && id !== null && String(id).trim()) {
    return `user:${String(id).trim()}`.slice(0, 191);
  }

  return fallback;
}
