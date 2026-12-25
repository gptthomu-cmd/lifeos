# THOMU Life OS — 3D, Motion & Interaction Engineering Report

## 1. Architecture Assessment & Dependency Selection
Audited `apps/web` (`Next.js 15.5.31`, `React 19.1.10`, `TypeScript 5.8.3`, `Tailwind CSS 3.4.17`) and selected only React 19-compatible, production-stable packages:
- **`motion@12+`:** Central UI motion, `MotionConfig reducedMotion="user"`, and `PageTransition` wrapper (`apps/web/src/lib/motion.ts`, `motion-provider.tsx`).
- **`three` + `@types/three` + `@react-three/fiber@^9.5.0` + `@react-three/drei@^10.7.0`:** React 19-native WebGL rendering stack, isolated inside `next/dynamic(..., { ssr: false })` on `/universe` so ordinary productivity routes pay zero 3D bundle cost.
- **Experimental WebGPU / Three.js TSL Note:** Kept out of production bundle until cross-browser Safari/Android WebGPU stability is validated; standard WebGL2 + adaptive DPR + `InstancedMesh` runs reliably across Windows, Linux, macOS, and Android.
- **Future Phased Additions (Deferred to keep initial bundle lean):** GSAP ScrollTrigger, Theatre.js, Rive, Apache ECharts, and TanStack Table can be added incrementally on demand.

## 2. Motion Design System (`apps/web/src/lib/motion.ts`)
- Unified easing curve `THOMU_EASE = [0.22, 1, 0.36, 1]` and spring `THOMU_SPRING`.
- `ThomuMotionProvider` wraps the root layout with `<MotionConfig reducedMotion="user">`, automatically disabling transform transitions when OS `prefers-reduced-motion` is active.
- `PageTransition` animates route changes cleanly without conflicting CSS keyframe animations on the same transform property.

## 3. Three.js Architecture & Device Quality Profiles (`apps/web/src/lib/quality-profile.ts`)
- **Lazy-Loaded Scene:** `DigitalUniverseCanvas` loads only on `/universe` (`ssr: false`) with an ErrorBoundary and automatic 2D Static Fallback if WebGL is disabled.
- **Visibility-Based Suspension:** Listens to `document.visibilityState` and switches `frameloop` to `"demand"` when hidden or in Reduced Motion mode.
- **Instanced Rendering:** `InstancedStarField` renders background particles in a single GPU draw call (`600` desktop immersive, `320` balanced laptop, `140` Android lightweight, `0` static).
- **Real Data Modes on `/universe`:**
  1. `Digital Universe`: Live task, INR finance, project/goal, business asset, Second Brain, and AI telemetry.
  2. `AI Command 3D`: Scoped AI agents & `READ`/`SUGGEST`/`CONFIRM` tiers.
  3. `Knowledge Galaxy`: Real uploaded workspace documents & courses.
  4. `Business Universe`: Real authorized Personal & NKT Business workspaces.

## 4. Accessibility & Performance Guardrails
- 3D is strictly optional — every module remains 100% accessible via standard 2D navigation, mobile bottom bar, and `Ctrl+K` global search.
- Users can override 3D quality (`Auto`, `Full Immersive`, `Balanced`, `Lightweight`, `Reduced Motion`, `Static 2D Fallback`) in `/settings` or directly on `/universe`.
