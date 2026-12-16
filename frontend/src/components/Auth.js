import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ThemeToggle } from './Navbar';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth';
import { Eye, EyeOff, ShieldCheck, Zap, Trophy, ArrowLeft, Mail, Target, Flame } from 'lucide-react';
import { Aurora, FloatChip } from './fx';
import { auth } from '../firebase';
import { api } from '../lib/api';
import { Spinner, Logo, Wordmark } from './ui';
import PoseFigure from './PoseFigure';

// Firebase error codes in plain words.
const MESSAGES = {
  'auth/invalid-email': 'That email address does not look right.',
  'auth/missing-email': 'Enter your email address.',
  'auth/missing-password': 'Enter your password.',
  'auth/invalid-credential': 'Email or password is incorrect.',
  'auth/wrong-password': 'Email or password is incorrect.',
  'auth/user-not-found': 'No account uses that email. Create one instead?',
  'auth/email-already-in-use': 'An account already uses that email. Sign in instead?',
  'auth/weak-password': 'Use a password with at least 6 characters.',
  'auth/too-many-requests': 'Too many attempts. Wait a minute, then try again.',
  'auth/network-request-failed': "Can't reach the sign-in service. Check your connection.",
  'auth/user-disabled': 'This account has been disabled.',
};
const friendly = (err) => MESSAGES[err?.code] || 'Something went wrong. Please try again.';

const strength = (pw) => {
  let s = 0;
  if (pw.length >= 6) s += 1;
  if (pw.length >= 10) s += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s += 1;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) s += 1;
  return s;
};
const STRENGTH = ['Too short', 'Weak', 'Okay', 'Good', 'Strong'];
const STRENGTH_TONE = ['bg-coral', 'bg-coral', 'bg-amber-400', 'bg-accent', 'bg-accent'];

export default function Auth() {
  const location = useLocation();
  const isSignUp = location.pathname === '/signup';
  const [mode, setMode] = useState('form'); // form | reset | reset-sent
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isSignUp) {
        const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const username = name.trim() || email.split('@')[0];
        // Best effort: a failure here should not block getting into the app.
        await updateProfile(user, { displayName: username }).catch(() => {});
        api(user, 'put', '/routes/auth/profile', { username: username.slice(0, 30), profile: {} }).catch(() => {});
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
      // The router sends signed-in users on to their dashboard.
    } catch (err) {
      setError(friendly(err));
      setBusy(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setMode('reset-sent');
    } catch (err) {
      // Don't reveal whether an account exists.
      if (err?.code === 'auth/user-not-found') setMode('reset-sent');
      else setError(friendly(err));
    } finally {
      setBusy(false);
    }
  };

  const pwStrength = strength(password);

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <aside className="relative isolate hidden overflow-hidden bg-[#0a0c0a] p-12 text-[#eff2ea] lg:flex lg:flex-col lg:justify-between">
        <Aurora className="-z-10" tones={['bg-lime-400/25', 'bg-sky-500/20', 'bg-violet-500/25']} />
        <div className="grid-bg absolute inset-0 -z-10 opacity-[0.15]" aria-hidden />
        <Link to="/" className="relative flex items-center gap-2 self-start rounded-lg" aria-label="FlexItOut home">
          <span className="dark"><Logo className="h-8 w-8" /></span>
          <span className="font-display text-lg font-bold">FlexIt<span className="text-[#bef264]">Out</span></span>
        </Link>
        <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#bef264]">Your AI training partner</p>
          <h2 className="mt-4 max-w-md text-4xl font-bold leading-tight">Every rep counted. Every rep checked.</h2>
        </div>
        <div className="dark relative mx-auto px-16">
          <FloatChip icon={Zap} label="Clean rep" value="+10 pts" className="left-0 top-6" />
          <FloatChip icon={Target} label="Form" value="96%" tone="text-sky-300" className="right-0 top-1/2" delay="-2s" />
          <FloatChip icon={Flame} label="Streak" value="5 days" tone="text-orange-300" className="bottom-2 left-4" delay="-4s" />
          <div className="absolute inset-10 rounded-full bg-lime-400/15 blur-2xl" aria-hidden />
          <PoseFigure exercise={isSignUp ? 'lunges' : 'squat'} className="relative h-64 w-64" />
        </div>
        <ul className="relative space-y-3 text-sm text-[#c9cfc4]">
          <li className="flex items-center gap-3"><ShieldCheck className="h-5 w-5 text-[#bef264]" /> Video stays on your device; only your numbers are saved</li>
          <li className="flex items-center gap-3"><Zap className="h-5 w-5 text-[#bef264]" /> Live form cues while you move</li>
          <li className="flex items-center gap-3"><Trophy className="h-5 w-5 text-[#bef264]" /> Points, streaks and challenges with friends</li>
        </ul>
      </aside>

      {/* Form */}
      <section className="relative flex items-center justify-center px-4 pb-12 pt-24 sm:px-6">
        <div className="absolute inset-x-4 top-4 flex items-center justify-between sm:inset-x-6 lg:justify-end">
          <Link to="/" className="rounded-lg lg:hidden" aria-label="FlexItOut home"><Wordmark /></Link>
          <ThemeToggle />
        </div>
        <div className="w-full max-w-sm animate-fade-up">
          {mode === 'form' && (
            <>
              <h1 className="text-3xl font-bold">{isSignUp ? 'Create your account' : 'Welcome back'}</h1>
              <p className="mt-2 text-muted">
                {isSignUp ? 'Free forever. Takes 20 seconds.' : 'Sign in to pick up where you left off.'}
              </p>

              {error && (
                <div role="alert" className="mt-6 rounded-xl border border-coral/30 bg-coral/10 px-4 py-3 text-sm text-ink">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                {isSignUp && (
                  <div>
                    <label htmlFor="name" className="label">Name</label>
                    <input id="name" className="input" autoComplete="nickname" maxLength={30} placeholder="What should we call you?" value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                )}
                <div>
                  <label htmlFor="email" className="label">Email</label>
                  <input id="email" type="email" className="input" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="password" className="label">Password</label>
                    {!isSignUp && (
                      <button type="button" onClick={() => { setMode('reset'); setError(''); }} className="mb-1.5 text-sm font-medium text-accent-text hover:underline">
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      className="input pr-11"
                      autoComplete={isSignUp ? 'new-password' : 'current-password'}
                      placeholder={isSignUp ? 'At least 6 characters' : 'Your password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted hover:text-ink"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {isSignUp && password && (
                    <div className="mt-2 flex items-center gap-3" aria-live="polite">
                      <div className="flex flex-1 gap-1">
                        {[1, 2, 3, 4].map((i) => (
                          <span key={i} className={`h-1 flex-1 rounded-full ${i <= pwStrength ? STRENGTH_TONE[pwStrength] : 'bg-surface-2'}`} />
                        ))}
                      </div>
                      <span className="text-xs text-muted">{STRENGTH[pwStrength]}</span>
                    </div>
                  )}
                </div>
                <button type="submit" className="btn-primary btn-lg w-full" disabled={busy || !email || password.length < (isSignUp ? 6 : 1)}>
                  {busy && <Spinner />}
                  {isSignUp ? 'Create account' : 'Sign in'}
                </button>
              </form>

              <p className="mt-6 text-center text-sm text-muted">
                {isSignUp ? 'Already have an account? ' : 'New to FlexItOut? '}
                <Link to={isSignUp ? '/login' : '/signup'} state={location.state} className="font-semibold text-accent-text hover:underline">
                  {isSignUp ? 'Sign in' : 'Create an account'}
                </Link>
              </p>
            </>
          )}

          {mode === 'reset' && (
            <>
              <button onClick={() => { setMode('form'); setError(''); }} className="btn-ghost -ml-3 mb-4">
                <ArrowLeft className="h-4 w-4" /> Back to sign in
              </button>
              <h1 className="text-3xl font-bold">Reset your password</h1>
              <p className="mt-2 text-muted">We'll email you a link to choose a new one.</p>
              {error && (
                <div role="alert" className="mt-6 rounded-xl border border-coral/30 bg-coral/10 px-4 py-3 text-sm">{error}</div>
              )}
              <form onSubmit={handleReset} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="reset-email" className="label">Email</label>
                  <input id="reset-email" type="email" className="input" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
                <button type="submit" className="btn-primary btn-lg w-full" disabled={busy || !email}>
                  {busy && <Spinner />} Send reset link
                </button>
              </form>
            </>
          )}

          {mode === 'reset-sent' && (
            <div className="text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-accent/15 text-accent-text">
                <Mail className="h-7 w-7" />
              </span>
              <h1 className="mt-5 text-2xl font-bold">Check your inbox</h1>
              <p className="mt-2 text-muted">
                If an account uses <span className="font-medium text-ink">{email}</span>, a reset link is on its way.
              </p>
              <button onClick={() => setMode('form')} className="btn-secondary mt-6">Back to sign in</button>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
