// src/firebase/roles.js

import {
  doc,
  updateDoc,
  collection,
  getDocs,
  getDoc,
} from "firebase/firestore";
import { db } from "./config";
import { auth } from "./config";

// ── Role definitions ──────────────────────────────────────────────────────────

export const ROLES = {
  admin:    "admin",
  author:   "author",
  verified: "verified",
  user:     "user",
};

export const ROLE_BADGES = {
  admin: {
    label: "Admin",
    icon:  "⚡",
    color: "#00e5ff",
    bg:    "rgba(0, 229, 255, 0.12)",
    border:"rgba(0, 229, 255, 0.4)",
  },
  author: {
    label: "Author",
    icon:  "✦",
    color: "#bf5fff",
    bg:    "rgba(191, 95, 255, 0.12)",
    border:"rgba(191, 95, 255, 0.4)",
  },
  verified: {
    label: "Verified",
    icon:  "✓",
    color: "#00ffb3",
    bg:    "rgba(0, 255, 179, 0.12)",
    border:"rgba(0, 255, 179, 0.4)",
  },
  user: null,
};

// ── Helpers ───────────────────────────────────────────────────────────────────

export const getBadge = (role) => ROLE_BADGES[role] || null;

export const canUpload = (role) =>
  role === ROLES.admin || role === ROLES.author;

export const canAccessAdmin = (role) =>
  role === ROLES.admin;

// ── Firestore helpers ─────────────────────────────────────────────────────────

/** Set a user's role */
export const setUserRole = async (uid, role) => {
  if (!Object.values(ROLES).includes(role)) throw new Error(`Invalid role: ${role}`);
  await updateDoc(doc(db, "users", uid), { role });
};

/**
 * Fetch all users.
 * - No orderBy to avoid needing a composite Firestore index.
 * - Sorts client-side by email instead.
 * - Requires Firestore rules to allow admins to read the full collection
 *   (see rules below).
 */
export const fetchAllUsers = async () => {
  const snap = await getDocs(collection(db, "users"));
  const users = snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
  // Sort client-side — avoids needing a Firestore index
  return users.sort((a, b) => (a.email || "").localeCompare(b.email || ""));
};
