/** Device-aware 3D quality profile detection & WebGL capability checks. */

export type QualityMode = "auto" | "immersive" | "balanced" | "lightweight" | "reduced" | "static";
export type ResolvedQuality = "immersive" | "balanced" | "lightweight" | "reduced" | "static";

export interface QualitySpec {
  mode: ResolvedQuality;
  label: string;
  dpr: [number, number];
  particleCount: number;
  allowPostRotation: boolean;
}

export const QUALITY_SPECS: Record<ResolvedQuality, QualitySpec> = {
  immersive: {
    mode: "immersive",
    label: "Full Immersive (Desktop)",
    dpr: [1, 2],
    particleCount: 600,
    allowPostRotation: true,
  },
  balanced: {
    mode: "balanced",
    label: "Balanced (Laptop)",
    dpr: [1, 1.5],
    particleCount: 320,
    allowPostRotation: true,
  },
  lightweight: {
    mode: "lightweight",
    label: "Lightweight (Android / Mobile)",
    dpr: [1, 1.25],
    particleCount: 140,
    allowPostRotation: true,
  },
  reduced: {
    mode: "reduced",
    label: "Reduced Motion",
    dpr: [1, 1.25],
    particleCount: 100,
    allowPostRotation: false,
  },
  static: {
    mode: "static",
    label: "Static 2D Fallback",
    dpr: [1, 1],
    particleCount: 0,
    allowPostRotation: false,
  },
};

export const QUALITY_STORAGE_KEY = "thomu_3d_quality_mode";

export function detectWebGLSupport(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

export function resolveQualityProfile(preferred: QualityMode = "auto"): QualitySpec {
  if (typeof window === "undefined") {
    return QUALITY_SPECS.balanced;
  }
  if (!detectWebGLSupport()) {
    return QUALITY_SPECS.static;
  }
  if (preferred !== "auto") {
    return QUALITY_SPECS[preferred];
  }
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    return QUALITY_SPECS.reduced;
  }
  const isMobile = window.innerWidth < 1024;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 8;
  if (isMobile || mem <= 4) {
    return QUALITY_SPECS.lightweight;
  }
  if (mem >= 8 && window.devicePixelRatio >= 1) {
    return QUALITY_SPECS.immersive;
  }
  return QUALITY_SPECS.balanced;
}
