// src/firebase/userData.js

import {
  doc,
  getDoc,
  updateDoc,
  arrayUnion,
  arrayRemove,
} from "firebase/firestore";
import { db } from "./config";

export const getUserData = async (uid) => {
  const docRef = doc(db, "users", uid);
  const docSnap = await getDoc(docRef);
  return docSnap.exists() ? docSnap.data() : { favorites: [], recentlyPlayed: [] };
};

export const toggleFavorite = async (uid, songId, isFavorited) => {
  const userRef = doc(db, "users", uid);
  if (isFavorited) {
    await updateDoc(userRef, { favorites: arrayRemove(songId) });
  } else {
    await updateDoc(userRef, { favorites: arrayUnion(songId) });
  }
};

export const addToRecentlyPlayed = async (uid, songId) => {
  const userRef = doc(db, "users", uid);
  const userData = await getUserData(uid);

  // Keep only last 10 recently played, avoid duplicates
  let recent = userData.recentlyPlayed || [];
  recent = recent.filter((id) => id !== songId);
  recent = [songId, ...recent].slice(0, 10);

  await updateDoc(userRef, { recentlyPlayed: recent });
};
