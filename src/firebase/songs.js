// src/firebase/songs.js

import {
  collection,
  getDocs,
  addDoc,
  query,
  orderBy,
} from "firebase/firestore";
import { db } from "./config";

export const fetchSongs = async () => {
  const songsRef = collection(db, "songs");
  const q = query(songsRef, orderBy("title"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

export const addSong = async (songData) => {
  const songsRef = collection(db, "songs");
  const docRef = await addDoc(songsRef, {
    ...songData,
    createdAt: new Date().toISOString(),
  });
  return docRef.id;
};
