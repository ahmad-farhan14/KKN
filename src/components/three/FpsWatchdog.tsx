import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';

interface FpsWatchdogProps {
  /** Called once with the measured average FPS when the scene stays below `threshold`. */
  onLowFps: (fps: number) => void;
  threshold: number;
  /** Ignore the first frames after mount/resume (shader compile, texture upload). */
  warmupMs?: number;
  /** Length of each measurement window. */
  windowMs?: number;
  /** Consecutive slow windows required before firing (avoids reacting to one hiccup). */
  strikes?: number;
}

/**
 * Renders nothing. Measures real frame rate inside the R3F render loop and reports
 * sustained low FPS. Must be placed inside <Canvas>.
 *
 * Gaps longer than 1 s (tab hidden, canvas paused out of view, resume) restart the
 * warm-up, so they are never counted as slow frames.
 */
export function FpsWatchdog({
  onLowFps,
  threshold,
  warmupMs = 2500,
  windowMs = 2500,
  strikes = 2
}: FpsWatchdogProps): null {
  const onLowFpsRef = useRef(onLowFps);
  useEffect(() => {
    onLowFpsRef.current = onLowFps;
  }, [onLowFps]);

  const lastFrameRef = useRef<number>(0);
  const warmupUntilRef = useRef<number>(0);
  const windowStartRef = useRef<number>(0);
  const framesRef = useRef<number>(0);
  const slowWindowsRef = useRef<number>(0);
  const firedRef = useRef<boolean>(false);

  useFrame(() => {
    if (firedRef.current) return;
    const now = performance.now();

    // First frame, or a long pause (hidden tab / out of view): restart warm-up.
    if (lastFrameRef.current === 0 || now - lastFrameRef.current > 1000) {
      lastFrameRef.current = now;
      warmupUntilRef.current = now + warmupMs;
      windowStartRef.current = now;
      framesRef.current = 0;
      slowWindowsRef.current = 0;
      return;
    }
    lastFrameRef.current = now;

    if (now < warmupUntilRef.current) {
      windowStartRef.current = now;
      framesRef.current = 0;
      return;
    }

    framesRef.current += 1;
    const elapsed = now - windowStartRef.current;
    if (elapsed < windowMs) return;

    const fps = (framesRef.current * 1000) / elapsed;
    windowStartRef.current = now;
    framesRef.current = 0;

    if (fps < threshold) {
      slowWindowsRef.current += 1;
      if (slowWindowsRef.current >= strikes) {
        firedRef.current = true;
        onLowFpsRef.current(Math.round(fps));
      }
    } else {
      slowWindowsRef.current = 0;
    }
  });

  return null;
}
