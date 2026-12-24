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

let cachedScreenshotDataUri: string | null = null;

function getRealScreenshotDataUri(): string {
  if (cachedScreenshotDataUri) return cachedScreenshotDataUri;
  const imgBuffer = readFileSync(
    join(process.cwd(), 'assets', 'canvas-preview.png')
  );
  cachedScreenshotDataUri = `data:image/png;base64,${imgBuffer.toString('base64')}`;
  return cachedScreenshotDataUri;
}

export default function OpenGraphImage() {
  const screenshotSrc = getRealScreenshotDataUri();

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#09090b',
          backgroundImage:
            'radial-gradient(circle at 50% 0%, rgba(59,130,246,0.22), transparent 58%)',
          color: '#fafafa',
          padding: '24px 36px 0 36px',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Clean Top Header Row (no fake window dots) */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '1128px',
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
                fontSize: '32px',
                fontWeight: 800,
                letterSpacing: '-0.03em',
                color: '#ffffff',
              }}
            >
              GitGraph
            </span>
            <span
              style={{
                fontSize: '14px',
                fontWeight: 700,
                color: '#60a5fa',
                backgroundColor: 'rgba(59, 130, 246, 0.14)',
                border: '1px solid rgba(59, 130, 246, 0.35)',
                padding: '4px 10px',
                borderRadius: '999px',
              }}
            >
              Open Source · $0
            </span>
            <span
              style={{
                fontSize: '18px',
                color: '#a1a1aa',
              }}
            >
              Repo, local folder &amp; branch-diff architecture studio
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              gap: '8px',
            }}
          >
            {['React Flow', 'Mermaid v13', 'Shiki'].map((tag) => (
              <span
                key={tag}
                style={{
                  fontSize: '13px',
                  fontWeight: 600,
                  color: '#e4e4e7',
                  backgroundColor: '#141418',
                  border: '1px solid #27272a',
                  borderRadius: '8px',
                  padding: '6px 11px',
                }}
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Full Uncropped Real Studio Screenshot */}
        <div
          style={{
            display: 'flex',
            width: '940px',
            height: '529px',
            overflow: 'hidden',
            borderTopLeftRadius: '14px',
            borderTopRightRadius: '14px',
            borderTop: '1px solid #27272a',
            borderLeft: '1px solid #27272a',
            borderRight: '1px solid #27272a',
            backgroundColor: '#0f1219',
          }}
        >
          <img
            alt="GitGraph Interactive Architecture Studio"
            src={screenshotSrc}
            width={940}
            height={529}
          />
        </div>
      </div>
    ),
    size
  );
}
