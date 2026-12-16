import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Play, Square, X, Camera, CameraOff, CheckCircle2, Volume2, VolumeX, Trophy, RotateCcw,
  Info, Loader2, ShieldCheck, LayoutDashboard,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../lib/api';
import { EXERCISES, getExercise, unitLabel, estimatePoints } from '../lib/exercises';
import { createCounter, updateCounter, counterValue, sessionAccuracy } from '../lib/poseLogic';
import PoseFigure from './PoseFigure';
import { Modal, Spinner, ProgressBar } from './ui';
import { Confetti, ProgressRing, CountUp } from './fx';

// ---------------------------------------------------------------------------
// Pose model: loaded once per visit and shared. TensorFlow is imported on
// demand so the rest of the app stays light.
let detectorPromise = null;
function loadDetector() {
  if (!detectorPromise) {
    detectorPromise = (async () => {
      const tf = await import('@tensorflow/tfjs');
      const poseDetection = await import('@tensorflow-models/pose-detection');
      await tf.ready();
      return poseDetection.createDetector(poseDetection.SupportedModels.MoveNet, {
        modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING,
        enableSmoothing: true,
      });
    })().catch((err) => {
      detectorPromise = null;
      throw err;
    });
  }
  return detectorPromise;
}

const BONES = [
  ['left_shoulder', 'right_shoulder'], ['left_shoulder', 'left_elbow'], ['left_elbow', 'left_wrist'],
  ['right_shoulder', 'right_elbow'], ['right_elbow', 'right_wrist'], ['left_shoulder', 'left_hip'],
  ['right_shoulder', 'right_hip'], ['left_hip', 'right_hip'], ['left_hip', 'left_knee'],
  ['left_knee', 'left_ankle'], ['right_hip', 'right_knee'], ['right_knee', 'right_ankle'],
];

function drawSkeleton(ctx, keypoints, good, colour = '#bef264') {
  const { width, height } = ctx.canvas;
  ctx.clearRect(0, 0, width, height);
  const pts = {};
  keypoints.forEach((k) => { if ((k.score ?? 0) > 0.3) pts[k.name] = k; });
  const scale = width / 640;
  ctx.lineCap = 'round';
  ctx.lineWidth = 5 * scale;
  ctx.strokeStyle = good ? colour : 'rgba(255, 255, 255, 0.85)';
  BONES.forEach(([a, b]) => {
    if (!pts[a] || !pts[b]) return;
    ctx.beginPath();
    ctx.moveTo(pts[a].x, pts[a].y);
    ctx.lineTo(pts[b].x, pts[b].y);
    ctx.stroke();
  });
  Object.values(pts).forEach((k) => {
    if (k.name.includes('eye') || k.name.includes('ear')) return;
    ctx.beginPath();
    ctx.arc(k.x, k.y, 6 * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#0a0c0a';
    ctx.fill();
    ctx.lineWidth = 3 * scale;
    ctx.strokeStyle = good ? colour : '#ffffff';
    ctx.stroke();
  });
  ctx.lineWidth = 5 * scale;
}

const CAMERA_ERRORS = {
  denied: {
    title: 'Camera access is blocked',
    body: 'Allow camera access for this site in your browser (look for the camera icon in the address bar), then try again.',
  },
  missing: { title: 'No camera found', body: 'Connect a webcam or open FlexItOut on your phone, then try again.' },
  busy: { title: 'Your camera is in use', body: 'Close other apps or tabs using the camera (video calls, etc.), then try again.' },
  insecure: { title: 'Camera needs a secure connection', body: 'Open FlexItOut over https to use the camera.' },
  model: { title: "Couldn't load the AI model", body: 'Check your internet connection and try again. The model downloads once (about 3 MB).' },
};

const cameraErrorKey = (err) => {
  if (err?.name === 'NotAllowedError' || err?.name === 'SecurityError') return 'denied';
  if (err?.name === 'NotFoundError' || err?.name === 'OverconstrainedError') return 'missing';
  if (err?.name === 'NotReadableError' || err?.name === 'AbortError') return 'busy';
  return 'missing';
};

const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

const readSound = () => {
  try { return localStorage.getItem('flexitout-sound') !== 'off'; } catch { return true; }
};

// ---------------------------------------------------------------------------

function ExercisePicker({ onPick }) {
  return (
    <main className="container-app pb-28 pt-24 md:pb-16">
      <div className="mb-8 animate-fade-up">
        <p className="eyebrow mb-2">Train</p>
        <h1 className="text-3xl font-bold sm:text-4xl">What are we doing today?</h1>
        <p className="mt-2 text-muted">Pick a move. You'll set a target and position your camera next.</p>
      </div>
      <div className="stagger grid grid-cols-1 gap-4 sm:grid-cols-2">
        {EXERCISES.map((ex, i) => (
          <button
            key={ex.id}
            onClick={() => onPick(ex.id)}
            className="card group overflow-hidden text-left transition duration-300 hover:-translate-y-1 hover:shadow-lift"
          >
            <span className={`relative flex items-center gap-5 overflow-hidden bg-gradient-to-br p-5 ${ex.theme.wash}`}>
              <span className="grid-bg absolute inset-0 opacity-30" aria-hidden />
              <span className="relative grid h-28 w-28 shrink-0 place-items-center rounded-2xl bg-surface/70 shadow-card backdrop-blur">
                <PoseFigure exercise={ex.id} className="h-24 w-24 transition duration-500 group-hover:scale-110" duration={2.2 + i * 0.2} jointClass={ex.theme.joint} />
              </span>
              <span className="relative min-w-0 flex-1">
                <span className="block text-xl font-semibold sm:text-2xl">{ex.name}</span>
                <span className="block text-sm text-muted">{ex.short}</span>
                <span className="mt-3 flex flex-wrap gap-1.5">
                  {ex.muscles.map((m) => <span key={m} className="chip bg-surface/70">{m}</span>)}
                </span>
              </span>
            </span>
            <span className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-sm">
              <span className={`font-semibold ${ex.theme.text}`}>{ex.pointsPerRep} pts per {ex.unit === 'seconds' ? 'second' : 'rep'}</span>
              <span className="hidden items-center gap-1.5 text-xs text-muted sm:flex">
                Difficulty
                {[1, 2, 3].map((d) => (
                  <span key={d} className={`h-1.5 w-4 rounded-full ${d <= ex.difficulty ? ex.theme.solid.split(' ')[0] : 'bg-surface-2'}`} />
                ))}
              </span>
              <span className="flex items-center gap-1 font-semibold">
                Start <Play className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </span>
            </span>
          </button>
        ))}
      </div>
      <p className="mt-6 flex items-center gap-2 text-sm text-muted">
        <ShieldCheck className="h-4 w-4 text-accent-text" /> Pose detection runs on this device. Video is never uploaded.
      </p>
    </main>
  );
}

export default function ExerciseDetection() {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const challengeId = location.state?.challengeId || null;
  const challengeTitle = location.state?.challengeTitle || null;
  const [exerciseId, setExerciseId] = useState(location.state?.exerciseType || null);
  const exercise = getExercise(exerciseId);
  const [target, setTarget] = useState(() => location.state?.targetReps || exercise?.targets[1] || 10);

  // select (picker) -> setup -> starting -> countdown -> active -> saving -> done
  const [phase, setPhase] = useState(exercise ? 'setup' : 'select');
  const [problem, setProblem] = useState(null);
  const [modelState, setModelState] = useState('idle'); // idle | loading | ready | error
  const [hud, setHud] = useState({ value: 0, accuracy: 0, feedback: '', visible: false, angle: null });
  const [flash, setFlash] = useState(0);
  const [countdown, setCountdown] = useState(3);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState(null);
  const [sound, setSound] = useState(readSound);
  const [aspect, setAspect] = useState(4 / 3);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const detectorRef = useRef(null);
  const counterRef = useRef(null);
  const phaseRef = useRef(phase);
  const runningRef = useRef(false);
  const rafRef = useRef(null);
  const audioRef = useRef(null);
  const startedAtRef = useRef(0);
  const finishingRef = useRef(false);
  const soundRef = useRef(sound);
  const targetRef = useRef(target);
  const exerciseIdRef = useRef(exerciseId);

  phaseRef.current = phase;
  soundRef.current = sound;
  targetRef.current = target;
  exerciseIdRef.current = exerciseId;

  // A new visit (e.g. "Quick start" from the dashboard or a challenge) resets the screen.
  useEffect(() => {
    const id = location.state?.exerciseType || null;
    const ex = getExercise(id);
    setExerciseId(id);
    setTarget(location.state?.targetReps || ex?.targets[1] || 10);
    setPhase(ex ? 'setup' : 'select');
    setResult(null);
    setProblem(null);
  }, [location.key, location.state]);

  // Start downloading the model while the user reads the setup screen.
  useEffect(() => {
    if (phase !== 'setup' || modelState === 'ready' || modelState === 'loading') return;
    setModelState('loading');
    loadDetector()
      .then((d) => { detectorRef.current = d; setModelState('ready'); })
      .catch(() => setModelState('error'));
  }, [phase, modelState]);

  const beep = useCallback((freq = 880, ms = 90) => {
    if (!soundRef.current || !audioRef.current) return;
    try {
      const ctx = audioRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + ms / 1000);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + ms / 1000 + 0.02);
    } catch {
      // sound is optional
    }
  }, []);

  const stopCamera = useCallback(() => {
    runningRef.current = false;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  // Always release the camera when leaving the page.
  useEffect(() => stopCamera, [stopCamera]);

  const finish = useCallback(async () => {
    if (finishingRef.current) return;
    finishingRef.current = true;
    const counter = counterRef.current;
    const value = counter ? counterValue(counter) : 0;
    const accuracy = counter ? sessionAccuracy(counter) : 0;
    const seconds = Math.round((performance.now() - startedAtRef.current) / 1000);
    stopCamera();

    const base = { value, accuracy, seconds, exerciseId, challengeId, target: targetRef.current };
    if (value < 1) {
      setResult({ ...base, saved: false, empty: true });
      setPhase('done');
      finishingRef.current = false;
      return;
    }
    setPhase('saving');
    await save(base);
    finishingRef.current = false;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exerciseId, challengeId, stopCamera]);

  const save = async (base) => {
    const payload = { exerciseType: base.exerciseId, reps: base.value, accuracy: base.accuracy, score: base.value * base.accuracy };
    const completesChallenge = base.challengeId && base.value >= base.target;
    try {
      if (completesChallenge) {
        const res = await api(currentUser, 'put', `/challenges/${base.challengeId}/complete`, { ...payload, completedReps: base.value });
        setResult({ ...base, saved: true, points: res.points, bonus: res.bonus, completedChallenge: true });
      } else {
        const rec = await api(currentUser, 'post', '/routes/exercise/complete', payload);
        setResult({ ...base, saved: true, points: rec.points, bonus: 0, missedChallenge: !!base.challengeId });
      }
    } catch (err) {
      setResult({ ...base, saved: false, error: err.message });
    }
    setPhase('done');
  };

  const loop = useCallback(async () => {
    if (!runningRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const detector = detectorRef.current;
    if (video && canvas && detector && video.readyState >= 2) {
      try {
        const poses = await detector.estimatePoses(video);
        if (!runningRef.current) return;
        const keypoints = poses[0]?.keypoints || [];
        let res = null;
        if (phaseRef.current === 'active' && counterRef.current) {
          res = updateCounter(counterRef.current, keypoints, performance.now());
          if (res.event) {
            const v = counterValue(counterRef.current);
            if (res.event.type === 'rep') {
              setFlash((f) => f + 1);
              beep(res.event.accuracy >= 80 ? 988 : 784);
            } else if (v % 10 === 0) {
              setFlash((f) => f + 1);
              beep(988);
            }
          }
          const counter = counterRef.current;
          const value = counterValue(counter);
          setHud((h) => {
            const next = { value, accuracy: sessionAccuracy(counter), feedback: res.feedback, visible: res.visible, angle: res.angle };
            return h.value === next.value && h.accuracy === next.accuracy && h.feedback === next.feedback && h.visible === next.visible && h.angle === next.angle ? h : next;
          });
          if (value >= targetRef.current) {
            beep(1319, 220);
            finish();
            return;
          }
        } else {
          const visible = keypoints.filter((k) => (k.score ?? 0) > 0.3).length >= 10;
          setHud((h) => (h.visible === visible ? h : { ...h, visible }));
        }
        drawSkeleton(canvas.getContext('2d'), keypoints, res?.visible, getExercise(exerciseIdRef.current)?.theme.hex);
      } catch {
        // a dropped frame is fine; keep going
      }
    }
    rafRef.current = requestAnimationFrame(loop);
  }, [beep, finish]);

  const start = async () => {
    setProblem(null);
    setResult(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setProblem('insecure');
      return;
    }
    try {
      audioRef.current ||= new (window.AudioContext || window.webkitAudioContext)();
      audioRef.current.resume?.();
    } catch {
      // no audio support
    }
    setPhase('starting');
    try {
      const [stream, detector] = await Promise.all([
        navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false }),
        loadDetector().catch((e) => { e.isModel = true; throw e; }),
      ]);
      detectorRef.current = detector;
      setModelState('ready');
      streamRef.current = stream;
      const video = videoRef.current;
      video.srcObject = stream;
      await new Promise((resolve) => {
        if (video.readyState >= 1) resolve();
        else video.onloadedmetadata = () => resolve();
      });
      await video.play().catch(() => {});
      const w = video.videoWidth || 640;
      const h = video.videoHeight || 480;
      canvasRef.current.width = w;
      canvasRef.current.height = h;
      setAspect(w / h);
    } catch (err) {
      stopCamera();
      setPhase('setup');
      if (err?.isModel) setModelState('error');
      setProblem(err?.isModel ? 'model' : cameraErrorKey(err));
      return;
    }

    counterRef.current = createCounter(exerciseId);
    setHud({ value: 0, accuracy: 0, feedback: 'Get into position', visible: false, angle: null });
    setElapsed(0);
    runningRef.current = true;
    rafRef.current = requestAnimationFrame(loop);
    setCountdown(3);
    setPhase('countdown');
  };

  // 3-2-1 before counting starts.
  useEffect(() => {
    if (phase !== 'countdown') return undefined;
    if (countdown === 0) {
      startedAtRef.current = performance.now();
      counterRef.current = createCounter(exerciseId);
      beep(1175, 160);
      setPhase('active');
      return undefined;
    }
    beep(660, 120);
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, countdown, exerciseId, beep]);

  // Workout clock.
  useEffect(() => {
    if (phase !== 'active') return undefined;
    const t = setInterval(() => setElapsed(Math.round((performance.now() - startedAtRef.current) / 1000)), 500);
    return () => clearInterval(t);
  }, [phase]);

  const discard = () => {
    stopCamera();
    setPhase('setup');
  };

  const toggleSound = () => {
    setSound((s) => {
      try { localStorage.setItem('flexitout-sound', s ? 'off' : 'on'); } catch { /* ignore */ }
      return !s;
    });
  };

  const pick = (id) => {
    const ex = getExercise(id);
    setExerciseId(id);
    setTarget(ex.targets[1]);
    setPhase('setup');
  };

  if (phase === 'select' || !exercise) return <ExercisePicker onPick={pick} />;

  const inSession = ['starting', 'countdown', 'active', 'saving'].includes(phase);
  const unit = exercise.unit === 'seconds' ? 'sec' : 'reps';
  const progress = Math.min(100, (hud.value / target) * 100);

  return (
    <main className="container-app pb-28 pt-24 md:pb-16">
      {/* Top bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {!inSession && (
            <button
              onClick={() => (challengeId ? navigate('/challenges') : setPhase('select'))}
              className="btn-ghost h-10 w-10 p-0"
              aria-label={challengeId ? 'Back to challenges' : 'Choose another exercise'}
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <div>
            {challengeId && (
              <p className="flex items-center gap-1.5 text-xs font-semibold text-accent-text">
                <Trophy className="h-3.5 w-3.5" /> {challengeTitle || 'Challenge'}
              </p>
            )}
            <h1 className="text-2xl font-bold sm:text-3xl">{exercise.name}</h1>
          </div>
        </div>
        <button onClick={toggleSound} className="btn-secondary" aria-pressed={sound}>
          {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          Sound {sound ? 'on' : 'off'}
        </button>
      </div>

      {/* Setup */}
      {phase === 'setup' && (
        <div className="grid animate-fade-up grid-cols-1 gap-6 lg:grid-cols-5">
          <section className="card overflow-hidden lg:col-span-3">
            <div className={`relative grid place-items-center overflow-hidden bg-gradient-to-br py-8 ${exercise.theme.wash}`}>
              <div className="grid-bg absolute inset-0 opacity-40" aria-hidden />
              <PoseFigure exercise={exercise.id} className="relative h-56 w-56" jointClass={exercise.theme.joint} />
              <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
                {exercise.muscles.map((m) => <span key={m} className="chip bg-surface/80 backdrop-blur">{m}</span>)}
              </div>
            </div>
            <div className="p-6">
              <h2 className="text-lg font-semibold">Form cues</h2>
              <ol className="mt-3 space-y-2">
                {exercise.cues.map((c, i) => (
                  <li key={c} className="flex gap-3 text-sm">
                    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full font-display text-xs font-bold ${exercise.theme.soft} ${exercise.theme.text}`}>{i + 1}</span>
                    <span className="pt-0.5">{c}</span>
                  </li>
                ))}
              </ol>
              <div className="mt-5 flex gap-3 rounded-xl bg-surface-2 p-4 text-sm">
                <Camera className="mt-0.5 h-4 w-4 shrink-0 text-accent-text" />
                <p><span className="font-semibold">Camera: </span><span className="text-muted">{exercise.camera}</span></p>
              </div>
            </div>
          </section>

          <section className="card flex flex-col p-6 lg:col-span-2">
            <h2 className="text-lg font-semibold">{challengeId ? 'Challenge target' : 'Set your target'}</h2>
            {challengeId ? (
              <p className="mt-2 text-sm text-muted">
                Reach <span className="font-semibold text-ink">{target} {unitLabel(exercise, target)}</span> in one set to complete the challenge and earn the{' '}
                <span className="font-semibold text-ink">+{exercise.completionBonus}</span> bonus.
              </p>
            ) : (
              <>
                <p className="mt-1 text-sm text-muted">The set ends and saves automatically when you hit it. You can also finish early.</p>
                <div className="mt-4 grid grid-cols-4 gap-2">
                  {exercise.targets.map((t) => (
                    <button
                      key={t}
                      onClick={() => setTarget(t)}
                      className={`rounded-xl border py-3 font-display text-lg font-bold transition ${target === t ? `border-transparent shadow-card ${exercise.theme.solid}` : 'border-line hover:bg-surface-2'}`}
                      aria-pressed={target === t}
                    >
                      {t}
                      <span className="block text-[10px] font-medium uppercase tracking-wider opacity-70">{unit}</span>
                    </button>
                  ))}
                </div>
                <label htmlFor="custom-target" className="label mt-4">Custom</label>
                <input
                  id="custom-target"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={exercise.unit === 'seconds' ? 600 : 200}
                  className="input"
                  value={target}
                  onChange={(e) => setTarget(Math.max(1, Math.min(exercise.unit === 'seconds' ? 600 : 200, Number(e.target.value) || 1)))}
                />
              </>
            )}

            <div className="mt-5 rounded-xl border border-line p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted">Up to</span>
                <span className="font-semibold">
                  {estimatePoints(exercise, target, 100) + (challengeId ? exercise.completionBonus : 0)} pts
                </span>
              </div>
              <p className="mt-1 text-xs text-muted">{exercise.pointsPerRep} per {exercise.unit === 'seconds' ? 'second' : 'rep'}, scaled by your form score.</p>
            </div>

            {problem && (
              <div role="alert" className="mt-5 flex gap-3 rounded-xl border border-coral/30 bg-coral/10 p-4 text-sm">
                <CameraOff className="mt-0.5 h-5 w-5 shrink-0 text-coral" />
                <div>
                  <p className="font-semibold">{CAMERA_ERRORS[problem].title}</p>
                  <p className="mt-1 text-muted">{CAMERA_ERRORS[problem].body}</p>
                </div>
              </div>
            )}

            <div className="mt-auto pt-6">
              <button onClick={start} className="btn-primary btn-lg w-full">
                <Camera className="h-5 w-5" /> {problem ? 'Try again' : 'Start camera'}
              </button>
              <p className="mt-3 flex items-center justify-center gap-2 text-xs text-muted" aria-live="polite">
                {modelState === 'ready' && <><CheckCircle2 className="h-3.5 w-3.5 text-accent-text" /> AI model ready</>}
                {modelState === 'loading' && <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading AI model…</>}
                {modelState === 'error' && <><Info className="h-3.5 w-3.5 text-coral" /> Model didn't load. Starting will retry.</>}
              </p>
            </div>
          </section>
        </div>
      )}

      {/* Live stage: kept mounted during a session so the video element exists */}
      <div className={inSession ? 'grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px]' : 'hidden'}>
        <div
          className="dark relative mx-auto w-full overflow-hidden rounded-3xl border border-line bg-black shadow-lift"
          style={{ aspectRatio: aspect, maxWidth: `calc(72vh * ${aspect})` }}
        >
          <video ref={videoRef} className="absolute inset-0 h-full w-full -scale-x-100 object-contain" playsInline muted />
          <canvas ref={canvasRef} className="absolute inset-0 h-full w-full -scale-x-100" />

          {/* Status */}
          <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2 text-xs">
            <span className="flex items-center gap-2 rounded-full bg-black/60 px-3 py-1.5 font-medium text-white backdrop-blur">
              {phase === 'starting' ? (
                <><Spinner className="h-3.5 w-3.5" /> {modelState === 'ready' ? 'Starting camera…' : 'Loading AI model…'}</>
              ) : hud.visible ? (
                <><span className="h-2 w-2 rounded-full" style={{ backgroundColor: exercise.theme.hex }} /> Tracking</>
              ) : (
                <><span className="h-2 w-2 animate-pulse rounded-full bg-coral" /> Step into view</>
              )}
            </span>
            <span className="tabular rounded-full bg-black/60 px-3 py-1.5 font-medium text-white backdrop-blur">{formatTime(elapsed)}</span>
          </div>

          {/* Countdown */}
          {phase === 'countdown' && (
            <div className="absolute inset-0 grid place-items-center bg-black/40 backdrop-blur-[2px]">
              <div className="text-center text-white">
                <p key={countdown} className={`animate-pop font-display text-8xl font-bold ${exercise.theme.text}`}>{countdown || 'Go'}</p>
                <p className="mt-2 text-sm text-white/80">{hud.visible ? 'Looking good. Get ready!' : 'Step back so your whole body is in view'}</p>
              </div>
            </div>
          )}

          {/* Live feedback */}
          {phase === 'active' && (
            <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-3">
              <div className="flex items-center gap-3 rounded-2xl bg-black/65 p-2.5 pr-4 text-white backdrop-blur">
                <ProgressRing value={progress} size={84} stroke={8} colors={exercise.theme.ring} track="stroke-white/15" label="Progress toward target">
                  <p key={flash} className="tabular animate-pop font-display text-3xl font-bold leading-none">{hud.value}</p>
                </ProgressRing>
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-white/60">{exercise.unit === 'seconds' ? 'Seconds' : 'Reps'}</p>
                  <p className="font-display text-lg font-bold">of {target}</p>
                </div>
              </div>
              <p className="max-w-[60%] rounded-2xl bg-black/65 px-4 py-3 text-right text-sm font-medium text-white backdrop-blur" aria-live="polite">
                {hud.feedback}
              </p>
            </div>
          )}

          {phase === 'saving' && (
            <div className="absolute inset-0 grid place-items-center bg-black/60 text-white backdrop-blur-sm">
              <p className="flex items-center gap-2 font-medium"><Spinner className="h-5 w-5" /> Saving your set…</p>
            </div>
          )}
        </div>

        {/* Side panel */}
        <aside className="card flex flex-col gap-5 p-5">
          <div>
            <div className="mb-2 flex justify-between text-sm">
              <span className="text-muted">Progress</span>
              <span className="tabular font-semibold">{hud.value} / {target} {unit}</span>
            </div>
            <ProgressBar value={progress} className="h-2.5" tone={exercise.theme.solid.split(' ')[0]} />
          </div>
          <div>
            <div className="mb-2 flex justify-between text-sm">
              <span className="text-muted">Form score</span>
              <span className="tabular font-semibold">{hud.accuracy ? `${hud.accuracy}%` : '–'}</span>
            </div>
            <ProgressBar value={hud.accuracy} className="h-2.5" tone={hud.accuracy && hud.accuracy < 65 ? 'bg-coral' : 'bg-accent'} />
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl bg-surface-2 p-3">
              <p className="text-xs text-muted">Points so far</p>
              <p className="tabular font-display text-xl font-bold">{estimatePoints(exercise, hud.value, hud.accuracy)}</p>
            </div>
            <div className="rounded-xl bg-surface-2 p-3">
              <p className="text-xs text-muted">{exercise.id === 'plank' ? 'Body line' : 'Joint angle'}</p>
              <p className="tabular font-display text-xl font-bold">{hud.angle !== null ? `${hud.angle}°` : '–'}</p>
            </div>
          </div>
          <ul className="space-y-1.5 text-xs text-muted">
            {exercise.cues.map((c) => <li key={c}>• {c}</li>)}
          </ul>
          <div className="mt-auto grid gap-2">
            <button onClick={finish} className="btn-primary" disabled={phase !== 'active'}>
              <Square className="h-4 w-4" /> Finish & save
            </button>
            <button onClick={discard} className="btn-ghost" disabled={phase === 'saving'}>
              <X className="h-4 w-4" /> Discard set
            </button>
          </div>
        </aside>
      </div>

      {/* Result */}
      <Modal open={phase === 'done' && !!result} onClose={() => setPhase('setup')} labelledBy="result-title" size="max-w-md">
        {result && (
          <div className="text-center">
            {result.saved && (result.completedChallenge || result.value >= result.target) && <Confetti />}
            {result.empty ? (
              <>
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-surface-2"><Info className="h-7 w-7 text-muted" /></span>
                <h2 id="result-title" className="mt-4 text-2xl font-bold">No {exercise.unit === 'seconds' ? 'hold' : 'reps'} counted</h2>
                <p className="mt-2 text-sm text-muted">
                  Make sure your whole body is in view and follow the cues. {exercise.camera}
                </p>
              </>
            ) : (
              <>
                <span className="relative mx-auto grid h-16 w-16 place-items-center">
                  <span className="absolute inset-0 animate-pulse-ring rounded-full" style={{ backgroundColor: `${exercise.theme.hex}66` }} aria-hidden />
                  <span className={`relative grid h-16 w-16 animate-pop place-items-center rounded-full bg-gradient-to-br shadow-lift ${exercise.theme.gradient} ${exercise.theme.solid.split(' ')[1]}`}>
                    <Trophy className="h-8 w-8" />
                  </span>
                </span>
                <h2 id="result-title" className="mt-4 text-2xl font-bold">
                  {result.completedChallenge ? 'Challenge complete!' : result.value >= result.target ? 'Target smashed!' : 'Set finished'}
                </h2>
                <div className="mt-5 grid grid-cols-3 gap-2">
                  <div className="rounded-xl bg-surface-2 p-3">
                    <p className="tabular font-display text-2xl font-bold">{result.value}</p>
                    <p className="text-xs text-muted">{unitLabel(exercise, result.value)}</p>
                  </div>
                  <div className="rounded-xl bg-surface-2 p-3">
                    <p className="tabular font-display text-2xl font-bold">{result.accuracy}%</p>
                    <p className="text-xs text-muted">form</p>
                  </div>
                  <div className="rounded-xl bg-surface-2 p-3">
                    <p className="tabular font-display text-2xl font-bold">{formatTime(result.seconds)}</p>
                    <p className="text-xs text-muted">time</p>
                  </div>
                </div>
                {result.saved ? (
                  <p className="mt-5 rounded-xl bg-accent/15 px-4 py-3 text-sm font-semibold text-accent-text">
                    +<CountUp value={result.points} /> points saved{result.bonus ? `, including the +${result.bonus} challenge bonus` : ''}
                  </p>
                ) : (
                  <div role="alert" className="mt-5 rounded-xl bg-coral/10 px-4 py-3 text-sm">
                    <p className="font-semibold">Couldn't save this set</p>
                    <p className="text-muted">{result.error}</p>
                    <button
                      className="btn-secondary mt-3"
                      onClick={() => { setPhase('saving'); save(result); }}
                    >
                      Try saving again
                    </button>
                  </div>
                )}
                {result.missedChallenge && result.saved && (
                  <p className="mt-3 text-sm text-muted">
                    Saved as a regular set. Reach {result.target} in one set to complete the challenge.
                  </p>
                )}
              </>
            )}
            <div className="mt-6 grid gap-2">
              {!result.completedChallenge && (
                <button className="btn-primary btn-lg" onClick={start}>
                  <RotateCcw className="h-4 w-4" /> {result.empty ? 'Try again' : 'Another set'}
                </button>
              )}
              {challengeId ? (
                <Link to="/challenges" className={result.completedChallenge ? 'btn-primary btn-lg' : 'btn-secondary'}>
                  <Trophy className="h-4 w-4" /> Back to challenges
                </Link>
              ) : (
                <Link to="/home" className="btn-secondary">
                  <LayoutDashboard className="h-4 w-4" /> Dashboard
                </Link>
              )}
            </div>
          </div>
        )}
      </Modal>
    </main>
  );
}
