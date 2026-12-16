import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

// Signed-out visitors go to /login and come back here after signing in.
export default function PrivateRoute({ children }) {
  const { currentUser } = useAuth();
  const location = useLocation();
  return currentUser ? children : <Navigate to="/login" replace state={{ from: location }} />;
}
