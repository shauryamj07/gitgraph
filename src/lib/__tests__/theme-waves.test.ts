import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeWaveFrame,
  THEME_WAVE_VARIANTS,
} from '../theme-waves.ts';

function extractPolygonDistances(clipCss: string, cx: number, cy: number): number[] {
  const match = clipCss.match(/polygon\(([^)]+)\)/);
  assert.ok(match, 'Expected polygon() inside clipCss');
  return match[1].split(',').map((pair) => {
    const [xStr, yStr] = pair.trim().split(/\s+/);
    const x = Number.parseFloat(xStr);
    const y = Number.parseFloat(yStr);
    return Math.hypot(x - cx, y - cy);
  });
}

describe('computeWaveFrame', () => {
  const baseInput = {
    cx: 1200,
    cy: 40,
    viewportWidth: 1280,
    viewportHeight: 800,
    maxRadius: 1420,
  };

  it('produces valid non-degenerate CSS polygons and distinct SVG paths for all 3 variants', () => {
    const paths = new Set<string>();
    const gradients = new Set<string>();

    for (const variant of THEME_WAVE_VARIANTS) {
      const mid = computeWaveFrame({
        ...baseInput,
        progress: 0.45,
        nextDark: true,
        variant,
      });

      assert.match(mid.clipCss, /::view-transition-new\(root\) \{ clip-path: polygon\(/);
      assert.doesNotMatch(mid.clipCss, /NaN|Infinity/);
      assert.doesNotMatch(mid.svgPath, /NaN|Infinity/);
      assert.ok(mid.svgPath.startsWith('M '));
      assert.ok(mid.strokeOpacity > 0.5);
      paths.add(mid.svgPath);
      gradients.add(mid.gradientId);
    }

    assert.equal(paths.size, 3);
    assert.equal(gradients.size, 3);
  });

  it('emerges strictly from the pill center at p=0 and merges back into the pill at p=1 (reverse)', () => {
    for (const variant of THEME_WAVE_VARIANTS) {
      const forwardOrigin = computeWaveFrame({
        ...baseInput,
        progress: 0,
        nextDark: true,
        variant,
      });
      const reverseMerge = computeWaveFrame({
        ...baseInput,
        progress: 1,
        nextDark: false,
        variant,
      });

      for (const dist of extractPolygonDistances(forwardOrigin.clipCss, baseInput.cx, baseInput.cy)) {
        assert.ok(dist <= 5, `${variant} forward origin must sit inside pill center, got ${dist}px`);
      }
      for (const dist of extractPolygonDistances(reverseMerge.clipCss, baseInput.cx, baseInput.cy)) {
        assert.ok(dist <= 5, `${variant} reverse merge must collapse into pill center, got ${dist}px`);
      }
      assert.match(reverseMerge.clipCss, /::view-transition-old\(root\) \{ clip-path: polygon\(/);
      assert.equal(forwardOrigin.strokeOpacity, 0);
      assert.equal(reverseMerge.strokeOpacity, 0);
    }
  });
});
