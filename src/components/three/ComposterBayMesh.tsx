import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Edges, Html, Line } from '@react-three/drei';
import type { OrganicDeviceTelemetry } from '../../types/telemetry';
import { getArchitecturalTextures } from './textures';
import { IoTHotspots } from './IoTHotspots';

interface ComposterBayMeshProps {
  bay: OrganicDeviceTelemetry;
  lidRadRef: React.MutableRefObject<number>;
  frontOpacityRef: React.MutableRefObject<number>;
  pinsOpacity: number;
  dimsOpacity: number;
  isCompactViewport: boolean;
  isMobilePerf: boolean;
  showSketchEdges: boolean;
  xrayEnabled: boolean;
  activePin: string | null;
  onSelectPin: (pinId: string | null) => void;
}

const EDGE_DARK = '#2c3a47';
const EDGE_GREEN = '#1d4d21';
const EDGE_GLASS = '#3b7ea1';

function createMonolithicFrontRosterGeometry(): THREE.ExtrudeGeometry {
  const width = 1.2;
  const height = 0.68;
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2, height);
  shape.lineTo(-width / 2, height);
  shape.closePath();

  const colCenters = [-0.42, -0.21, 0.0, 0.21, 0.42];
  const rowCenters = [0.105, 0.26, 0.415, 0.57];
  const hw = 0.052;
  const hh = 0.047;

  for (const ry of rowCenters) {
    for (const cx of colCenters) {
      const hole = new THREE.Path();
      hole.moveTo(cx - hw, ry - hh);
      hole.lineTo(cx - hw, ry + hh);
      hole.lineTo(cx + hw, ry + hh);
      hole.lineTo(cx + hw, ry - hh);
      hole.closePath();
      shape.holes.push(hole);
    }
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.085,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.0025,
    bevelSegments: 1,
    curveSegments: 1
  });
  geo.computeVertexNormals();
  return geo;
}

function createMonolithicBasePlinthGeometry(): THREE.ExtrudeGeometry {
  const halfW = 0.61;
  const h = 0.2;
  const holeHalfW = 0.19;
  const holeH = 0.15;

  const shape = new THREE.Shape();
  shape.moveTo(-halfW, 0);
  shape.lineTo(-holeHalfW, 0);
  shape.lineTo(-holeHalfW, holeH);
  shape.lineTo(holeHalfW, holeH);
  shape.lineTo(holeHalfW, 0);
  shape.lineTo(halfW, 0);
  shape.lineTo(halfW, h);
  shape.lineTo(-halfW, h);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.07,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.0025,
    bevelSegments: 1,
    curveSegments: 1
  });
  geo.translate(0, 0, -0.535);
  geo.computeVertexNormals();
  return geo;
}

function createSeamlessTopRimGeometry(): THREE.ExtrudeGeometry {
  const outerW = 1.26;
  const outerD = 1.11;
  const innerW = 1.04;
  const innerD = 0.89;

  const shape = new THREE.Shape();
  shape.moveTo(-outerW / 2, -outerD / 2);
  shape.lineTo(outerW / 2, -outerD / 2);
  shape.lineTo(outerW / 2, outerD / 2);
  shape.lineTo(-outerW / 2, outerD / 2);
  shape.closePath();

  const inner = new THREE.Path();
  inner.moveTo(-innerW / 2, -innerD / 2);
  inner.lineTo(-innerW / 2, innerD / 2);
  inner.lineTo(innerW / 2, innerD / 2);
  inner.lineTo(innerW / 2, -innerD / 2);
  inner.closePath();
  shape.holes.push(inner);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 1,
    curveSegments: 1
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export const ComposterBayMesh: React.FC<ComposterBayMeshProps> = ({
  bay,
  lidRadRef,
  frontOpacityRef,
  pinsOpacity,
  dimsOpacity,
  isCompactViewport,
  isMobilePerf,
  showSketchEdges,
  xrayEnabled,
  activePin,
  onSelectPin
}) => {
  const textures = useMemo(() => getArchitecturalTextures(), []);
  const frontWallGeo = useMemo(() => createMonolithicFrontRosterGeometry(), []);
  const basePlinthGeo = useMemo(() => createMonolithicBasePlinthGeometry(), []);
  const topRimGeo = useMemo(() => createSeamlessTopRimGeometry(), []);

  const ex = bay.extra_data;
  const showDetailEdges = showSketchEdges && !isMobilePerf;

  const lidPivotRef = useRef<THREE.Group>(null);
  const compostPileRef = useRef<THREE.Group>(null);
  const fanBladesRef = useRef<THREE.Group>(null);
  const fanSpeedRef = useRef<number>(ex.fan_on ? 9 : 0);
  const frontSolidMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const frontSolidMeshRef = useRef<THREE.Mesh>(null);
  const frontGlassMeshRef = useRef<THREE.Mesh>(null);
  const thermalGlowRef = useRef<THREE.PointLight>(null);
  const mistGroupRef = useRef<THREE.Group>(null);
  const vaporGroupRef = useRef<THREE.Group>(null);

  const mistSeeds = useMemo(() => {
    const count = isMobilePerf ? 8 : 16;
    return Array.from({ length: count }, (_, i) => ({
      phase: i / count,
      ox: Math.cos(i * 2.1) * 0.14,
      oz: Math.sin(i * 1.7) * 0.14
    }));
  }, [isMobilePerf]);

  const vaporSeeds = useMemo(() => {
    const count = isMobilePerf ? 5 : 10;
    return Array.from({ length: count }, (_, i) => ({
      phase: i / count,
      x: -0.28 + (i % 5) * 0.14,
      z: -0.14 + Math.floor(i / 5) * 0.22
    }));
  }, [isMobilePerf]);

  const thermalColor = useMemo(() => {
    if (bay.capacity_percent >= 90) return '#dc2626';
    if (ex.compost_temp >= 45) return '#f59e0b';
    if (ex.compost_temp >= 35) return '#65a30d';
    return '#38bdf8';
  }, [bay.capacity_percent, ex.compost_temp]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    // 1. Rear-hinge lid rotation
    if (lidPivotRef.current) {
      const targetLid = bay.lid_open
        ? Math.max(lidRadRef.current, (88 * Math.PI) / 180)
        : lidRadRef.current;
      lidPivotRef.current.rotation.x = THREE.MathUtils.lerp(
        lidPivotRef.current.rotation.x,
        -targetLid,
        Math.min(1, dt * 10)
      );
    }

    // 2. Dynamic organic compost fill height driven by capacity_percent (PRD height_cm!)
    if (compostPileRef.current) {
      const targetScaleY = 0.12 + (bay.capacity_percent / 100) * 1.38;
      compostPileRef.current.scale.y = THREE.MathUtils.lerp(
        compostPileRef.current.scale.y,
        targetScaleY,
        Math.min(1, dt * 6)
      );
    }

    // 3. Front monolithic roster wall crossfade -> Frosted Architectural Glass X-Ray
    const targetAlpha = xrayEnabled ? frontOpacityRef.current : 1.0;
    const isGlassMode = targetAlpha < 0.45;
    if (frontSolidMeshRef.current && frontSolidMatRef.current) {
      frontSolidMeshRef.current.visible = targetAlpha > 0.25;
      frontSolidMatRef.current.opacity = THREE.MathUtils.clamp((targetAlpha - 0.2) / 0.8, 0, 1);
      frontSolidMatRef.current.transparent = frontSolidMatRef.current.opacity < 0.99;
    }
    if (frontGlassMeshRef.current) {
      frontGlassMeshRef.current.visible = isGlassMode;
      const mat = frontGlassMeshRef.current.material as THREE.MeshStandardMaterial;
      mat.opacity = THREE.MathUtils.lerp(
        mat.opacity,
        isGlassMode ? (isMobilePerf ? 0.22 : 0.2) : 0,
        Math.min(1, dt * 8)
      );
    }

    // 4. Reactive 12V Aeration Fan blades rotation
    const targetSpeed = ex.fan_on ? 11.5 : 0;
    fanSpeedRef.current = THREE.MathUtils.lerp(fanSpeedRef.current, targetSpeed, Math.min(1, dt * 4));
    if (fanBladesRef.current && fanSpeedRef.current > 0.02) {
      fanBladesRef.current.rotation.x += fanSpeedRef.current * dt;
    }

    // 5. Subtle thermal core breathing glow
    if (thermalGlowRef.current) {
      const baseIntensity = ex.compost_temp >= 45 ? 0.72 : 0.26;
      thermalGlowRef.current.intensity = baseIntensity + Math.sin(t * 2.2) * 0.1;
    }

    // 6. EM4 Mist droplets animation when pump_on === true
    if (mistGroupRef.current) {
      mistGroupRef.current.visible = ex.pump_on;
      if (ex.pump_on) {
        mistGroupRef.current.children.forEach((child, idx) => {
          const seed = mistSeeds[idx];
          const cyc = (t * 1.15 + seed.phase) % 1;
          child.position.set(0.25 + seed.ox * cyc, 0.81 - cyc * 0.29, 0.12 + seed.oz * cyc);
          const s = 0.65 + (1 - cyc) * 0.55;
          child.scale.setScalar(s);
        });
      }
    }

    // 7. Gentle rising thermal vapor when open & active
    if (vaporGroupRef.current) {
      const showVapor = ex.compost_temp >= 42 && lidRadRef.current > 0.45 && bay.capacity_percent > 15;
      vaporGroupRef.current.visible = showVapor;
      if (showVapor) {
        vaporGroupRef.current.children.forEach((child, idx) => {
          const seed = vaporSeeds[idx];
          const cyc = (t * 0.42 + seed.phase) % 1;
          child.position.set(
            seed.x + Math.sin(t * 1.5 + idx) * 0.03,
            0.52 + cyc * 0.36,
            seed.z + Math.cos(t * 1.2 + idx) * 0.02
          );
          const s = Math.sin(cyc * Math.PI) * 1.05;
          child.scale.setScalar(Math.max(0.01, s));
        });
      }
    }
  });

  return (
    <group name="ComposterBayRoot" position={[0, 0, 0]}>
      {/* === 1. WHITE ARCHITECTURAL CUTAWAY MAQUETTE PLINTH & SITE CONTEXT === */}
      <group name="ArchitecturalMaquetteBase">
        <mesh position={[0, -0.045, 0.04]} receiveShadow castShadow>
          <boxGeometry args={[2.16, 0.09, 1.88]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.86} metalness={0.02} />
          {showSketchEdges && <Edges threshold={15} color="#475569" />}
        </mesh>

        <mesh position={[0, 0.004, 0.76]} receiveShadow>
          <boxGeometry args={[2.12, 0.008, 0.36]} />
          <meshStandardMaterial map={textures.walkwayMap} roughness={0.92} />
          {showDetailEdges && <Edges threshold={20} color="#94a3b8" />}
        </mesh>

        <group position={[0, 0.64, -0.74]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[2.14, 1.28, 0.14]} />
            <meshStandardMaterial
              map={textures.hebelMap}
              bumpMap={textures.hebelBump}
              bumpScale={0.012}
              roughness={0.9}
            />
            {showSketchEdges && <Edges threshold={18} color="#475569" />}
          </mesh>
          <mesh position={[0, 0.642, 0]}>
            <boxGeometry args={[2.14, 0.012, 0.14]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
          </mesh>
        </group>
      </group>

      {/* === 2. MONOLITHIC CONCRETE BASE PLINTH === */}
      <group name="BasePlinth">
        <mesh geometry={basePlinthGeo} castShadow receiveShadow>
          <meshStandardMaterial map={textures.plinthMap} roughness={0.88} metalness={0.02} />
          {showSketchEdges && <Edges threshold={18} color={EDGE_DARK} />}
        </mesh>
        <mesh position={[0, 0.075, -0.06]} receiveShadow>
          <boxGeometry args={[0.37, 0.145, 0.72]} />
          <meshStandardMaterial color="#4e4b45" roughness={0.95} />
        </mesh>
      </group>

      {/* === 3. SOLID BACK & SIDE MASONRY WALLS === */}
      <group name="BackAndSideWalls">
        <mesh position={[0, 0.54, -0.495]} castShadow receiveShadow>
          <boxGeometry args={[1.2, 0.68, 0.085]} />
          <meshStandardMaterial
            map={textures.concreteMap}
            bumpMap={textures.concreteBump}
            bumpScale={0.014}
            roughness={0.92}
          />
          {showSketchEdges && <Edges threshold={18} color={EDGE_DARK} />}
        </mesh>
        <mesh position={[-0.558, 0.54, -0.02]} castShadow receiveShadow>
          <boxGeometry args={[0.085, 0.68, 0.94]} />
          <meshStandardMaterial
            map={textures.concreteMap}
            bumpMap={textures.concreteBump}
            bumpScale={0.014}
            roughness={0.92}
          />
          {showSketchEdges && <Edges threshold={18} color={EDGE_DARK} />}
        </mesh>
        <mesh position={[0.558, 0.54, -0.02]} castShadow receiveShadow>
          <boxGeometry args={[0.085, 0.68, 0.94]} />
          <meshStandardMaterial
            map={textures.concreteMap}
            bumpMap={textures.concreteBump}
            bumpScale={0.014}
            roughness={0.92}
          />
          {showSketchEdges && <Edges threshold={18} color={EDGE_DARK} />}
        </mesh>
      </group>

      {/* === 4. MONOLITHIC SINGLE-SLAB PUNCHED FRONT ROSTER WALL === */}
      <group name="FrontRosterWall" position={[0, 0.2, 0.45]}>
        <mesh ref={frontSolidMeshRef} geometry={frontWallGeo} castShadow receiveShadow>
          <meshStandardMaterial
            ref={frontSolidMatRef}
            map={textures.concreteMap}
            bumpMap={textures.concreteBump}
            bumpScale={0.015}
            roughness={0.92}
            metalness={0.02}
          />
          {showSketchEdges && <Edges threshold={18} color={EDGE_DARK} />}
        </mesh>

        <mesh ref={frontGlassMeshRef} geometry={frontWallGeo} visible={false}>
          {isMobilePerf ? (
            <meshStandardMaterial
              color="#c3e3f7"
              transparent
              opacity={0.22}
              roughness={0.25}
              metalness={0.05}
              depthWrite={false}
            />
          ) : (
            <meshPhysicalMaterial
              color="#c3e3f7"
              transparent
              opacity={0.2}
              roughness={0.2}
              metalness={0.05}
              depthWrite={false}
            />
          )}
          {showSketchEdges && <Edges threshold={18} color={EDGE_GLASS} />}
        </mesh>
      </group>

      {/* === 5. SEAMLESS TOP CONCRETE COPING RIM === */}
      <mesh name="TopConcreteRim" geometry={topRimGeo} position={[0, 0.88, 0.0]} castShadow receiveShadow>
        <meshStandardMaterial map={textures.plinthMap} color="#eef4ef" roughness={0.84} />
        {showSketchEdges && <Edges threshold={18} color={EDGE_DARK} />}
      </mesh>

      {/* === 6. DYNAMIC-HEIGHT 3-LAYER ORGANIC COMPOST & MEP IoT HARDWARE === */}
      <group name="CompostInterior">
        {/* Anchored at chamber floor y=0.20 so scale.y scales height_cm realistically upward! */}
        <group ref={compostPileRef} position={[0, 0.2, 0]}>
          <mesh position={[0, 0.07, -0.02]} receiveShadow>
            <boxGeometry args={[1.02, 0.14, 0.85]} />
            <meshStandardMaterial color="#463120" roughness={0.96} />
            {showDetailEdges && <Edges threshold={25} color="#2f2014" />}
          </mesh>
          <mesh position={[0, 0.2, -0.025]} castShadow receiveShadow>
            <boxGeometry args={[1.0, 0.13, 0.82]} />
            <meshStandardMaterial
              map={textures.compostMap}
              bumpMap={isMobilePerf ? undefined : textures.compostBump}
              bumpScale={0.022}
              roughness={0.95}
            />
            {showDetailEdges && <Edges threshold={25} color="#3b2919" />}
          </mesh>
          <mesh position={[0, 0.3, -0.03]} castShadow receiveShadow>
            <boxGeometry args={[0.92, 0.08, 0.74]} />
            <meshStandardMaterial
              map={textures.compostMap}
              bumpMap={isMobilePerf ? undefined : textures.compostBump}
              bumpScale={0.026}
              color="#a98a64"
              roughness={0.95}
            />
          </mesh>
          <mesh position={[-0.18, 0.345, 0.06]} castShadow>
            <boxGeometry args={[0.26, 0.022, 0.2]} />
            <meshStandardMaterial color="#5d7738" roughness={0.9} />
          </mesh>
          <mesh position={[0.2, 0.345, -0.09]} castShadow>
            <boxGeometry args={[0.22, 0.02, 0.18]} />
            <meshStandardMaterial color="#6e8644" roughness={0.9} />
          </mesh>
        </group>

        {!isMobilePerf && (
          <pointLight
            ref={thermalGlowRef}
            position={[0.02, 0.62, -0.05]}
            color={thermalColor}
            intensity={0.62}
            distance={1.3}
            decay={2}
          />
        )}

        {/* Waterproof IP65 ESP32 Enclosure */}
        <group name="IoTControlBox" position={[0.34, 0.75, -0.4]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.24, 0.16, 0.09]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.48} metalness={0.08} />
            {showDetailEdges && <Edges threshold={18} color={EDGE_DARK} />}
          </mesh>
          <mesh position={[-0.02, 0.01, 0.047]}>
            <boxGeometry args={[0.11, 0.055, 0.006]} />
            <meshStandardMaterial color="#0f172a" roughness={0.25} />
          </mesh>
          <mesh position={[0.075, 0.04, 0.047]}>
            <sphereGeometry args={[0.012, 12, 12]} />
            <meshStandardMaterial
              color={bay.online ? '#10b981' : '#ef4444'}
              emissive={bay.online ? '#10b981' : '#ef4444'}
              emissiveIntensity={1.6}
            />
          </mesh>
          <mesh position={[-0.06, -0.09, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.028, 10]} />
            <meshStandardMaterial color="#475569" roughness={0.5} />
          </mesh>
          <mesh position={[0.04, -0.09, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.028, 10]} />
            <meshStandardMaterial color="#475569" roughness={0.5} />
          </mesh>
        </group>

        {/* Clean MEP PVC Conduit Piping */}
        <group name="MepConduits">
          <mesh position={[-0.05, 0.8, -0.435]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.011, 0.011, 0.82, 10]} />
            <meshStandardMaterial color="#64748b" roughness={0.55} metalness={0.2} />
          </mesh>
          <mesh position={[0.02, 0.78, -0.25]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.01, 0.01, 0.37, 10]} />
            <meshStandardMaterial color="#64748b" roughness={0.55} metalness={0.2} />
          </mesh>
          <mesh position={[-0.455, 0.78, -0.27]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.01, 0.01, 0.34, 10]} />
            <meshStandardMaterial color="#64748b" roughness={0.55} metalness={0.2} />
          </mesh>
        </group>

        {/* Ultrasonic Height / Level Sensor Bracket + Core Probe */}
        <group name="SensorHeightAndProbe" position={[0.02, 0.56, -0.06]}>
          <mesh position={[0, 0.22, 0]} castShadow>
            <boxGeometry args={[0.11, 0.036, 0.055]} />
            <meshStandardMaterial color="#0369a1" roughness={0.4} metalness={0.35} />
            {showDetailEdges && <Edges threshold={18} color="#0c4a6e" />}
          </mesh>
          <mesh position={[-0.026, 0.195, 0]}>
            <cylinderGeometry args={[0.016, 0.016, 0.018, 12]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.75} />
          </mesh>
          <mesh position={[0.026, 0.195, 0]}>
            <cylinderGeometry args={[0.016, 0.016, 0.018, 12]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.75} />
          </mesh>
          <mesh castShadow>
            <cylinderGeometry args={[0.011, 0.009, 0.38, 12]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.8} />
          </mesh>
        </group>

        {/* Base Load Cell Weight Pad Indicator */}
        <group name="SensorWeightBase" position={[-0.26, 0.23, 0.14]}>
          <mesh castShadow>
            <boxGeometry args={[0.14, 0.03, 0.14]} />
            <meshStandardMaterial color="#3f6b3a" roughness={0.45} metalness={0.3} />
            {showDetailEdges && <Edges threshold={18} color={EDGE_GREEN} />}
          </mesh>
        </group>

        {/* Optional Extra Sensor Module (MQ-135 / Temp) */}
        <group name="SensorExtraModule" position={[-0.04, 0.79, -0.4]}>
          <mesh castShadow>
            <boxGeometry args={[0.085, 0.07, 0.075]} />
            <meshStandardMaterial color="#b45309" roughness={0.45} metalness={0.25} />
            {showDetailEdges && <Edges threshold={18} color="#451a03" />}
          </mesh>
          <mesh position={[0, -0.055, 0]} castShadow>
            <cylinderGeometry args={[0.028, 0.028, 0.05, 14]} />
            <meshStandardMaterial color="#d4dce3" roughness={0.35} metalness={0.75} />
            {showDetailEdges && <Edges threshold={25} color="#475569" />}
          </mesh>
        </group>

        {/* 12V Aeration Fan */}
        <group name="AerationFan" position={[-0.47, 0.73, -0.1]}>
          <mesh castShadow>
            <boxGeometry args={[0.07, 0.21, 0.21]} />
            <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.3} />
            {showDetailEdges && <Edges threshold={18} color="#0f172a" />}
          </mesh>
          <mesh position={[0.036, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.082, 0.082, 0.012, 20]} />
            <meshStandardMaterial color="#1e293b" roughness={0.6} />
          </mesh>
          <group name="AerationFanPivot" ref={fanBladesRef} position={[0.044, 0, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.022, 0.022, 0.018, 12]} />
              <meshStandardMaterial color="#10b981" roughness={0.35} />
            </mesh>
            {[0, 1, 2, 3].map((idx) => (
              <mesh
                key={idx}
                rotation={[(idx * Math.PI) / 2, 0, 0]}
                position={[
                  0,
                  Math.cos((idx * Math.PI) / 2) * 0.045,
                  Math.sin((idx * Math.PI) / 2) * 0.045
                ]}
              >
                <boxGeometry args={[0.008, 0.072, 0.024]} />
                <meshStandardMaterial color="#34d399" roughness={0.35} metalness={0.15} />
              </mesh>
            ))}
          </group>
        </group>

        {/* EM4 Mist Supply Bar & Brass Nozzle */}
        <group name="MistNozzle">
          <mesh position={[0.25, 0.84, -0.16]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.58, 10]} />
            <meshStandardMaterial color="#0284c7" roughness={0.4} metalness={0.25} />
          </mesh>
          <mesh position={[0.25, 0.815, 0.12]} castShadow>
            <cylinderGeometry args={[0.018, 0.024, 0.045, 10]} />
            <meshStandardMaterial color="#d97706" roughness={0.35} metalness={0.7} />
            {showDetailEdges && <Edges threshold={20} color="#78350f" />}
          </mesh>
        </group>

        {/* Animated EM4 Mist Droplets */}
        <group ref={mistGroupRef} visible={false}>
          {mistSeeds.map((_, i) => (
            <mesh key={i}>
              <sphereGeometry args={[0.011, 8, 8]} />
              <meshStandardMaterial color="#38bdf8" transparent opacity={0.78} roughness={0.2} />
            </mesh>
          ))}
        </group>

        {/* Animated Gentle Thermal Vapor */}
        <group ref={vaporGroupRef} visible={false}>
          {vaporSeeds.map((_, i) => (
            <mesh key={i}>
              <sphereGeometry args={[0.018, 8, 8]} />
              <meshStandardMaterial color="#fbbf24" transparent opacity={0.38} roughness={0.9} />
            </mesh>
          ))}
        </group>
      </group>

      {/* === 7. REAR BARREL HINGES + MATTE GREEN STEEL LID === */}
      <group name="RearHinges">
        <mesh position={[-0.38, 0.968, -0.505]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 0.11, 12]} />
          <meshStandardMaterial color="#336e35" roughness={0.45} metalness={0.45} />
          {showDetailEdges && <Edges threshold={25} color={EDGE_GREEN} />}
        </mesh>
        <mesh position={[0.38, 0.968, -0.505]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 0.11, 12]} />
          <meshStandardMaterial color="#336e35" roughness={0.45} metalness={0.45} />
          {showDetailEdges && <Edges threshold={25} color={EDGE_GREEN} />}
        </mesh>
      </group>

      <group name="LidHingePivot" ref={lidPivotRef} position={[0, 0.965, -0.5]}>
        <mesh name="GreenSteelLid" position={[0, 0.026, 0.52]} castShadow receiveShadow>
          <boxGeometry args={[1.18, 0.044, 1.04]} />
          <meshStandardMaterial
            map={textures.greenSteelMap}
            bumpMap={isMobilePerf ? undefined : textures.greenSteelBump}
            bumpScale={0.004}
            roughness={0.56}
            metalness={0.18}
          />
          {showSketchEdges && <Edges threshold={16} color={EDGE_GREEN} />}
        </mesh>

        <group name="InspectionHatch" position={[0, 0.058, 0.54]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.34, 0.022, 0.32]} />
            <meshStandardMaterial
              map={textures.greenSteelMap}
              color="#4ea850"
              roughness={0.54}
              metalness={0.2}
            />
            {showSketchEdges && <Edges threshold={16} color={EDGE_GREEN} />}
          </mesh>
          <mesh position={[-0.09, 0.012, -0.155]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.01, 0.01, 0.045, 8]} />
            <meshStandardMaterial color="#2f6b31" roughness={0.5} metalness={0.4} />
          </mesh>
          <mesh position={[0.09, 0.012, -0.155]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.01, 0.01, 0.045, 8]} />
            <meshStandardMaterial color="#2f6b31" roughness={0.5} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0.018, 0.12]} castShadow>
            <boxGeometry args={[0.09, 0.016, 0.024]} />
            <meshStandardMaterial color="#2c632e" roughness={0.48} metalness={0.4} />
            {showDetailEdges && <Edges threshold={18} color={EDGE_GREEN} />}
          </mesh>
        </group>

        <group name="FrontHandle" position={[0, 0.036, 1.032]}>
          <mesh castShadow>
            <boxGeometry args={[0.25, 0.018, 0.022]} />
            <meshStandardMaterial color="#347536" roughness={0.42} metalness={0.45} />
            {showDetailEdges && <Edges threshold={18} color={EDGE_GREEN} />}
          </mesh>
          <mesh position={[-0.11, 0, -0.018]}>
            <boxGeometry args={[0.018, 0.018, 0.036]} />
            <meshStandardMaterial color="#347536" roughness={0.42} metalness={0.45} />
          </mesh>
          <mesh position={[0.11, 0, -0.018]}>
            <boxGeometry args={[0.018, 0.018, 0.036]} />
            <meshStandardMaterial color="#347536" roughness={0.42} metalness={0.45} />
          </mesh>
        </group>

        <group name="LidUndersideRibs" position={[0, -0.008, 0.52]}>
          <mesh position={[-0.34, 0, 0]} castShadow>
            <boxGeometry args={[0.036, 0.026, 0.94]} />
            <meshStandardMaterial color="#3d863f" roughness={0.55} metalness={0.32} />
            {showDetailEdges && <Edges threshold={18} color={EDGE_GREEN} />}
          </mesh>
          <mesh position={[0.34, 0, 0]} castShadow>
            <boxGeometry args={[0.036, 0.026, 0.94]} />
            <meshStandardMaterial color="#3d863f" roughness={0.55} metalness={0.32} />
            {showDetailEdges && <Edges threshold={18} color={EDGE_GREEN} />}
          </mesh>
          <mesh position={[0, 0, -0.22]} castShadow>
            <boxGeometry args={[0.68, 0.024, 0.034]} />
            <meshStandardMaterial color="#3d863f" roughness={0.55} metalness={0.32} />
            {showDetailEdges && <Edges threshold={18} color={EDGE_GREEN} />}
          </mesh>
          <mesh position={[0, 0, 0.22]} castShadow>
            <boxGeometry args={[0.68, 0.024, 0.034]} />
            <meshStandardMaterial color="#3d863f" roughness={0.55} metalness={0.32} />
            {showDetailEdges && <Edges threshold={18} color={EDGE_GREEN} />}
          </mesh>
        </group>
      </group>

      {/* === 8. ARCHITECTURAL CAD DIMENSION LINES (Hidden on narrow mobile for clean framing) === */}
      {dimsOpacity > 0.06 && !isCompactViewport && (
        <group name="ArchitecturalDimensions">
          <Line
            points={[
              [-0.6, 0.015, 0.72],
              [0.6, 0.015, 0.72]
            ]}
            color="#475569"
            lineWidth={1}
            transparent
            opacity={dimsOpacity * 0.75}
          />
          <Line
            points={[
              [-0.6, 0.015, 0.68],
              [-0.6, 0.015, 0.76]
            ]}
            color="#475569"
            lineWidth={1}
            transparent
            opacity={dimsOpacity * 0.75}
          />
          <Line
            points={[
              [0.6, 0.015, 0.68],
              [0.6, 0.015, 0.76]
            ]}
            color="#475569"
            lineWidth={1}
            transparent
            opacity={dimsOpacity * 0.75}
          />
          <Html position={[0, 0.02, 0.8]} center zIndexRange={[10, 0]}>
            <div
              style={{ opacity: dimsOpacity }}
              className="pointer-events-none select-none whitespace-nowrap rounded border border-blueprint bg-canvas/90 px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wider text-ink-muted"
            >
              120 CM
            </div>
          </Html>

          <Line
            points={[
              [0.74, 0.01, 0.5],
              [0.74, 0.96, 0.5]
            ]}
            color="#475569"
            lineWidth={1}
            transparent
            opacity={dimsOpacity * 0.75}
          />
          <Line
            points={[
              [0.7, 0.01, 0.5],
              [0.78, 0.01, 0.5]
            ]}
            color="#475569"
            lineWidth={1}
            transparent
            opacity={dimsOpacity * 0.75}
          />
          <Line
            points={[
              [0.7, 0.96, 0.5],
              [0.78, 0.96, 0.5]
            ]}
            color="#475569"
            lineWidth={1}
            transparent
            opacity={dimsOpacity * 0.75}
          />
          <Html position={[0.88, 0.48, 0.5]} center zIndexRange={[10, 0]}>
            <div
              style={{ opacity: dimsOpacity }}
              className="pointer-events-none select-none whitespace-nowrap rounded border border-blueprint bg-canvas/90 px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wider text-ink-muted"
            >
              95 CM
            </div>
          </Html>
        </group>
      )}

      {/* === 9. LIVE 3D IoT HOTSPOT PINS === */}
      <IoTHotspots
        bay={bay}
        opacity={pinsOpacity}
        activePin={activePin}
        onSelectPin={onSelectPin}
      />
    </group>
  );
};
