"use client";

import * as React from "react";
import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import { CuboidCollider, Physics, type RapierRigidBody, RigidBody } from "@react-three/rapier";
import type { UniverseNode } from "@/components/three/digital-universe-canvas";
import type { QualitySpec } from "@/lib/quality-profile";

interface PhysicsUniverseCanvasProps {
  nodes: UniverseNode[];
  quality: QualitySpec;
  selectedId: string | null;
  onSelectNode: (node: UniverseNode) => void;
}

function PhysicsNode({
  node,
  index,
  isSelected,
  onSelect,
}: {
  node: UniverseNode;
  index: number;
  isSelected: boolean;
  onSelect: (node: UniverseNode) => void;
}) {
  const bodyRef = React.useRef<RapierRigidBody>(null);
  const [hovered, setHovered] = React.useState(false);
  const radius = (node.size ?? 0.42) * 1.15;

  const handleClick = () => {
    onSelect(node);
    if (bodyRef.current) {
      bodyRef.current.applyImpulse(
        {
          x: ((index % 2 === 0 ? 1 : -1) * 1.4),
          y: 4.5,
          z: ((index % 3 === 0 ? -1 : 1) * 1.2),
        },
        true
      );
    }
  };

  return (
    <RigidBody
      ref={bodyRef}
      colliders="ball"
      restitution={0.78}
      friction={0.35}
      position={[
        node.position[0] * 0.75,
        2.6 + (index % 4) * 0.9,
        node.position[2] * 0.75,
      ]}
    >
      <mesh
        castShadow
        onClick={(e) => {
          e.stopPropagation();
          handleClick();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = "auto";
        }}
        scale={isSelected || hovered ? 1.15 : 1}
      >
        <icosahedronGeometry args={[radius, 1]} />
        <meshStandardMaterial
          color={node.color}
          emissive={node.color}
          emissiveIntensity={isSelected || hovered ? 0.75 : 0.3}
          metalness={0.55}
          roughness={0.25}
        />
      </mesh>
      <Html distanceFactor={10} center style={{ pointerEvents: "none" }}>
        <div
          className={`whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium shadow-md ${
            isSelected
              ? "border-[#22D3EE] bg-[#0D0F12]/95 text-[#22D3EE]"
              : "border-[#29313A] bg-[#0D0F12]/90 text-[#F4F7FA]"
          }`}
        >
          {node.label}
        </div>
      </Html>
    </RigidBody>
  );
}

export default function PhysicsUniverseCanvas({
  nodes,
  quality,
  selectedId,
  onSelectNode,
}: PhysicsUniverseCanvasProps) {
  React.useEffect(() => {
    return () => {
      document.body.style.cursor = "auto";
    };
  }, []);

  return (
    <div className="relative h-[440px] w-full overflow-hidden rounded-2xl border border-border-subtle bg-[#0D0F12]">
      <Canvas
        dpr={quality.dpr}
        camera={{ position: [0, 3.2, 8.2], fov: 48 }}
        gl={{ antialias: quality.mode !== "lightweight", powerPreference: "high-performance" }}
      >
        <color attach="background" args={["#0D0F12"]} />
        <ambientLight intensity={0.65} />
        <pointLight position={[6, 8, 6]} intensity={1.9} color="#22D3EE" />
        <pointLight position={[-6, 4, -6]} intensity={1.2} color="#D6B56D" />

        <Physics gravity={[0, -6.5, 0]}>
          {nodes.map((node, i) => (
            <PhysicsNode
              key={`${node.id}-${i}`}
              node={node}
              index={i}
              isSelected={selectedId === node.id}
              onSelect={onSelectNode}
            />
          ))}

          {/* Invisible containment arena + visible grid floor */}
          <RigidBody type="fixed" restitution={0.7}>
            <CuboidCollider args={[6, 0.2, 6]} position={[0, -1.8, 0]} />
            <CuboidCollider args={[0.2, 5, 6]} position={[-4.5, 2, 0]} />
            <CuboidCollider args={[0.2, 5, 6]} position={[4.5, 2, 0]} />
            <CuboidCollider args={[6, 5, 0.2]} position={[0, 2, -4.5]} />
            <CuboidCollider args={[6, 5, 0.2]} position={[0, 2, 4.5]} />
          </RigidBody>
        </Physics>

        <gridHelper args={[12, 16, "#22D3EE", "#1B2027"]} position={[0, -1.6, 0]} />
        <OrbitControls enablePan={false} minDistance={4} maxDistance={14} />
      </Canvas>

      <div className="pointer-events-none absolute bottom-3 left-3 rounded-full border border-border-subtle bg-bg-primary/85 px-3 py-1 text-[11px] text-accent-cyan backdrop-blur-md">
        Rapier 3D Physics Active — Click any node to launch it
      </div>
    </div>
  );
}
