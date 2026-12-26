"use client";

import * as React from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Float, Lightformer, Sparkles } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";

type CoreMode = "os" | "ai" | "finance" | "nkt";

const CORE_MODES: {
  id: CoreMode;
  label: string;
  primary: string;
  secondary: string;
  accent: string;
  speed: number;
  tag: string;
}[] = [
  {
    id: "os",
    label: "OS Core",
    primary: "#22D3EE",
    secondary: "#14B8A6",
    accent: "#D6B56D",
    speed: 1,
    tag: "UNIFIED COMMAND CENTER",
  },
  {
    id: "ai",
    label: "AI Neural",
    primary: "#14B8A6",
    secondary: "#22D3EE",
    accent: "#38BDF8",
    speed: 1.35,
    tag: "OLLAMA · QWEN · 14 AGENTS",
  },
  {
    id: "finance",
    label: "AI CFO",
    primary: "#D6B56D",
    secondary: "#22D3EE",
    accent: "#22C55E",
    speed: 0.9,
    tag: "EXACT DECIMAL INR (₹) LEDGER",
  },
  {
    id: "nkt",
    label: "NKT Group",
    primary: "#38BDF8",
    secondary: "#D6B56D",
    accent: "#14B8A6",
    speed: 1.15,
    tag: "ISOLATED BUSINESS WORKSPACES",
  },
];

function SpatialRings({
  animate,
  primary,
  secondary,
  accent,
  speed,
}: {
  animate: boolean;
  primary: string;
  secondary: string;
  accent: string;
  speed: number;
}) {
  const outerRing = React.useRef<THREE.Mesh>(null);
  const midRing = React.useRef<THREE.Mesh>(null);
  const innerRing = React.useRef<THREE.Mesh>(null);
  const coreMesh = React.useRef<THREE.Mesh>(null);
  const wireMesh = React.useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (!animate) return;
    const t = state.clock.elapsedTime * speed;
    const dt = delta * speed;
    if (outerRing.current) {
      outerRing.current.rotation.z += dt * 0.22;
      outerRing.current.rotation.x = Math.sin(t * 0.35) * 0.25 + 0.9;
    }
    if (midRing.current) {
      midRing.current.rotation.z -= dt * 0.32;
      midRing.current.rotation.y = Math.cos(t * 0.4) * 0.35 + 0.6;
    }
    if (innerRing.current) {
      innerRing.current.rotation.x += dt * 0.45;
      innerRing.current.rotation.y += dt * 0.25;
    }
    if (coreMesh.current) {
      coreMesh.current.rotation.y += dt * 0.35;
      coreMesh.current.rotation.x = Math.sin(t * 0.5) * 0.2;
    }
    if (wireMesh.current) {
      wireMesh.current.rotation.y -= dt * 0.2;
      wireMesh.current.rotation.z += dt * 0.15;
    }
    state.camera.position.x = THREE.MathUtils.lerp(
      state.camera.position.x,
      state.pointer.x * 0.9,
      0.045
    );
    state.camera.position.y = THREE.MathUtils.lerp(
      state.camera.position.y,
      state.pointer.y * 0.6,
      0.045
    );
    state.camera.lookAt(0, 0, 0);
  });

  return (
    <Float speed={animate ? 1.6 * speed : 0} rotationIntensity={0.25} floatIntensity={0.45}>
      <group>
        {/* Inner metallic core */}
        <mesh ref={coreMesh}>
          <icosahedronGeometry args={[0.76, 1]} />
          <meshStandardMaterial
            color={primary}
            emissive={primary}
            emissiveIntensity={0.65}
            metalness={0.92}
            roughness={0.12}
          />
        </mesh>

        {/* Realistic refractive glass shell */}
        <mesh ref={wireMesh} scale={1.14}>
          <icosahedronGeometry args={[1, 2]} />
          <meshPhysicalMaterial
            color={primary}
            metalness={0.1}
            roughness={0.08}
            transmission={0.78}
            thickness={0.9}
            ior={1.45}
            clearcoat={1}
            clearcoatRoughness={0.08}
            transparent
            opacity={0.75}
          />
        </mesh>

        {/* Primary Orbital Ring */}
        <mesh ref={outerRing} rotation={[0.9, 0.2, 0]}>
          <torusGeometry args={[2.06, 0.022, 16, 96]} />
          <meshStandardMaterial
            color={primary}
            emissive={primary}
            emissiveIntensity={1.1}
            metalness={0.7}
            roughness={0.2}
          />
        </mesh>

        {/* Secondary Orbital Ring */}
        <mesh ref={midRing} rotation={[0.4, 0.8, 0.3]}>
          <torusGeometry args={[1.68, 0.018, 16, 84]} />
          <meshStandardMaterial
            color={secondary}
            emissive={secondary}
            emissiveIntensity={0.95}
            metalness={0.7}
            roughness={0.25}
          />
        </mesh>

        {/* Accent Ring */}
        <mesh ref={innerRing} rotation={[1.2, 0.5, 0.9]}>
          <torusGeometry args={[1.38, 0.015, 16, 72]} />
          <meshStandardMaterial
            color={accent}
            emissive={accent}
            emissiveIntensity={0.9}
            metalness={0.85}
            roughness={0.2}
          />
        </mesh>

        {/* Orbital satellite nodes */}
        {[
          { pos: [2.06, 0, 0] as [number, number, number], color: primary },
          { pos: [-1.45, 0.85, 0.4] as [number, number, number], color: secondary },
          { pos: [0.6, -1.25, 0.8] as [number, number, number], color: accent },
        ].map((sat, idx) => (
          <mesh key={idx} position={sat.pos}>
            <sphereGeometry args={[0.088, 16, 16]} />
            <meshStandardMaterial
              color={sat.color}
              emissive={sat.color}
              emissiveIntensity={1.5}
            />
          </mesh>
        ))}
      </group>
    </Float>
  );
}

export function HeroSpatialCore({
  className = "",
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const [reducedMotion, setReducedMotion] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  const [activeMode, setActiveMode] = React.useState<CoreMode>("os");

  const mode = CORE_MODES.find((m) => m.id === activeMode) ?? CORE_MODES[0];

  React.useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      setReducedMotion(mq.matches);
      const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mq.addEventListener("change", handler);
      return () => mq.removeEventListener("change", handler);
    }
  }, []);

  if (!mounted) {
    return (
      <div
        className={`relative flex items-center justify-center rounded-2xl border border-border-subtle bg-bg-secondary/60 ${className}`}
      >
        <div className="h-24 w-24 animate-pulse rounded-full border border-accent-cyan/40 bg-accent-cyan/10" />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-border-subtle/80 bg-gradient-to-b from-bg-secondary/90 via-bg-primary to-bg-secondary/80 ${className}`}
    >
      {/* Subtle radial glow behind 3D canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(34,211,238,0.14),transparent_65%)]"
      />

      <Canvas
        dpr={[1, compact ? 1.25 : 1.75]}
        camera={{ position: [0, 0, compact ? 5.6 : 5.1], fov: 44 }}
        gl={{ antialias: true, powerPreference: "high-performance", alpha: true }}
      >
        <ambientLight intensity={0.35} />
        <pointLight position={[5, 5, 5]} intensity={2.0} color={mode.primary} />
        <pointLight position={[-5, -4, 3]} intensity={1.3} color={mode.secondary} />
        <pointLight position={[0, 4, -4]} intensity={1.0} color={mode.accent} />

        <Environment resolution={256} frames={1}>
          <Lightformer
            form="ring"
            intensity={2.2}
            color={mode.primary}
            scale={[6, 6, 1]}
            position={[0, 4, -4]}
          />
          <Lightformer
            form="rect"
            intensity={1.4}
            color={mode.accent}
            scale={[8, 2, 1]}
            position={[-5, -2, 3]}
            target={[0, 0, 0]}
          />
        </Environment>

        <SpatialRings
          animate={!reducedMotion}
          primary={mode.primary}
          secondary={mode.secondary}
          accent={mode.accent}
          speed={mode.speed}
        />

        {!reducedMotion && (
          <Sparkles
            count={compact ? 28 : 55}
            scale={5.5}
            size={1.6}
            speed={0.35 * mode.speed}
            opacity={0.55}
            color={mode.primary}
          />
        )}

        {!compact && !reducedMotion && (
          <EffectComposer>
            <Bloom
              mipmapBlur
              luminanceThreshold={0.78}
              luminanceSmoothing={0.25}
              intensity={0.45}
            />
          </EffectComposer>
        )}
      </Canvas>

      {/* Interactive 3D HUD */}
      {!compact && (
        <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-full border border-border-subtle bg-bg-primary/85 p-1 backdrop-blur-md">
            {CORE_MODES.map((item) => {
              const selected = item.id === activeMode;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveMode(item.id)}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-medium transition ${
                    selected
                      ? "bg-accent-cyan text-bg-primary"
                      : "text-text-secondary hover:text-text-primary"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <span className="pointer-events-none hidden rounded-full border border-border-subtle bg-bg-primary/85 px-2.5 py-1 font-mono text-[10px] text-accent-gold backdrop-blur-md sm:inline-block">
            {mode.tag}
          </span>
        </div>
      )}
    </div>
  );
}
