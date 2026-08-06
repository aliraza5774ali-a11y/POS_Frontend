
/**
 * hasPermission(state, permissionKey) — UI-only convenience selector.
 * Mirrors the backend's requirePermission() exactly: NO role === 'admin'
 * bypass. An admin account only returns true here because it's genuinely in
 * a group with that permission ALLOWed (seed:admin sets this up) — same as
 * any other user. Never trust this alone for anything sensitive; the real
 * gate is requirePermission() on the backend, this only decides what to show/hide.
 */
export function hasPermission(state, permissionKey) {
  const { permissions } = state.auth;
  return (permissions || []).includes(permissionKey);
}

/**
 * hasAnyPermission(state, [keys]) — true if the user holds at least one of
 * the given permission keys. Useful for a nav item satisfied by more than
 * one underlying capability.
 */
export function hasAnyPermission(state, permissionKeys) {
  const owned = new Set(state.auth.permissions || []);
  return permissionKeys.some((key) => owned.has(key));
}

/**
 * hasAllPermissions(state, [keys]) — true only if every key is held.
 */
export function hasAllPermissions(state, permissionKeys) {
  const owned = new Set(state.auth.permissions || []);
  return permissionKeys.every((key) => owned.has(key));
}