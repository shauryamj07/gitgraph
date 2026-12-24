import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';
export const alt =
  'GitGraph — Interactive codebase architecture & branch-diff studio';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

let cachedAssets: { canvas: string; drawer: string } | null = null;

function getRealAssets(): { canvas: string; drawer: string } {
  if (cachedAssets) return cachedAssets;
  const assetsDir = join(process.cwd(), 'assets');
  const canvasBuf = readFileSync(join(assetsDir, 'canvas-crop.png'));
  const drawerBuf = readFileSync(join(assetsDir, 'drawer-crop.png'));
  cachedAssets = {
    canvas: `data:image/png;base64,${canvasBuf.toString('base64')}`,
    drawer: `data:image/png;base64,${drawerBuf.toString('base64')}`,
  };
  return cachedAssets;
}

export default function OpenGraphImage() {
  const { canvas, drawer } = getRealAssets();

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'stretch',
          backgroundColor: '#07090e',
          color: '#fafafa',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Left Column: Crisp Brand Header + Real 101% Zoom Canvas */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            width: '908px',
            height: '630px',
            backgroundColor: '#07090e',
            backgroundImage:
              'radial-gradient(circle at 18% 0%, rgba(59,130,246,0.22), transparent 55%)',
          }}
        >
          {/* High-Contrast Developer Headline */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              height: '164px',
              padding: '24px 32px 16px 32px',
              gap: '10px',
              borderBottom: '1px solid #1e2433',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                gap: '14px',
              }}
            >
              <span
                style={{
                  fontSize: '42px',
                  fontWeight: 800,
                  letterSpacing: '-0.03em',
                  color: '#ffffff',
                }}
              >
                GitGraph
              </span>
              <span
                style={{
                  fontSize: '15px',
                  fontWeight: 700,
                  color: '#60a5fa',
                  backgroundColor: 'rgba(59, 130, 246, 0.16)',
                  border: '1px solid rgba(59, 130, 246, 0.4)',
                  padding: '5px 12px',
                  borderRadius: '999px',
                }}
              >
                MIT · $0 Open Source
              </span>
            </div>

            <span
              style={{
                fontSize: '23px',
                fontWeight: 600,
                letterSpacing: '-0.01em',
                color: '#e2e8f0',
              }}
            >
              Interactive architecture maps &amp; branch diffs for any repo.
            </span>

            <span
              style={{
                fontSize: '16px',
                color: '#94a3b8',
              }}
            >
              GitHub URL · Local Folder · Dagre + React Flow · Mermaid v13 ·
              Shiki Code Drawer · Voice Tour
            </span>
          </div>

          {/* Real Zoomed Canvas (native aspect 980x490 -> 908x454, ~0.93x crisp!) */}
          <div
            style={{
              display: 'flex',
              width: '908px',
              height: '466px',
              alignItems: 'flex-start',
              justifyContent: 'center',
              overflow: 'hidden',
              backgroundColor: '#07090e',
            }}
          >
            <img
              alt="GitGraph interactive architecture canvas"
              src={canvas}
              width={908}
              height={454}
            />
          </div>
        </div>

        {/* Right Column: Real 1:1 Shiki Code Drawer */}
        <div
          style={{
            display: 'flex',
            width: '292px',
            height: '630px',
            borderLeft: '1px solid #272e3f',
            backgroundColor: '#0d111a',
            overflow: 'hidden',
          }}
        >
          <img
            alt="GitGraph Shiki syntax-highlighted code drawer"
            src={drawer}
            width={292}
            height={630}
          />
        </div>
      </div>
    ),
    size
  );
}
