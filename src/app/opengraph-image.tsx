import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';
export const alt =
  'GitGraph — Turn any GitHub repo, local folder, or branch diff into an interactive architecture diagram';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

const PREVIEW_NODES = [
  {
    tag: 'FRONTEND',
    accent: '#3b82f6',
    bg: '#152036',
    border: 'rgba(96, 165, 250, 0.45)',
    title: 'Interactive Workspace',
    file: 'src/app/page.tsx',
  },
  {
    tag: 'API / SERVICE',
    accent: '#10b981',
    bg: '#122622',
    border: 'rgba(52, 211, 153, 0.45)',
    title: 'Repo & Diff Ingestion',
    file: 'src/app/api/github/route.ts',
    diff: '+ Added',
  },
  {
    tag: 'AI / ENGINE',
    accent: '#06b6d4',
    bg: '#11242f',
    border: 'rgba(34, 211, 238, 0.45)',
    title: 'Multi-Provider + AST',
    file: 'src/lib/providers.ts',
  },
  {
    tag: 'CORE / PARSER',
    accent: '#6366f1',
    bg: '#181c33',
    border: 'rgba(129, 140, 248, 0.45)',
    title: '28k Token Budgeter',
    file: 'src/lib/parser.ts',
  },
];

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'stretch',
          justifyContent: 'space-between',
          backgroundColor: '#09090b',
          backgroundImage:
            'radial-gradient(circle at 82% 18%, rgba(6,182,212,0.18), transparent 48%), radial-gradient(circle at 18% 85%, rgba(16,185,129,0.12), transparent 45%)',
          color: '#fafafa',
          padding: '54px 60px',
          fontFamily: 'sans-serif',
          border: '1px solid #27272a',
        }}
      >
        {/* Left Column */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            width: '490px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  backgroundColor: '#121215',
                  border: '1px solid #27272a',
                  color: '#22d3ee',
                  fontSize: '20px',
                  fontWeight: 700,
                }}
              >
                {'</>'}
              </div>
              <span
                style={{
                  fontSize: '28px',
                  fontWeight: 700,
                  letterSpacing: '-0.02em',
                  color: '#ffffff',
                }}
              >
                GitGraph
              </span>
              <span
                style={{
                  fontSize: '14px',
                  fontWeight: 600,
                  color: '#34d399',
                  backgroundColor: 'rgba(16, 185, 129, 0.14)',
                  border: '1px solid rgba(16, 185, 129, 0.35)',
                  padding: '4px 10px',
                  borderRadius: '999px',
                }}
              >
                OPEN SOURCE · $0
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                fontSize: '52px',
                fontWeight: 800,
                lineHeight: 1.08,
                letterSpacing: '-0.03em',
                color: '#ffffff',
              }}
            >
              <span>Codebases as living</span>
              <span style={{ color: '#22d3ee' }}>architecture maps.</span>
            </div>

            <div
              style={{
                display: 'flex',
                fontSize: '21px',
                lineHeight: 1.45,
                color: '#a1a1aa',
              }}
            >
              Turn any GitHub repo, local folder, or branch diff into an
              interactive graph with Shiki code inspection &amp; Mermaid v13.
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'row', gap: '10px' }}>
            {['React Flow + Dagre', 'Mermaid v13', 'Shiki Drawer'].map(
              (chip) => (
                <div
                  key={chip}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    fontSize: '14px',
                    color: '#e4e4e7',
                    backgroundColor: '#141418',
                    border: '1px solid #27272a',
                    borderRadius: '8px',
                    padding: '8px 14px',
                  }}
                >
                  {chip}
                </div>
              )
            )}
          </div>
        </div>

        {/* Right Column: Stylized Studio Preview */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            width: '545px',
            backgroundColor: '#111115',
            border: '1px solid #27272a',
            borderRadius: '18px',
            padding: '24px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingBottom: '16px',
              borderBottom: '1px solid #27272a',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div
                style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '999px',
                  backgroundColor: '#ef4444',
                }}
              />
              <div
                style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '999px',
                  backgroundColor: '#f59e0b',
                }}
              />
              <div
                style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '999px',
                  backgroundColor: '#10b981',
                }}
              />
              <span
                style={{
                  marginLeft: '10px',
                  fontSize: '14px',
                  color: '#a1a1aa',
                }}
              >
                gitgraph-studio.vercel.app
              </span>
            </div>
            <span
              style={{
                fontSize: '13px',
                color: '#22d3ee',
                backgroundColor: 'rgba(6, 182, 212, 0.12)',
                border: '1px solid rgba(6, 182, 212, 0.35)',
                padding: '4px 10px',
                borderRadius: '6px',
              }}
            >
              Canvas + Mermaid
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: '16px',
              marginTop: '18px',
            }}
          >
            {PREVIEW_NODES.map((node) => (
              <div
                key={node.file}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  width: '238px',
                  height: '155px',
                  backgroundColor: node.bg,
                  border: `1px solid ${node.border}`,
                  borderLeftWidth: '4px',
                  borderLeftColor: node.accent,
                  borderRadius: '12px',
                  padding: '16px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span
                    style={{
                      fontSize: '12px',
                      fontWeight: 700,
                      letterSpacing: '0.06em',
                      color: node.accent,
                    }}
                  >
                    {node.tag}
                  </span>
                  {node.diff ? (
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        color: '#34d399',
                        backgroundColor: 'rgba(16, 185, 129, 0.16)',
                        padding: '2px 7px',
                        borderRadius: '5px',
                      }}
                    >
                      {node.diff}
                    </span>
                  ) : null}
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                  }}
                >
                  <span
                    style={{
                      fontSize: '18px',
                      fontWeight: 700,
                      color: '#ffffff',
                    }}
                  >
                    {node.title}
                  </span>
                  <span
                    style={{
                      fontSize: '13px',
                      color: '#a1a1aa',
                    }}
                  >
                    {node.file}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: '18px',
              paddingTop: '14px',
              borderTop: '1px solid #27272a',
              fontSize: '13px',
              color: '#a1a1aa',
            }}
          >
            <span>GitHub · Local Folder · Branch Diff</span>
            <span style={{ color: '#e4e4e7' }}>Click any node -&gt; Shiki Code</span>
          </div>
        </div>
      </div>
    ),
    size
  );
}
