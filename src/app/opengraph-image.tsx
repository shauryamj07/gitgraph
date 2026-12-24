import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';
export const alt =
  'GitGraph — Turn any GitHub repo, local folder, or branch diff into an interactive architecture diagram';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

const STUDIO_NODES = [
  { name: 'Workspace Shell', file: 'page.tsx', color: '#3b82f6' },
  { name: 'Interactive Canvas', file: 'DiagramCanvas.tsx', color: '#3b82f6' },
  { name: 'Code Drawer', file: 'CodeDrawer.tsx', color: '#60a5fa' },
];

const PIPELINE_NODES = [
  { name: 'GitHub Tree API', file: 'api/github/route.ts', color: '#10b981' },
  { name: 'AI Router', file: 'api/generate/route.ts', color: '#06b6d4' },
  { name: 'Token Budgeter', file: 'lib/parser.ts', color: '#818cf8' },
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
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#090d16',
          backgroundImage:
            'radial-gradient(circle at 76% 35%, rgba(37,99,235,0.22), transparent 52%), radial-gradient(circle at 18% 82%, rgba(16,185,129,0.12), transparent 44%)',
          padding: '50px 52px',
          color: '#f8fafc',
          fontFamily: 'sans-serif',
          position: 'relative',
        }}
      >
        {/* Left Column: Brand + Value Prop + Action Input */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            width: '452px',
            gap: '24px',
            position: 'relative',
          }}
        >
          {/* Real GitGraph Logo from src/app/icon.svg */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              gap: '13px',
            }}
          >
            <svg width="42" height="42" viewBox="0 0 32 32">
              <rect width="32" height="32" rx="8" fill="#2563eb" />
              <circle cx="9.5" cy="9.5" r="2.75" fill="#ffffff" />
              <circle cx="22.5" cy="10.5" r="2.75" fill="#ffffff" />
              <circle cx="16" cy="22.5" r="2.75" fill="#ffffff" />
              <path
                d="M12.2 9.8 L19.8 10.3 M10.8 12.1 L14.6 20.1 M21.2 13.1 L17.4 20.1"
                stroke="#ffffff"
                strokeWidth="2.4"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
            <span
              style={{
                fontSize: '30px',
                fontWeight: 800,
                letterSpacing: '-0.03em',
                color: '#ffffff',
              }}
            >
              GitGraph
            </span>
            <span
              style={{
                fontSize: '13px',
                fontWeight: 700,
                color: '#34d399',
                backgroundColor: 'rgba(16, 185, 129, 0.14)',
                border: '1px solid rgba(16, 185, 129, 0.38)',
                padding: '4px 10px',
                borderRadius: '999px',
              }}
            >
              MIT · $0
            </span>
          </div>

          {/* Main Display Title */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              fontSize: '58px',
              fontWeight: 800,
              lineHeight: 1.04,
              letterSpacing: '-0.04em',
            }}
          >
            <span style={{ color: '#f8fafc' }}>Codebase to</span>
            <span style={{ color: '#60a5fa' }}>architecture.</span>
          </div>

          {/* Readable 2-line description */}
          <span
            style={{
              fontSize: '20px',
              lineHeight: 1.48,
              color: '#94a3b8',
            }}
          >
            Turn any GitHub repo, local folder, or branch diff into an
            interactive map with Shiki source inspection.
          </span>

          {/* Replica of HeroStage Input Pill (no fake window buttons) */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#0e1422',
              border: '1px solid #26334d',
              borderRadius: '14px',
              padding: '7px 7px 7px 18px',
              width: '430px',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <circle
                  cx="6"
                  cy="6"
                  r="3"
                  stroke="#60a5fa"
                  strokeWidth="2.2"
                />
                <circle
                  cx="18"
                  cy="6"
                  r="3"
                  stroke="#60a5fa"
                  strokeWidth="2.2"
                />
                <circle
                  cx="6"
                  cy="18"
                  r="3"
                  stroke="#60a5fa"
                  strokeWidth="2.2"
                />
                <path
                  d="M6 9v6M18 9a6 6 0 0 1-6 6H9"
                  stroke="#60a5fa"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
              <span
                style={{
                  fontSize: '18px',
                  fontWeight: 600,
                  color: '#e2e8f0',
                }}
              >
                github.com/owner/repo
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: '#2563eb',
                color: '#ffffff',
                fontSize: '16px',
                fontWeight: 700,
                padding: '10px 18px',
                borderRadius: '9px',
              }}
            >
              <span>Diagram</span>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                <path
                  d="M5 12h14M13 6l6 6-6 6"
                  stroke="#ffffff"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>

          {/* Crisp Tech Badges */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              gap: '9px',
            }}
          >
            {['React Flow + Dagre', 'Mermaid v13', 'Shiki', 'Voice Tour'].map(
              (chip) => (
                <span
                  key={chip}
                  style={{
                    fontSize: '13px',
                    fontWeight: 600,
                    color: '#cbd5e1',
                    backgroundColor: '#111827',
                    border: '1px solid #243047',
                    borderRadius: '8px',
                    padding: '6px 11px',
                  }}
                >
                  {chip}
                </span>
              )
            )}
          </div>
        </div>

        {/* Right Column: Clean HeroStage Architecture Blueprint (zero macOS buttons) */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            width: '604px',
            height: '502px',
            backgroundColor: '#0c111d',
            border: '1px solid #222d44',
            borderRadius: '18px',
            padding: '22px 24px',
            position: 'relative',
          }}
        >
          {/* Blueprint Panel Header (matches HeroStage: status dot + repo name + tab pill) */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingBottom: '14px',
              borderBottom: '1px solid #1b2538',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                gap: '9px',
              }}
            >
              <div
                style={{
                  width: '9px',
                  height: '9px',
                  borderRadius: '999px',
                  backgroundColor: '#10b981',
                }}
              />
              <span
                style={{
                  fontSize: '14px',
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  color: '#cbd5e1',
                }}
              >
                GITGRAPH / WORKSPACE
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                gap: '8px',
              }}
            >
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#93c5fd',
                  backgroundColor: 'rgba(59,130,246,0.14)',
                  border: '1px solid rgba(59,130,246,0.35)',
                  borderRadius: '6px',
                  padding: '4px 10px',
                }}
              >
                Interactive Canvas
              </span>
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#94a3b8',
                  backgroundColor: '#131b2c',
                  border: '1px solid #243047',
                  borderRadius: '6px',
                  padding: '4px 10px',
                }}
              >
                Branch Diff
              </span>
            </div>
          </div>

          {/* Tier 01: Studio Interface */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              backgroundColor: 'rgba(30, 58, 138, 0.17)',
              border: '1px solid rgba(59, 130, 246, 0.34)',
              borderRadius: '14px',
              padding: '12px 14px 14px 14px',
              gap: '10px',
              marginTop: '14px',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  letterSpacing: '0.09em',
                  color: '#93c5fd',
                }}
              >
                TIER 01 · STUDIO INTERFACE
              </span>
              <span style={{ fontSize: '11px', color: '#64748b' }}>
                3 modules
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                justifyContent: 'space-between',
                gap: '10px',
              }}
            >
              {STUDIO_NODES.map((n) => (
                <div
                  key={n.name}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    width: '170px',
                    height: '66px',
                    backgroundColor: '#11192a',
                    border: '1px solid rgba(96, 165, 250, 0.38)',
                    borderLeft: `3px solid ${n.color}`,
                    borderRadius: '10px',
                    padding: '0 12px',
                    gap: '4px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: '7px',
                    }}
                  >
                    <div
                      style={{
                        width: '7px',
                        height: '7px',
                        borderRadius: '999px',
                        backgroundColor: n.color,
                      }}
                    />
                    <span
                      style={{
                        fontSize: '13.5px',
                        fontWeight: 700,
                        color: '#f8fafc',
                      }}
                    >
                      {n.name}
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: '11.5px',
                      color: '#94a3b8',
                    }}
                  >
                    {n.file}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Crisp Connectors Tier 1 -> Tier 2 (pure flex + SVG arrowheads) */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              width: '554px',
              height: '46px',
              justifyContent: 'space-around',
              alignItems: 'center',
            }}
          >
            {[
              { label: 'fetch tree', color: '#3b82f6', text: '#93c5fd', border: '#26334d' },
              { label: 'generate DAG', color: '#06b6d4', text: '#67e8f9', border: '#1e3a4c' },
              { label: 'read source', color: '#818cf8', text: '#a5b4fc', border: '#2c2d5c' },
            ].map((edge) => (
              <div
                key={edge.label}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  height: '46px',
                  width: '170px',
                }}
              >
                <div
                  style={{
                    width: '2px',
                    height: '9px',
                    backgroundColor: edge.color,
                    opacity: 0.75,
                  }}
                />
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 600,
                    color: edge.text,
                    backgroundColor: '#0f172a',
                    border: `1px solid ${edge.border}`,
                    borderRadius: '6px',
                    padding: '2px 9px',
                  }}
                >
                  {edge.label}
                </span>
                <svg width="10" height="14" viewBox="0 0 10 14">
                  <line
                    x1="5"
                    y1="0"
                    x2="5"
                    y2="8"
                    stroke={edge.color}
                    strokeWidth="2"
                  />
                  <polygon points="1,7 9,7 5,14" fill={edge.color} />
                </svg>
              </div>
            ))}
          </div>

          {/* Tier 02: Ingestion & AI Engine */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              backgroundColor: 'rgba(6, 78, 59, 0.22)',
              border: '1px solid rgba(16, 185, 129, 0.34)',
              borderRadius: '14px',
              padding: '12px 14px 14px 14px',
              gap: '10px',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  letterSpacing: '0.09em',
                  color: '#6ee7b7',
                }}
              >
                TIER 02 · INGESTION &amp; AI PIPELINE
              </span>
              <span style={{ fontSize: '11px', color: '#64748b' }}>
                0-key AST fallback
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                justifyContent: 'space-between',
                gap: '10px',
              }}
            >
              {PIPELINE_NODES.map((n) => (
                <div
                  key={n.name}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    width: '170px',
                    height: '66px',
                    backgroundColor: '#0e1e1c',
                    border: `1px solid ${n.color}66`,
                    borderLeft: `3px solid ${n.color}`,
                    borderRadius: '10px',
                    padding: '0 12px',
                    gap: '4px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: '7px',
                    }}
                  >
                    <div
                      style={{
                        width: '7px',
                        height: '7px',
                        borderRadius: '999px',
                        backgroundColor: n.color,
                      }}
                    />
                    <span
                      style={{
                        fontSize: '13.5px',
                        fontWeight: 700,
                        color: '#f8fafc',
                      }}
                    >
                      {n.name}
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: '11.5px',
                      color: '#94a3b8',
                    }}
                  >
                    {n.file}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Crisp SVG Connectors Tier 2 -> Storage */}
          <div
            style={{
              display: 'flex',
              width: '554px',
              height: '28px',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="554" height="28" viewBox="0 0 554 28">
              <path
                d="M277 0 L277 28"
                stroke="#f59e0b"
                strokeWidth="2"
                strokeOpacity="0.7"
              />
              <polygon points="272,20 282,20 277,28" fill="#f59e0b" />
            </svg>
          </div>

          {/* Tier 03: Bottom Storage Node + Live Status Strip */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ fontSize: '12px', color: '#64748b' }}>
              gitgraph-studio.vercel.app
            </span>

            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                gap: '10px',
                backgroundColor: '#21190d',
                border: '1px solid rgba(245, 158, 11, 0.45)',
                borderLeft: '3px solid #f59e0b',
                borderRadius: '10px',
                padding: '9px 16px',
              }}
            >
              <div
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '999px',
                  backgroundColor: '#f59e0b',
                }}
              />
              <span
                style={{
                  fontSize: '13.5px',
                  fontWeight: 700,
                  color: '#fef3c7',
                }}
              >
                IndexedDB History
              </span>
              <span style={{ fontSize: '11.5px', color: '#d97706' }}>
                lib/cache.ts
              </span>
            </div>

            <span style={{ fontSize: '12px', color: '#6ee7b7' }}>
              Zero DB Fees
            </span>
          </div>
        </div>
      </div>
    ),
    size
  );
}
