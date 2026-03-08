// src/firebase/admins.js
//
// ─────────────────────────────────────────────────────────────────
//  ADD YOUR ADMIN EMAIL(S) HERE
//  Only users whose email is in this list can access /admin
// ─────────────────────────────────────────────────────────────────

export const ADMIN_EMAILS = [
  "admin@yourdomain.com",   // ← replace with your real admin email(s)
  // "another@example.com",
];

/**
 * Returns true if the given email is in the admin whitelist.
 * Comparison is case-insensitive.
 */
export const isAdmin = (email) => {
  if (!email) return false;
  return ADMIN_EMAILS.map((e) => e.toLowerCase()).includes(email.toLowerCase());
};
