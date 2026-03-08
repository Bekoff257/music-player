// src/context/AuthContext.jsx

import { createContext, useContext, useEffect, useState } from "react";
import { onAuthChange } from "../firebase/auth";
import { getUserData } from "../firebase/userData";
import { canAccessAdmin, canUpload, getBadge } from "../firebase/roles";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser]         = useState(null);
  const [userData, setUserData] = useState({ favorites: [], recentlyPlayed: [], role: "user" });
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthChange(async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const data = await getUserData(firebaseUser.uid);
        setUserData(data || { favorites: [], recentlyPlayed: [], role: "user" });
      } else {
        setUserData({ favorites: [], recentlyPlayed: [], role: "user" });
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const refreshUserData = async () => {
    if (user) {
      const data = await getUserData(user.uid);
      setUserData(data || { favorites: [], recentlyPlayed: [], role: "user" });
    }
  };

  // Derived convenience flags — always current with userData
  const role       = userData?.role || "user";
  const badge      = getBadge(role);
  const isAdmin    = canAccessAdmin(role);
  const isAuthor   = canUpload(role);      // true for both admin + author

  return (
    <AuthContext.Provider value={{
      user, userData, loading, refreshUserData,
      role, badge, isAdmin, isAuthor,
    }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
