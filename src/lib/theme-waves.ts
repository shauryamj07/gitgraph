export type ThemeWaveVariant = 'symbiote' | 'tide' | 'vortex';

export const THEME_WAVE_VARIANTS: readonly ThemeWaveVariant[] = [
  'symbiote',
  'tide',
  'vortex',
] as const;

export interface WaveFrameGeometry {
  variant: ThemeWaveVariant;
  gradientId: string;
  clipCss: string;
  svgPath: string;
  outerStrokeWidth: number;
  coreStrokeWidth: number;
  strokeOpacity: number;
}

export interface WaveFrameInput {
  cx: number;
  cy: number;
  viewportWidth: number;
  viewportHeight: number;
  maxRadius: number;
  progress: number;
  nextDark: boolean;
  variant: ThemeWaveVariant;
}

function buildPillAnchoredWave(
  cx: number,
  cy: number,
  points: number,
  baseR: number,
  radiusAtTheta: (theta: number) => number
): { polyPts: string[]; svgPath: string } {
  const polyPts: string[] = [];
  let svgPath = '';
  // Cap inward wave excursion proportional to baseR so every variant emerges from and merges back into the pill center
  const minSafeR = Math.max(2, baseR * 0.52);

  for (let i = 0; i < points; i++) {
    const theta = (i / points) * Math.PI * 2;
    const r = Math.max(minSafeR, radiusAtTheta(theta));
    const px = (cx + r * Math.cos(theta)).toFixed(1);
    const py = (cy + r * Math.sin(theta)).toFixed(1);
    polyPts.push(`${px}px ${py}px`);
    svgPath += i === 0 ? `M ${px} ${py}` : ` L ${px} ${py}`;
  }
  svgPath += ' Z';

  return { polyPts, svgPath };
}

function computeSymbioteShape(
  cx: number,
  cy: number,
  maxRadius: number,
  p: number,
  baseR: number,
  edgeTaper: number
): { polyPts: string[]; svgPath: string } {
  const maxAmp = Math.min(135, Math.max(54, maxRadius * 0.11));
  const waveScale = Math.min(baseR * 0.36, edgeTaper * maxAmp);

  return buildPillAnchoredWave(cx, cy, 72, baseR, (theta) => {
    const wave =
      waveScale *
      (0.55 * Math.sin(theta * 5 + p * 5.8) +
        0.28 * Math.cos(theta * 3 - p * 4.2) +
        0.17 * Math.sin(theta * 8 + p * 7.6));
    return baseR + wave;
  });
}

function computeTideShape(
  cx: number,
  cy: number,
  maxRadius: number,
  p: number,
  baseR: number,
  edgeTaper: number
): { polyPts: string[]; svgPath: string } {
  const maxAmp = Math.min(145, Math.max(58, maxRadius * 0.115));
  const waveScale = Math.min(baseR * 0.38, edgeTaper * maxAmp);
  // Directional crest swell biases outward toward the canvas center while strictly anchored at the pill (cx, cy)
  const sweepBias = Math.min(baseR * 0.34, edgeTaper * maxRadius * 0.14);

  return buildPillAnchoredWave(cx, cy, 80, baseR, (theta) => {
    const crescent = sweepBias * Math.cos(theta - Math.PI * 0.72);
    const ripples =
      waveScale *
      (0.54 * Math.sin(theta * 7 - p * 7.2) +
        0.31 * Math.cos(theta * 4 + p * 5.0) +
        0.15 * Math.sin(theta * 11 - p * 9.4));
    return baseR + crescent + ripples;
  });
}

function computeVortexShape(
  cx: number,
  cy: number,
  maxRadius: number,
  p: number,
  baseR: number,
  edgeTaper: number
): { polyPts: string[]; svgPath: string } {
  const spinAngle = p * 5.8;
  const maxAmp = Math.min(150, Math.max(62, maxRadius * 0.12));
  const stretch = Math.min(0.32, (baseR / Math.max(1, maxRadius)) * 0.55 + 0.08) * edgeTaper;
  const spiralScale = Math.min(baseR * 0.38, edgeTaper * maxAmp);

  return buildPillAnchoredWave(cx, cy, 80, baseR, (theta) => {
    const ellipseFactor = 1 + stretch * Math.cos(2 * (theta - spinAngle));
    const spiral =
      spiralScale *
      (0.58 * Math.sin(theta * 2 - spinAngle * 1.45) +
        0.27 * Math.cos(theta * 4 + spinAngle * 1.15) +
        0.15 * Math.sin(theta * 6 - spinAngle * 2.0));
    return baseR * ellipseFactor + spiral;
  });
}

export function computeWaveFrame({
  cx,
  cy,
  maxRadius,
  progress,
  nextDark,
  variant,
}: WaveFrameInput): WaveFrameGeometry {
  const clampedT = Math.min(1, Math.max(0, progress));
  // Smooth S-curve sweeps the wavy edge at a steady pace from the pill (p=0) across all corners (p=1)
  const p = nextDark ? clampedT : 1 - clampedT;
  const easedP = 0.5 - Math.cos(p * Math.PI) / 2;
  const baseR = 2 + Math.pow(easedP, 1.04) * (maxRadius + 180);
  const edgeTaper = p < 0.96 ? Math.sin((p / 0.96) * Math.PI) : 0;

  let shape: { polyPts: string[]; svgPath: string };
  let gradientId: string;

  switch (variant) {
    case 'tide':
      shape = computeTideShape(cx, cy, maxRadius, p, baseR, edgeTaper);
      gradientId = 'gg-wave-grad-tide';
      break;
    case 'vortex':
      shape = computeVortexShape(cx, cy, maxRadius, p, baseR, edgeTaper);
      gradientId = 'gg-wave-grad-vortex';
      break;
    case 'symbiote':
    default:
      shape = computeSymbioteShape(cx, cy, maxRadius, p, baseR, edgeTaper);
      gradientId = 'gg-wave-grad-symbiote';
      break;
  }

  const rootSelector = nextDark
    ? '::view-transition-new(root)'
    : '::view-transition-old(root)';
  const rootZRules = nextDark
    ? '::view-transition-old(root) { z-index: 1 !important; }\n::view-transition-new(root) { z-index: 999 !important; }'
    : '::view-transition-old(root) { z-index: 999 !important; }\n::view-transition-new(root) { z-index: 1 !important; }';

  const clipCss = `${rootZRules}\n${rootSelector} { clip-path: polygon(${shape.polyPts.join(', ')}) !important; }`;
  const visible = p > 0.01 && p < 0.975;

  return {
    variant,
    gradientId,
    clipCss,
    svgPath: shape.svgPath,
    outerStrokeWidth: visible ? edgeTaper * 34 + 14 : 0,
    coreStrokeWidth: visible ? edgeTaper * 10 + 4 : 0,
    strokeOpacity: visible ? Math.min(1, edgeTaper * 1.45 + 0.25) : 0,
  };
}
