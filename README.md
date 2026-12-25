<div align="center">

# GitGraph

**Turn any public GitHub repository, local folder, or branch diff into an interactive architecture diagram with click-to-inspect source code—at \$0 infrastructure cost.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Next.js 15](https://img.shields.io/badge/Next.js-15.5-black?logo=next.js)](https://nextjs.org/)
[![React Flow](https://img.shields.io/badge/React%20Flow-v13-ff0072)](https://reactflow.dev/)
[![Mermaid](https://img.shields.io/badge/Mermaid-v13-ff3670?logo=mermaid)](https://mermaid.js.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript)](https://www.typescriptlang.org/)
[![Live Demo](https://img.shields.io/badge/Live-gitgraph--studio.vercel.app-10b981)](https://gitgraph-studio.vercel.app)

</div>

![App Demo](./assets/demo.gif)
<!--
  RECORDING GUIDE FOR ./assets/demo.gif
  - Viewport / Dimensions: 1280x720 (16:9) or 1440x900 @ 30fps, converted to ~15-20s looping GIF or MP4 (< 8 MB)
  - User Flow to Capture:
    1. Start on https://gitgraph-studio.vercel.app in Dark mode showing the Home hero showcase.
    2. Paste a GitHub repo (e.g. "vercel/ai") or click an example card -> show multi-stage progress -> Dagre-laid-out React Flow canvas appears.
    3. Click a node to open the right-hand Shiki Code Drawer, click an upstream/downstream neighbor chip, and close.
    4. Toggle Category Filter pills (Frontend / Backend / AI), then switch briefly to the "Mermaid SVG" split tab.
    5. Toggle Light/Dark mode from the pill button to showcase the wave transition, or switch to "Branch Diff" mode.
-->

### Quick Links

- **[Live Demo](https://gitgraph-studio.vercel.app)** — Try immediately with zero setup or API keys (`gitgraph/workspace` pre-loaded)
- **[Architecture Plan](./docs/plan.md)** & **[UI Spec](./docs/design.md)** — System contracts, token budgeter rules, and dark/light design tokens
- **[Report an Issue / Feature Request](https://github.com/shauryamj07/gitgraph/issues)** — Open a bug report or share feedback

### Try a Live Repo in One Click

Shortcut: visit **`https://gitgraph-studio.vercel.app/<owner>/<repo>`** directly for any public GitHub repository!

| Repository | Explore Immediately |
| :--- | :--- |
| **`vercel/ai`** | [gitgraph-studio.vercel.app/vercel/ai →](https://gitgraph-studio.vercel.app/vercel/ai) |
| **`fastapi/fastapi`** | [gitgraph-studio.vercel.app/fastapi/fastapi →](https://gitgraph-studio.vercel.app/fastapi/fastapi) |
| **`facebook/react`** | [gitgraph-studio.vercel.app/facebook/react →](https://gitgraph-studio.vercel.app/facebook/react) |
| **`shadcn-ui/ui`** | [gitgraph-studio.vercel.app/shadcn-ui/ui →](https://gitgraph-studio.vercel.app/shadcn-ui/ui) |

### Agent-Friendly Markdown & JSON Endpoints ($0, Zero Keys)

Pull any public repository's Mermaid diagram, module table, and walkthrough straight into Cursor, Claude, ChatGPT, or `curl`:

- **Raw Markdown Blueprint:** `https://gitgraph-studio.vercel.app/md/<owner>/<repo>`
- **API (Markdown or JSON):** `https://gitgraph-studio.vercel.app/api/architecture?repo=<owner>/<repo>&format=json`

---

## Why This Exists

- **Problem: Static README diagrams go stale in weeks.** **Solution:** GitGraph fetches the live repository tree (`owner/repo` or `.../tree/branch`) or compares `base...head` refs directly via GitHub's REST & Compare APIs and keeps diagrams synced with real code.
- **Problem: Cloud AI diagram tools lock you into paid APIs and expose private folders.** **Solution:** GitGraph routes through **$0 local or free-tier providers** (OmniRoute, Ollama, Gemini Flash, Groq) with an automatic offline AST/import-graph fallback (`static-analyzer.ts`), while **Local Folder / Multi-File mode** parses everything client-side in your browser.
- **Problem: Plain Mermaid SVGs can't show the actual code behind a box.** **Solution:** Every node links directly to a **Shiki syntax-highlighted Code Drawer** with clickable upstream/downstream neighbors, unified git patch inspection, and a browser-native voice tour.

---

## Key Features

- **3 Zero-Cost Ingestion Modes:** Visualize any public GitHub repo (`/api/github` using at most 2 REST calls + unmetered `raw.githubusercontent.com`), drop a private local folder (`webkitdirectory` + drag-and-drop processed 100% client-side), or inspect `base...head` Git branch/commit diffs (`/api/diff`) with `+ Added`, `~ Modified`, and `- Removed` badges.
- **28,000-Character Noise Filter & Token Budgeter:** `src/lib/parser.ts` automatically strips `.git`, `node_modules`, build folders, lockfiles, binary assets, and secret paths (`.env*`, `.aws/`, `.ssh/`, `credentials.json`, `.pem`/`.key`), then ranks README, manifests, routes, and core entry points to fit free-tier LLM context windows.
- **Multi-Provider $0 AI Routing + Offline AST Fallback:** `src/lib/providers.ts` routes across local **OmniRoute** (`127.0.0.1:20128/v1`), local **Ollama**, **Google AI Studio Gemini** (`gemini-2.5-flash`), and **Groq** (`llama-3.3-70b-versatile`) with SSRF protection, auto-fallback (skipping loopback hosts on Vercel), and a zero-key AST/import topology analyzer (`src/lib/static-analyzer.ts`).
- **Dual Interactive Workspace:** Explore a `@xyflow/react` + `@dagrejs/dagre` tiered DAG canvas (horizontal/vertical orientation toggle, category filter pills, `/` node search, hover-trace edge highlighting, and pill-anchored Light/Dark wave transitions) or edit live **Mermaid v13** code with 1-shot `/api/repair` syntax fixing.
- **Shiki Code Drawer, Voice Tour & IndexedDB Cache:** Click any node to view syntax-highlighted source code or git patches, jump across upstream/downstream neighbors, play a browser `window.speechSynthesis` guided walkthrough with auto-pan/zoom, reload recent repos from IndexedDB (`idb-keyval`), and export PNG, SVG, `.mmd`, deep share links (`/?repo=owner/repo`), or README badges.

---

## 60-Second Quickstart

Verified against [`package.json`](./package.json) and [`.env.example`](./.env.example):

```bash
# 1. Clone the repository
git clone https://github.com/shauryamj07/gitgraph.git
cd gitgraph

# 2. Install dependencies
npm install

# 3. Configure environment variables (optional — works offline/zero-key out of the box)
cp .env.example .env.local

# 4. Start the Next.js 15 Turbopack dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. Available `package.json` scripts:

| Script | Command | Purpose |
| :--- | :--- | :--- |
| `npm run dev` | `next dev --turbopack` | Start local development server on port 3000 |
| `npm run dev:https` | `next dev --experimental-https` | Start local HTTPS dev server |
| `npm run build` | `next build` | Build production bundle |
| `npm run start` | `next start` | Serve production build |
| `npm run lint` | `eslint` | Run ESLint checks |

### Zero-Cost Provider & Deployment Options

- **Local macOS ($0):** Run **OmniRoute** on `http://127.0.0.1:20128/v1` or **Ollama** (`ollama pull qwen2.5-coder:7b`) and select it in `.env.local` or the in-app **API Settings** dialog. Keys entered in the UI stay in `sessionStorage` by default unless you opt in to persistence.
- **Vercel Free Hobby Tier (\$0 DB):** Import the repo on [vercel.com/new](https://vercel.com/new) and optionally add `AI_PROVIDER` (`gemini` or `groq`), `GEMINI_API_KEY`, `GROQ_API_KEY`, and `GITHUB_TOKEN`. No database is required—diagram history lives in browser IndexedDB (`idb-keyval`).

---

## Tech Stack & Architecture

- **Framework & UI:** Next.js 15 (`App Router`, React 19), TypeScript 5, Tailwind CSS v4, shadcn/ui + Base UI (`@base-ui/react`), `lucide-react`, `sonner`
- **Graph & Code Rendering:** `@xyflow/react` v13, `@dagrejs/dagre`, `mermaid` v13, `shiki` v4, `html-to-image`, `idb-keyval`
- **Security & Hardening:** Security headers in `next.config.ts`, SSRF/private-IP blocking & secret redaction in `src/lib/providers.ts`, per-IP rate limiting in `src/lib/rate-limit.ts`, and sensitive-file stripping in `src/lib/parser.ts`

```mermaid
flowchart LR
  User["Browser UI (page.tsx / HeroStage)"] -->|"owner/repo"| GitHubAPI["/api/github"]
  User -->|"base...head"| DiffAPI["/api/diff"]
  User -->|"Drop / webkitdirectory (client-only)"| Parser["parser.ts (28k-char filter & ranker)"]
  GitHubAPI --> Parser
  DiffAPI --> Parser
  Parser -->|"Packed Context"| GenerateAPI["/api/generate"]
  GenerateAPI -->|"1. OmniRoute / Ollama / Gemini / Groq"| Providers["providers.ts (Auto-Fallback)"]
  GenerateAPI -->|"2. Zero-Key Fallback"| StaticAST["static-analyzer.ts (Import & Symbol DAG)"]
  Providers --> Workspace["DiagramCanvas (React Flow + Dagre) & MermaidSplitView"]
  StaticAST --> Workspace
  Workspace -->|"Node Click"| Drawer["CodeDrawer (Shiki + Neighbors + Diffs)"]
  Workspace -->|"Play Tour"| Tour["VoiceTour (speechSynthesis)"]
  Workspace -->|"Save"| Cache["IndexedDB (idb-keyval)"]
```

---

## Contributing & License

Contributions, bug reports, and feature ideas are welcome!

1. Fork the repository and create a branch (`git checkout -b feat/your-improvement`).
2. Run `npm run lint` and `npm run build` before opening a pull request.
3. If GitGraph saves you time understanding a codebase or reviewing a PR branch, consider giving the repo a **Star**!

Licensed under the **[MIT License](./LICENSE)** — Copyright © 2026 Shaurya Pal (GitGraph).
