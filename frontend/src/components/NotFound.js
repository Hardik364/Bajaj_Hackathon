import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import PoseFigure from './PoseFigure';

export default function NotFound() {
  const { currentUser } = useAuth();
  return (
    <main className="container-app grid min-h-screen place-items-center pt-16">
      <div className="flex animate-fade-up flex-col items-center text-center">
        <PoseFigure exercise="plank" className="h-32 w-40" />
        <p className="eyebrow mt-4">404</p>
        <h1 className="mt-2 text-3xl font-bold">This page is taking a rest day</h1>
        <p className="mt-2 text-muted">The link may be broken, or the page may have moved.</p>
        <Link to={currentUser ? '/home' : '/'} className="btn-primary mt-6">
          Back to {currentUser ? 'your dashboard' : 'the home page'}
        </Link>
      </div>
    </main>
  );
}
