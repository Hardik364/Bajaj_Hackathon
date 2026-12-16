import React, { createContext, useState, useContext, useEffect } from 'react';
import { auth } from '../firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { Logo } from '../components/ui';

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

// Friendly name for greetings before the profile has loaded.
export const firstName = (user) =>
  (user?.displayName || user?.email?.split('@')[0] || 'athlete').split(/[\s._-]/)[0];

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const logout = () => signOut(auth);

  return (
    <AuthContext.Provider value={{ currentUser, loading, logout }}>
      {loading ? (
        <div className="grid min-h-screen place-items-center bg-bg">
          <div className="flex animate-fade-in flex-col items-center gap-4">
            <Logo className="h-12 w-12 animate-pulse" />
            <span className="sr-only">Loading FlexItOut</span>
          </div>
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
}
