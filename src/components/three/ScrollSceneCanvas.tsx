import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, PerformanceMonitor } from '@react-three/drei';
import type { OrganicDeviceTelemetry } from '../../types/telemetry';
import { ComposterBayMesh } from './ComposterBayMesh';
import { sampleMotion } from './motionConfig';
import { FpsWatchdog } from './FpsWatchdog';
import { LOW_FPS_THRESHOLD } from '../../config/performance';

interface ScrollSceneCanvasProps {
  bay: OrganicDeviceTelemetry;
  scrollProgressRef: React.MutableRefObject<number>;
  pinsOpacity: number;
  dimsOpacity: number;
  showSketchEdges: boolean;
  xrayEnabled: boolean;
  activePin: string | null;
  onSelectPin: (pinId: string | null) => void;
  /** When set, sustained low FPS is reported through this callback (used on phones). */
  onLowFps?: (fps: number) => void;
}

interface SceneRigProps extends ScrollSceneCanvasProps {
  dragYawRef: React.MutableRefObject<number>;
  dragPitchRef: React.MutableRefObject<number>;
  isMobilePerf: boolean;
  shadowMapSize: number;
  enableShadows: boolean;
}

function detectMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(max-width: 767px)').matches;
}

function detectLowEndMobile(): boolean {
  if (typeof window === 'undefined' || !detectMobileViewport()) return false;
  const cores = navigator.hardwareConcurrency ?? 8;
  const navWithMem = navigator as Navigator & { deviceMemory?: number };
  const mem = navWithMem.deviceMemory ?? 8;
  return cores <= 4 || mem <= 4;
}

const SceneRig: React.FC<SceneRigProps> = ({
  bay,
  scrollProgressRef,
  pinsOpacity,
  dimsOpacity,
  showSketchEdges,
  xrayEnabled,
  activePin,
  onSelectPin,
  dragYawRef,
  dragPitchRef,
  isMobilePerf,
  shadowMapSize,
  enableShadows
}) => {
  const { camera, size } = useThree();
  const smoothProgressRef = useRef(0);
  const lidRadRef = useRef(0);
  const frontOpacityRef = useRef(1);
  const lookAtVec = useRef(new THREE.Vector3(0, 0.48, -0.02));
  const targetPosVec = useRef(new THREE.Vector3(2.75, 2.28, 3.35));
  const targetLookVec = useRef(new THREE.Vector3(0, 0.48, -0.02));
  const smoothYawRef = useRef(0);
  const smoothPitchRef = useRef(0);

  const reducedMotionRef = useRef(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;
    const onChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const damp = reducedMotionRef.current ? 1 : Math.min(1, dt * 7.5);

    smoothProgressRef.current = THREE.MathUtils.lerp(
      smoothProgressRef.current,
      scrollProgressRef.current,
      damp
    );

    const sampled = sampleMotion(smoothProgressRef.current, xrayEnabled);
    lidRadRef.current = sampled.lidRad;
    frontOpacityRef.current = sampled.frontOpacity;

    smoothYawRef.current = THREE.MathUtils.lerp(smoothYawRef.current, dragYawRef.current, Math.min(1, dt * 8));
    smoothPitchRef.current = THREE.MathUtils.lerp(smoothPitchRef.current, dragPitchRef.current, Math.min(1, dt * 8));

    const aspect = size.width / Math.max(1, size.height);
    const isPortraitPhone = aspect < 0.72;
    const mobileScale = isPortraitPhone ? 1.88 : aspect < 0.95 ? 1.52 : aspect < 1.15 ? 1.2 : 1.0;

    // On portrait phones, gently offset camera look target slightly upward so 3D sits cleanly in middle zone
    const portraitLookYOffset = isPortraitPhone ? 0.06 : 0;
    targetLookVec.current.set(sampled.look[0], sampled.look[1] + portraitLookYOffset, sampled.look[2]);
    const relX = (sampled.cam[0] - sampled.look[0]) * mobileScale;
    const relY = (sampled.cam[1] - sampled.look[1]) * mobileScale;
    const relZ = (sampled.cam[2] - sampled.look[2]) * mobileScale;

    const r = Math.hypot(relX, relY, relZ);
    const theta = Math.atan2(relX, relZ) + smoothYawRef.current;
    const phi = THREE.MathUtils.clamp(
      Math.acos(THREE.MathUtils.clamp(relY / Math.max(0.001, r), -0.98, 0.98)) - smoothPitchRef.current,
      0.24,
      1.38
    );

    targetPosVec.current.set(
      targetLookVec.current.x + r * Math.sin(phi) * Math.sin(theta),
      targetLookVec.current.y + r * Math.cos(phi),
      targetLookVec.current.z + r * Math.sin(phi) * Math.cos(theta)
    );

    camera.position.lerp(targetPosVec.current, damp);
    lookAtVec.current.lerp(targetLookVec.current, damp);
    camera.lookAt(lookAtVec.current);
  });

  return (
    <>
      <hemisphereLight args={['#dceeff', '#ebe5d8', 0.98]} />
      <directionalLight
        position={[4.6, 6.8, 3.6]}
        intensity={1.75}
        color="#fffdf8"
        castShadow={enableShadows}
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-camera-near={1}
        shadow-camera-far={18}
        shadow-camera-left={-2.8}
        shadow-camera-right={2.8}
        shadow-camera-top={2.8}
        shadow-camera-bottom={-2.8}
        shadow-bias={-0.00035}
      />
      <directionalLight position={[-3.6, 2.8, 2.8]} intensity={0.45} color="#e6f2ff" />

      <ComposterBayMesh
        bay={bay}
        lidRadRef={lidRadRef}
        frontOpacityRef={frontOpacityRef}
        pinsOpacity={pinsOpacity}
        dimsOpacity={dimsOpacity}
        isCompactViewport={size.width < 768}
        isMobilePerf={isMobilePerf}
        showSketchEdges={showSketchEdges}
        xrayEnabled={xrayEnabled}
        activePin={activePin}
        onSelectPin={onSelectPin}
      />

      {/* Baked once (frames={1}) so plinth shadow costs ZERO per-frame GPU renders on PC & Mobile! */}
      <ContactShadows
        frames={1}
        resolution={isMobilePerf ? 128 : 256}
        position={[0, -0.091, 0.04]}
        opacity={0.34}
        scale={5.4}
        blur={1.9}
        far={2.2}
        color="#5b748f"
      />
    </>
  );
};

export const ScrollSceneCanvas: React.FC<ScrollSceneCanvasProps> = (props) => {
  const { onLowFps, ...sceneProps } = props;
  const containerRef = useRef<HTMLDivElement>(null);
  const dragYawRef = useRef(0);
  const dragPitchRef = useRef(0);
  const draggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });

  const [isMobile, setIsMobile] = useState<boolean>(() => detectMobileViewport());
  const [lowEnd] = useState<boolean>(() => detectLowEndMobile());
  const [degraded, setDegraded] = useState<boolean>(false);
  const [isInView, setIsInView] = useState<boolean>(true);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Pause WebGL completely when scrolled past Section 1 (saves battery & GPU on PC and Mobile)
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsInView(entry.isIntersecting),
      { rootMargin: '120px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Mobile-only performance scaling — PC/Desktop keeps 100% full sharpness & shadows!
  const isMobilePerf = isMobile;
  const dpr: [number, number] = isMobile
    ? degraded || lowEnd
      ? [0.85, 1]
      : [1, 1.25]
    : [1, 2];
  const shadowMapSize = isMobile ? 512 : 2048;
  const enableShadows = !(isMobile && (degraded || lowEnd));

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    // On touch phones, prioritize natural vertical scroll unless dragging horizontally
    if (e.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx) * 1.15) {
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
      return;
    }
    dragYawRef.current = THREE.MathUtils.clamp(dragYawRef.current + dx * 0.006, -0.85, 0.85);
    dragPitchRef.current = THREE.MathUtils.clamp(dragPitchRef.current + dy * 0.004, -0.25, 0.35);
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = () => {
    draggingRef.current = false;
  };

  const onDoubleClick = () => {
    dragYawRef.current = 0;
    dragPitchRef.current = 0;
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
      onDoubleClick={onDoubleClick}
      className="h-full w-full touch-pan-y cursor-grab active:cursor-grabbing"
      aria-label="Model 3D interaktif bak komposter organik bergaya arsitektural. Geser untuk melihat sudut 3D, klik dua kali untuk mereset."
      role="region"
    >
      <Canvas
        shadows={enableShadows}
        frameloop={isInView ? 'always' : 'never'}
        dpr={dpr}
        camera={{ fov: 30, near: 0.1, far: 40, position: [2.75, 2.28, 3.35] }}
        gl={{
          antialias: !lowEnd,
          alpha: true,
          powerPreference: isMobile ? 'default' : 'high-performance'
        }}
      >
        {isMobile && <PerformanceMonitor onDecline={() => setDegraded(true)} />}
        {onLowFps && <FpsWatchdog threshold={LOW_FPS_THRESHOLD} onLowFps={onLowFps} />}
        <SceneRig
          {...sceneProps}
          dragYawRef={dragYawRef}
          dragPitchRef={dragPitchRef}
          isMobilePerf={isMobilePerf}
          shadowMapSize={shadowMapSize}
          enableShadows={enableShadows}
        />
      </Canvas>
    </div>
  );
};
