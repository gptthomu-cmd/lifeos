"use client";

import * as React from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Html, Lightformer, Line, OrbitControls } from "@react-three/drei";
import type { QualitySpec } from "@/lib/quality-profile";

export interface UniverseNode {
  id: string;
  label: string;
  subtitle: string;
  href: string;
  color: string;
  position: [number, number, number];
  size?: number;
}

interface DigitalUniverseCanvasProps {
  nodes: UniverseNode[];
  quality: QualitySpec;
  selectedId: string | null;
  onSelectNode: (node: UniverseNode) => void;
}

function InstancedStarField({
  count,
  animate,
}: {
  count: number;
  animate: boolean;
}) {
  const meshRef = React.useRef<THREE.InstancedMesh>(null);
  const dummy = React.useMemo(() => new THREE.Object3D(), []);

  const positions = React.useMemo(() => {
    const arr: [number, number, number, number][] = [];
    for (let i = 0; i < count; i++) {
      // Deterministic golden-angle distribution (no flickering on re-render)
      const phi = Math.acos(1 - (2 * (i + 0.5)) / Math.max(count, 1));
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 7 + (i % 7) * 1.1;
      arr.push([
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta) * 0.65,
        r * Math.cos(phi),
        0.025 + (i % 3) * 0.012,
      ]);
    }
    return arr;
  }, [count]);

  React.useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    positions.forEach(([x, y, z, s], i) => {
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [positions, dummy]);

  useFrame((_, delta) => {
    if (!animate || !meshRef.current) return;
    meshRef.current.rotation.y += delta * 0.03;
  });

  if (count <= 0) return null;

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial color="#22D3EE" transparent opacity={0.45} />
    </instancedMesh>
  );
}

function InteractiveNodeMesh({
  node,
  isSelected,
  animate,
  onSelect,
}: {
  node: UniverseNode;
  isSelected: boolean;
  animate: boolean;
  onSelect: (node: UniverseNode) => void;
}) {
  const groupRef = React.useRef<THREE.Group>(null);
  const [hovered, setHovered] = React.useState(false);

  useFrame(({ clock }) => {
    if (!animate || !groupRef.current) return;
    const phase = node.position[0] * 0.7 + node.position[2] * 0.5;
    groupRef.current.position.y =
      node.position[1] + Math.sin(clock.elapsedTime * 0.9 + phase) * 0.14;
  });

  const radius = node.size ?? 0.42;

  return (
    <group ref={groupRef} position={node.position}>
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          onSelect(node);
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
        scale={isSelected || hovered ? 1.18 : 1}
      >
        <icosahedronGeometry args={[radius, 1]} />
        <meshStandardMaterial
          color={node.color}
          emissive={node.color}
          emissiveIntensity={isSelected || hovered ? 0.78 : 0.28}
          roughness={0.24}
          metalness={0.62}
        />
      </mesh>
      {(isSelected || hovered) && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[radius * 1.55, 0.022, 12, 48]} />
          <meshStandardMaterial
            color={node.color}
            emissive={node.color}
            emissiveIntensity={1.1}
          />
        </mesh>
      )}
      <Html distanceFactor={10} center style={{ pointerEvents: "none" }}>
        <div
          className={`whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium shadow-md transition ${
            isSelected
              ? "border-[#22D3EE] bg-[#0D0F12]/95 text-[#22D3EE]"
              : "border-[#29313A] bg-[#0D0F12]/90 text-[#F4F7FA]"
          }`}
        >
          {node.label}
        </div>
      </Html>
    </group>
  );
}

function UniverseScene({
  nodes,
  quality,
  selectedId,
  onSelectNode,
}: DigitalUniverseCanvasProps) {
  const animate = quality.allowPostRotation;
  const controlsRef = React.useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const coreRef = React.useRef<THREE.Group>(null);
  const selectedNode = React.useMemo(
    () => nodes.find((n) => n.id === selectedId) ?? null,
    [nodes, selectedId]
  );

  useFrame((_, delta) => {
    if (animate && coreRef.current) {
      coreRef.current.rotation.y += delta * 0.3;
      coreRef.current.rotation.z += delta * 0.12;
    }
    if (controlsRef.current) {
      const targetVec = selectedNode
        ? new THREE.Vector3(...selectedNode.position).multiplyScalar(0.35)
        : new THREE.Vector3(0, 0, 0);
      controlsRef.current.target.lerp(targetVec, 0.06);
      controlsRef.current.update();
    }
  });

  return (
    <>
      <color attach="background" args={["#0D0F12"]} />
      <ambientLight intensity={0.45} />
      <pointLight position={[6, 8, 6]} intensity={2.1} color="#22D3EE" />
      <pointLight position={[-6, -4, -6]} intensity={1.3} color="#D6B56D" />
      <pointLight position={[0, -6, 4]} intensity={0.9} color="#14B8A6" />

      <Environment resolution={256} frames={1}>
        <Lightformer
          form="ring"
          intensity={1.8}
          color="#22D3EE"
          scale={[6, 6, 1]}
          position={[0, 5, -5]}
        />
        <Lightformer
          form="rect"
          intensity={1.1}
          color="#D6B56D"
          scale={[7, 2, 1]}
          position={[-5, -2, 4]}
          target={[0, 0, 0]}
        />
      </Environment>

      {/* Central Spatial Core */}
      <group ref={coreRef} position={[0, 0, 0]}>
        <mesh>
          <octahedronGeometry args={[0.62, 0]} />
          <meshStandardMaterial
            color="#22D3EE"
            emissive="#14B8A6"
            emissiveIntensity={0.55}
            wireframe
          />
        </mesh>
        <mesh rotation={[Math.PI / 3, 0.4, 0]}>
          <torusGeometry args={[0.92, 0.015, 12, 64]} />
          <meshStandardMaterial
            color="#D6B56D"
            emissive="#D6B56D"
            emissiveIntensity={0.6}
          />
        </mesh>
      </group>

      {/* Connection Lines from Core to Real Workspace Nodes */}
      {nodes.map((node) => (
        <Line
          key={`line-${node.id}`}
          points={[[0, 0, 0], node.position]}
          color={selectedId === node.id ? "#22D3EE" : "#29313A"}
          lineWidth={selectedId === node.id ? 2 : 1}
          transparent
          opacity={0.78}
        />
      ))}

      {nodes.map((node) => (
        <InteractiveNodeMesh
          key={node.id}
          node={node}
          isSelected={selectedId === node.id}
          animate={animate}
          onSelect={onSelectNode}
        />
      ))}

      <InstancedStarField count={quality.particleCount} animate={animate} />
      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        minDistance={4}
        maxDistance={14}
        autoRotate={animate && !selectedId}
        autoRotateSpeed={0.35}
      />
    </>
  );
}

export default function DigitalUniverseCanvas(props: DigitalUniverseCanvasProps) {
  const [visible, setVisible] = React.useState(true);

  React.useEffect(() => {
    const onVisibility = () => {
      setVisible(document.visibilityState === "visible");
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      document.body.style.cursor = "auto";
    };
  }, []);

  return (
    <div className="h-[440px] w-full overflow-hidden rounded-2xl border border-border-subtle bg-[#0D0F12]">
      <Canvas
        dpr={props.quality.dpr}
        camera={{ position: [0, 2.4, 8.5], fov: 48 }}
        frameloop={visible && props.quality.allowPostRotation ? "always" : "demand"}
        gl={{ antialias: props.quality.mode !== "lightweight", powerPreference: "high-performance" }}
      >
        <UniverseScene {...props} />
      </Canvas>
    </div>
  );
}
