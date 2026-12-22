# GitDiagram Pro Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build **GitDiagram Pro**, a 100% free (₹0 / $0) open-source codebase architecture visualizer and branch-diff mapper in Next.js 15 that runs locally on macOS (OmniRoute / Ollama / free cloud keys) and deploys to Vercel Free Hobby Tier with zero database fees.

**Architecture:** Client-first static/API hybrid Next.js 15 App Router app. GitHub trees and branch diffs are fetched via `/api/github` and `/api/diff` using at most 2 GitHub REST calls plus unmetered `raw.githubusercontent.com` fetches (while local folders are parsed 100% in-browser via `webkitdirectory`). Ranked file context (`<= 28,000` chars) is sent to `/api/generate` with multi-provider routing (`omniroute` -> `gemini` / `groq` / `ollama` fallback), strict JSON output, browser-side `mermaid.parse()` validation + `/api/repair` 1-shot fix, `@xyflow/react` + `@dagrejs/dagre` auto-layout, `shiki/bundle/web` code inspection, `window.speechSynthesis` tour, and IndexedDB (`idb-keyval`) caching.

**Tech Stack:** Next.js 15 (App Router, TypeScript, Tailwind CSS), `shadcn/ui` (Zinc dark), `@xyflow/react` (v12), `@dagrejs/dagre`, `mermaid` (v11+), `shiki` (`shiki/bundle/web`), `idb-keyval`, `html-to-image`, `lucide-react`.

**Spec:** `docs/design.md`

---

## Global Constraints

- **₹0 / $0 Mandate:** Zero paid databases, zero paid APIs, zero telemetry/hosting add-ons. All persistence uses browser `localStorage` (provider settings) and IndexedDB via `idb-keyval` (diagram history).
- **Exact Project Location:** `/Users/shauryapal/.gemini/antigravity/scratch/gitdiagram-pro` (`src/` directory, `@/*` import alias).
- **Browser-Only Mermaid Parsing:** Never invoke `mermaid.parse()` or `mermaid.render()` inside Node.js API routes (Mermaid v11+ requires browser DOM APIs). Server routes sanitize syntax structurally; the client runs `await mermaid.parse(code)` and calls `/api/repair` if needed.
- **Dagre Coordinate Conversion:** `@dagrejs/dagre` computes node **center** `(x, y)`; `@xyflow/react` expects **top-left** `position = { x: node.x - width / 2, y: node.y - height / 2 }`.
- **Quota-Safe GitHub Ingestion:** Never fetch individual ranked files through GitHub's rate-limited REST `/contents/` endpoint; use `raw.githubusercontent.com` (unmetered) after fetching repo metadata + recursive tree.
- **Localhost Cloud Safety:** When deployed on a non-local origin (`vercel.app`), `/api/generate` must skip `127.0.0.1` / `localhost` endpoints cleanly instead of hanging, and fall back to configured `GEMINI_API_KEY` or `GROQ_API_KEY` (or allow optional direct browser-to-localhost calls).
- **Secret Safety:** Never log, echo, or commit `.env.local` tokens or user-supplied API keys.

## Review Focus

1. **GitHub URL Variations & Branch Names with Slashes:** Inputs like `owner/repo`, `https://github.com/owner/repo`, `https://github.com/owner/repo/tree/feature/auth-v2`, or trailing `.git` / `/` must parse cleanly without splitting `feature/auth-v2` into `feature`.
2. **Removed / Renamed Files in Branch Diff Mode:** `removed` files no longer exist on `head`, so `fileMap` has no `head` source; `CodeDrawer` must fall back cleanly to the unified git `patch` (or `base` snippet) instead of crashing or showing blank code.
3. **Malformed LLM JSON & Mermaid Label Quoting:** Free models sometimes wrap JSON in ````json` fences or emit unescaped quotes/parentheses inside Mermaid labels (`N1["Auth (OAuth "v2")"]`). Sanitizer must extract JSON reliably and rewrite labels to safe `N1["..."]` before client `mermaid.parse()`.
4. **Dagre Zero-Edge / Disconnected Graphs & Large Repos:** Repos with isolated config nodes or >40 files must stay within the 28,000-character budget and lay out cleanly without NaN coordinates or overlapping cards.
5. **Vercel Hobby 10s Timeout & Unreachable OmniRoute:** If `OMNIROUTE_BASE_URL` is down locally (`ECONNREFUSED`) or unreachable from Vercel, fail fast with a short `2.5s` connect timeout on local URLs and immediately auto-fallback to `gemini` or `groq` if keys exist.

---

## System Architecture & API Contracts

### Shared Domain Types (`src/lib/types.ts`)
```ts
export type NodeCategory = 'frontend' | 'backend' | 'database' | 'ai' | 'config' | 'external';
export type DiffStatus = 'added' | 'modified' | 'removed' | 'unchanged';
export type ArchitecturePreset = 'system' | 'data-flow' | 'dependencies' | 'branch-diff';
export type AIProviderId = 'omniroute' | 'gemini' | 'groq' | 'ollama';

export interface DiagramNodeData {
  id: string;              // Strictly alphanumeric, e.g., "N1"
  label: string;
  category: NodeCategory;
  diffStatus?: DiffStatus;
  filePath: string;
  summary: string;
  keyFunctions: string[];
}

export interface DiagramEdgeData {
  source: string;
  target: string;
  label: string;
  dataType: string;
}

export interface TourStep {
  nodeId: string;
  title: string;
  narration: string;
}

export interface GeneratedDiagram {
  repoSummary: string;
  mermaidCode: string;
  nodes: DiagramNodeData[];
  edges: DiagramEdgeData[];
  tourSteps: TourStep[];
  providerUsed?: AIProviderId;
  modelUsed?: string;
}

export interface IngestedRepo {
  repoName: string;        // "owner/repo" or local folder name
  branch?: string;
  mode: 'repo' | 'local' | 'diff';
  baseRef?: string;
  headRef?: string;
  packedContext: string;   // <= 28,000 chars
  fileMap: Record<string, string>;
  patchMap?: Record<string, string>;
  diffStatuses?: Record<string, DiffStatus>;
  stats: { totalFiles: number; packedFiles: number; totalChars: number };
}
```

### API Route Contracts
1. **`POST /api/github`**
   - Body: `{ url: string, githubToken?: string }`
   - Flow: Parse `owner/repo` + optional branch (`parseGitHubUrl`) -> `GET /repos/{owner}/{repo}` (default branch if omitted) -> `GET /repos/{owner}/{repo}/git/trees/{branch}?recursive=1` -> filter & rank files (`rankAndFilterPaths`) -> fetch top ranked raw files concurrently from `https://raw.githubusercontent.com/{owner}/{repo}/{branch}/{path}` (passing `Authorization` only if private/token provided, or GitHub API fallback if needed) -> pack into `28,000`-char budget (`packRepositoryContext`).
   - Returns: `IngestedRepo` (200) or structured JSON `{ error, code }` (400/404/429/500).

2. **`POST /api/diff`**
   - Body: `{ url: string, base: string, head: string, githubToken?: string }`
   - Flow: Parse `owner/repo` -> `GET /repos/{owner}/{repo}/compare/{base}...{head}` -> extract `files[]` (`filename`, `status`, `patch`, `additions`, `deletions`) -> map GitHub status (`added` -> `added`, `removed` -> `removed`, `modified`/`renamed`/`changed` -> `modified`) -> fetch `head` file contents via `raw.githubusercontent.com` for non-removed top-ranked files + store unified `patch` in `patchMap` -> pack diff summary + patches + context into `28,000`-char budget.
   - Returns: `IngestedRepo` (`mode: 'diff'`).

3. **`POST /api/generate`**
   - Body: `{ repoName, mode, packedContext, preset: ArchitecturePreset, customFocus?: string, providerOverride?: ProviderConfig }`
   - Provider Auto-Fallback Order:
     1. Requested/configured `AI_PROVIDER` (`omniroute` by default).
     2. If `omniroute` or `ollama` is selected: check if `baseUrl` is loopback (`127.0.0.1`/`localhost`) while `VERCEL` env var is set (`process.env.VERCEL === '1'`). If running on Vercel, skip loopback immediately; locally, use a `2500ms` connection timeout (`AbortSignal.timeout`) so offline OmniRoute falls back without stalling.
     3. Fallback chain: `gemini` (if `GEMINI_API_KEY` or override key present) -> `groq` (if `GROQ_API_KEY` or override key present) -> `ollama` (if local & configured).
   - Model Endpoints (all OpenAI-compatible `POST /chat/completions` with `response_format: { type: 'json_object' }`):
     - `omniroute`: `${OMNIROUTE_BASE_URL}/chat/completions` (default `http://127.0.0.1:20128/v1`, model `auto`)
     - `gemini`: `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions` (`gemini-2.5-flash`)
     - `groq`: `https://api.groq.com/openai/v1/chat/completions` (`llama-3.3-70b-versatile`)
     - `ollama`: `${OLLAMA_BASE_URL}/chat/completions` (default `http://localhost:11434/v1`, model `qwen2.5-coder:7b`)
   - Post-processing: Extract JSON -> validate Zod/structural fields -> sanitize `mermaidCode` (`sanitizeMermaidCode`: strip code fences, enforce `flowchart TD`, normalize alphanumeric `N1`..`Nk` IDs, sanitize double quotes/parens inside `["..."]` labels).
   - Returns: `GeneratedDiagram`.

4. **`POST /api/repair`**
   - Body: `{ mermaidCode: string, errorMessage: string, providerOverride?: ProviderConfig }`
   - Flow: 1-shot LLM repair call sending the broken Mermaid code + exact `mermaid.parse()` error message, returning `{ mermaidCode: string }` sanitized.

5. **`POST /api/test-provider`**
   - Body: `{ provider: AIProviderId, baseUrl?: string, apiKey?: string, model?: string }`
   - Flow: Sends minimal `max_tokens: 8` ping or `GET /models` to verify live connectivity for the API Settings modal's **Test Connection** button.

---

## File Map

- Create: `package.json`, `next.config.ts`, `vercel.json`, `.env.local`, `.env.example`, `README.md`
- Create: `src/lib/types.ts` — shared TypeScript contracts
- Create: `src/lib/parser.ts` — noise filter, signal ranker, 28,000-char context packer, browser `FileList` local-folder reader, Mermaid structural sanitizer, GitHub URL parser
- Create: `src/lib/providers.ts` — multi-provider OpenAI-compatible client, fallback chain, test connection helper
- Create: `src/lib/prompts.ts` — system & preset prompts (`system`, `data-flow`, `dependencies`, `branch-diff`) + repair prompt
- Create: `src/lib/sample-repo.ts` — pre-loaded real parsed snapshot of `ahmedkhaleel2004/gitdiagram` (`nodes`, `edges`, `mermaidCode`, `fileMap`, `tourSteps`, `repoSummary`)
- Create: `src/lib/layout.ts` — `@dagrejs/dagre` auto-layout -> React Flow node/edge mapper + Mermaid fallback converter
- Create: `src/lib/cache.ts` — IndexedDB (`idb-keyval`) diagram history + `localStorage` provider settings helpers
- Create: `src/app/api/github/route.ts`
- Create: `src/app/api/diff/route.ts`
- Create: `src/app/api/generate/route.ts`
- Create: `src/app/api/repair/route.ts`
- Create: `src/app/api/test-provider/route.ts`
- Create: `src/components/CommandBar.tsx` — top command bar, mode toggle, inputs, folder drop/picker, presets, history, export, settings trigger
- Create: `src/components/DiagramCanvas.tsx` — React Flow + Dagre interactive canvas, custom node card, filter pills, node search, MiniMap
- Create: `src/components/MermaidSplitView.tsx` — Mermaid v11 SVG renderer + live editable `.mmd` split pane
- Create: `src/components/CodeDrawer.tsx` — shadcn Sheet, upstream/downstream neighbor chips, Shiki (`shiki/bundle/web`) syntax-highlighted source & git patch viewer
- Create: `src/components/VoiceTour.tsx` — floating bottom `window.speechSynthesis` controller, auto-pan/zoom + live captions
- Create: `src/components/SettingsDialog.tsx` — provider config & live Test Connection modal
- Create: `src/app/page.tsx` & `src/app/layout.tsx` — main workspace orchestrator, dark Zinc shell, `Inter` + `JetBrains Mono` fonts, toast notifications (`sonner`)
- Test: `src/lib/__tests__/parser.test.ts` & `src/lib/__tests__/layout.test.ts` (using Node built-in `node --test` or lightweight test script — zero paid/heavy test bloat if desired, or Vitest)

---

## Step-by-Step Tasks

### Task 1: Bootstrap Project, Dependencies, Env & Deployment Config

**Files:**
- Create: `/Users/shauryapal/.gemini/antigravity/scratch/gitdiagram-pro/package.json`
- Create: `next.config.ts`, `vercel.json`, `.env.local`, `.env.example`, `README.md`

**Interfaces:**
- Produces: Bootstrapped Next.js 15 TypeScript + Tailwind + shadcn/ui (Zinc dark) project with all dependencies installed.

- [x] **Step 1: Initialize Next.js 15 app**
  Run `npx create-next-app@latest gitdiagram-pro --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --yes` inside `/Users/shauryapal/.gemini/antigravity/scratch`.
- [x] **Step 2: Install core dependencies in one command**
  Run `npm install mermaid @xyflow/react @dagrejs/dagre lucide-react shiki idb-keyval html-to-image clsx tailwind-merge`
- [x] **Step 3: Initialize shadcn/ui (Zinc dark) and add all UI primitives**
  Run `npx shadcn@latest init -d --base-color zinc` then `npx shadcn@latest add button input select sheet tabs badge tooltip dropdown-menu separator scroll-area sonner dialog`
- [x] **Step 4: Write `.env.local` and `.env.example`**
  Populate with `AI_PROVIDER=omniroute`, `OMNIROUTE_BASE_URL=http://127.0.0.1:20128/v1`, `OMNIROUTE_API_KEY=omniroute-local`, `OMNIROUTE_MODEL=auto`, `GEMINI_API_KEY=`, `GROQ_API_KEY=`, `OLLAMA_BASE_URL=http://localhost:11434/v1`, `OLLAMA_MODEL=qwen2.5-coder:7b`, `GITHUB_TOKEN=`. Verify `.gitignore` excludes `.env.local`.
- [x] **Step 5: Configure `next.config.ts`, `vercel.json`, and `README.md`**
  Configure `vercel.json` with function `maxDuration: 60` (max supported on Hobby Fluid Compute) for `src/app/api/generate/route.ts` and `src/app/api/repair/route.ts`; document macOS OmniRoute setup and 1-click Vercel Hobby deployment in `README.md`.
- [x] **Step 6: Verify scaffold builds cleanly**
  Run `npm run lint` and `npx tsc --noEmit`. Expected: exit code 0.

---

### Task 2: Domain Types, Smart Noise-Filter Parser & Token Budgeter (Track 1A)

**Files:**
- Create: `src/lib/types.ts`
- Create: `src/lib/parser.ts`
- Test: `src/lib/__tests__/parser.test.ts`

**Interfaces:**
- Produces:
  - `parseGitHubUrl(input: string): { owner: string; repo: string; branch?: string } | null`
  - `shouldIgnorePath(path: string): boolean`
  - `rankFilePath(path: string): number`
  - `packRepositoryContext(params: { repoName: string; mode: 'repo' | 'local' | 'diff'; files: Array<{ path: string; content: string; patch?: string; diffStatus?: DiffStatus }>; maxChars?: number }): { packedContext: string; fileMap: Record<string, string>; stats: IngestedRepo['stats'] }`
  - `ingestLocalFiles(fileList: FileList | File[]): Promise<IngestedRepo>`
  - `sanitizeMermaidCode(raw: string): string`

- [x] **Step 1: Write failing unit tests for URL parsing, noise filtering, 28k budget packing, and Mermaid sanitizer**
  Cover:
  - `parseGitHubUrl('https://github.com/owner/repo/tree/feat/v2')` -> `{ owner: 'owner', repo: 'repo', branch: 'feat/v2' }`
  - `shouldIgnorePath('node_modules/foo/index.js') === true`, `shouldIgnorePath('package-lock.json') === true`, `shouldIgnorePath('assets/logo.png') === true`, `shouldIgnorePath('src/app/page.tsx') === false`
  - `packRepositoryContext` stays `<= 28000` chars and prioritizes `README.md` + `package.json` + `src/app/` over deep test fixtures.
  - `sanitizeMermaidCode` strips ````mermaid` fences and converts nested quotes/parens inside `N1["Auth ("v2")"]` safely.
- [x] **Step 2: Run test to verify failure**
  Run `node --experimental-strip-types --test src/lib/__tests__/parser.test.ts`. Expected: FAIL (module not found).
- [x] **Step 3: Implement `src/lib/types.ts` and `src/lib/parser.ts`**
  Implement noise filtering (`.git`, `node_modules`, `.next`, `dist`, `build`, `__pycache__`, `.venv`, binary extensions, lockfiles), priority ranking (`README.md` -> manifests/configs -> `src/app|pages|routes|api|schema|main|index|server` -> remaining source), tree-map header generation, `28,000`-char budget packing, client-side `FileList` reader (skipping `> 250KB` individual files), and `sanitizeMermaidCode`.
- [x] **Step 4: Run tests to verify pass**
  Run `node --experimental-strip-types --test src/lib/__tests__/parser.test.ts`. Expected: PASS.

---

### Task 3: GitHub & Branch Diff API Routes (Track 1B)

**Files:**
- Create: `src/app/api/github/route.ts`
- Create: `src/app/api/diff/route.ts`

**Interfaces:**
- Consumes: `parseGitHubUrl`, `shouldIgnorePath`, `rankFilePath`, `packRepositoryContext` from `src/lib/parser.ts`.
- Produces: `POST /api/github` and `POST /api/diff` returning `IngestedRepo`.

- [x] **Step 1: Implement `POST /api/github`**
  - Parse URL, validate `owner/repo`.
  - Use `githubToken` from request body or `process.env.GITHUB_TOKEN` only when non-empty.
  - Fetch repo metadata (`/repos/{owner}/{repo}`) -> resolve branch -> fetch recursive tree (`/git/trees/{branch}?recursive=1`).
  - Filter via `shouldIgnorePath`, sort by `rankFilePath`, fetch top 25–35 candidate files in parallel batches from `https://raw.githubusercontent.com/{owner}/{repo}/{branch}/{path}` (falling back to GitHub API blob fetch only if private token returns 404 on raw).
  - Return `IngestedRepo` with explicit 404 / 403 rate-limit error messages.
- [x] **Step 2: Implement `POST /api/diff`**
  - Call `/repos/{owner}/{repo}/compare/{base}...{head}`.
  - Map changed `files[]` to `diffStatuses` and `patchMap`.
  - Fetch `head` raw file contents for `added` and `modified` files; for `removed` files, keep `patchMap[filename]` as viewable diff content.
  - Pack diff tree + patches + key file contexts within `28,000` chars and return `IngestedRepo` (`mode: 'diff'`).
- [x] **Step 3: Type-check routes**
  Run `npx tsc --noEmit`. Expected: 0 errors.

---

### Task 4: Free Multi-Provider AI Router, Prompts & Self-Healing Routes (Track 2)

**Files:**
- Create: `src/lib/prompts.ts`
- Create: `src/lib/providers.ts`
- Create: `src/app/api/generate/route.ts`
- Create: `src/app/api/repair/route.ts`
- Create: `src/app/api/test-provider/route.ts`

**Interfaces:**
- Consumes: `sanitizeMermaidCode` from `src/lib/parser.ts`, `GeneratedDiagram`, `ArchitecturePreset`, `AIProviderId`.
- Produces: `POST /api/generate`, `POST /api/repair`, `POST /api/test-provider`.

- [x] **Step 1: Implement `src/lib/prompts.ts`**
  - Build system prompt enforcing strict JSON schema (`repoSummary`, `mermaidCode`, `nodes`, `edges`, `tourSteps`), Mermaid v11 `flowchart TD` rules (`N1["Label"]`, strictly alphanumeric IDs), and preset instructions (`system`, `data-flow`, `dependencies`, `branch-diff`) + optional `customFocus`.
  - Build concise 1-shot `buildRepairPrompt(mermaidCode, errorMessage)`.
- [x] **Step 2: Implement `src/lib/providers.ts`**
  - Implement ordered provider resolution + fallback chain (`omniroute` -> `gemini` -> `groq` -> `ollama`), skipping loopback URLs when `process.env.VERCEL === '1'`, using `2500ms` connect timeout for local endpoints and `45000ms` for LLM completion.
  - Parse JSON defensively (strip markdown fences, locate first `{`..`}` block if a local model adds preamble).
- [x] **Step 3: Implement `/api/generate`, `/api/repair`, and `/api/test-provider`**
  - Normalize `nodes` / `edges` / `tourSteps`, validate `nodes.length > 0`, sanitize `mermaidCode`, attach `providerUsed` and `modelUsed`.
- [x] **Step 4: Type-check**
  Run `npx tsc --noEmit`. Expected: 0 errors.

---

### Task 5: Sample Demo Snapshot, Dagre Layout Engine & IndexedDB Cache

**Files:**
- Create: `src/lib/sample-repo.ts`
- Create: `src/lib/layout.ts`
- Create: `src/lib/cache.ts`
- Test: `src/lib/__tests__/layout.test.ts`

**Interfaces:**
- Produces:
  - `SAMPLE_REPO_INGESTED: IngestedRepo` & `SAMPLE_DIAGRAM: GeneratedDiagram` (real parsed snapshot of `ahmedkhaleel2004/gitdiagram` with realistic `fileMap` snippets, 8–10 nodes, labeled edges, Mermaid code, and 6 tour steps)
  - `layoutDiagramWithDagre(nodes: DiagramNodeData[], edges: DiagramEdgeData[], direction?: 'TB' | 'LR'): { flowNodes: Node[]; flowEdges: Edge[] }`
  - `saveCachedDiagram`, `listCachedDiagrams`, `deleteCachedDiagram`, `loadProviderSettings`, `saveProviderSettings`

- [x] **Step 1: Write failing test for `layoutDiagramWithDagre`**
  Assert: every node has finite `position.x` and `position.y`, no two nodes share identical `(x, y)` coordinates, and edges whose `source`/`target` don't exist in `nodes` are safely filtered out.
- [x] **Step 2: Run test to verify failure**
  Run `node --experimental-strip-types --test src/lib/__tests__/layout.test.ts`.
- [x] **Step 3: Implement `src/lib/layout.ts`, `src/lib/sample-repo.ts`, `src/lib/cache.ts`**
  Use `@dagrejs/dagre` (`Graph`, `layout`) with `NODE_WIDTH = 260`, `NODE_HEIGHT = 112`, `nodesep: 55`, `ranksep: 75`, subtracting half width/height when setting React Flow `position`.
- [x] **Step 4: Run test to verify pass**
  Run `node --experimental-strip-types --test src/lib/__tests__/layout.test.ts`. Expected: PASS.

---

### Task 6: Interactive Canvas, Mermaid Split View & Code Drawer (Track 3A)

**Files:**
- Create: `src/components/DiagramCanvas.tsx`
- Create: `src/components/MermaidSplitView.tsx`
- Create: `src/components/CodeDrawer.tsx`

**Interfaces:**
- Consumes: `layoutDiagramWithDagre`, `DiagramNodeData`, `DiagramEdgeData`, `GeneratedDiagram`, `IngestedRepo`.
- Produces:
  - `DiagramCanvas`: Custom `ArchitectureNode` component (category stripe, category badge, diff badge, `JetBrains Mono` path chip, active tour pulse ring), category toggle pills, search highlight input, `<Background />`, `<Controls />`, collapsible `<MiniMap />`, and `useReactFlow()` imperative pan/zoom bridge for Voice Tour & neighbor navigation.
  - `MermaidSplitView`: Initializes `mermaid.initialize({ startOnLoad: false, theme: 'dark', securityLevel: 'strict' })`, runs `await mermaid.parse(code)`, triggers `/api/repair` automatically once on AI output error, renders SVG via `mermaid.render()`, and offers live editable `.mmd` code + pan/zoom.
  - `CodeDrawer`: Right-hand shadcn `Sheet` showing category/diff badges, summary, `keyFunctions`, clickable upstream (`Called By`) and downstream (`Calls`) neighbor pills, and `shiki/bundle/web` (`codeToHtml` with `github-dark`) code/patch viewer + Copy button.

- [x] **Step 1: Implement `src/components/DiagramCanvas.tsx`** (wrapped cleanly with `@xyflow/react/dist/style.css`).
- [x] **Step 2: Implement `src/components/MermaidSplitView.tsx`** with error banner & 1-shot `/api/repair` auto-heal hook.
- [x] **Step 3: Implement `src/components/CodeDrawer.tsx`** using lazy client-side `shiki/bundle/web` highlighter + extension-to-language mapper (`ts`, `tsx`, `js`, `py`, `json`, `md`, `diff`, etc.).
- [x] **Step 4: Type-check components**
  Run `npx tsc --noEmit`. Expected: 0 errors.

---

### Task 7: Command Bar, Settings Dialog, Voice Tour & Main App Assembly (Track 3B)

**Files:**
- Create: `src/components/CommandBar.tsx`
- Create: `src/components/SettingsDialog.tsx`
- Create: `src/components/VoiceTour.tsx`
- Modify: `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`

**Interfaces:**
- Produces: Complete end-to-end workspace integrating:
  - Top Command Bar (`Repo Map` vs `Branch Diff`, GitHub input, Base/Head inputs, Local Folder picker + canvas drag-drop, `Try Sample Repo`, Preset selector, Custom Focus input, `History` dropdown, `Export` PNG/SVG/`.mmd` via `html-to-image` and Blob downloads, `API Settings`, and multi-stage `Generate Diagram` button).
  - `VoiceTour` (`window.speechSynthesis`, Play/Pause/Prev/Next, Speed `1x`/`1.25x`/`1.5x`, live caption bar, synced canvas `setCenter`/`fitView` focus).
  - `SettingsDialog` (`OmniRoute`, `Gemini`, `Groq`, `Ollama`, `GitHub PAT` stored in `localStorage` + live `Test Connection` button calling `/api/test-provider`).

- [x] **Step 1: Implement `SettingsDialog.tsx` and `VoiceTour.tsx`**.
- [x] **Step 2: Implement `CommandBar.tsx`**.
- [x] **Step 3: Wire `src/app/layout.tsx` (`Inter` + `JetBrains_Mono`, dark Zinc root, `<Toaster />`) and `src/app/page.tsx`**.
- [x] **Step 4: Run lint, type-check, and production build**
  Run `npm run lint && npx tsc --noEmit && npm run build`. Expected: 0 errors.

---

### Task 8: End-to-End Verification & Browser QA (Phase 3)

**Files:**
- Verify all routes, components, and built-in sample/live flows.

- [x] **Step 1: Run unit tests**
  Run `node --experimental-strip-types --test src/lib/__tests__/*.test.ts`. Expected: 100% pass.
- [x] **Step 2: Start Next.js dev server on `http://localhost:3000` and run Browser QA (`browser` subagent / Chrome DevTools)**
  Verify at both `1920x1080` desktop and `390x844` mobile:
  1. Click **Try Sample Repo** -> non-overlapping React Flow nodes & labeled edges render cleanly.
  2. Click a node -> **Code Drawer** opens with Shiki syntax-highlighted code and clickable upstream/downstream neighbor chips.
  3. Toggle **Branch Diff** mode -> Base/Head branch inputs appear and layout stays clean at desktop & mobile without overflow.
  4. Switch to **Mermaid SVG & Code** tab -> Mermaid v11 SVG renders cleanly with zero syntax errors.
  5. Open **API Settings** -> OmniRoute/Gemini/Groq/Ollama options save to `localStorage`; test **Download PNG** and **History** IndexedDB cache reload.
  6. Verify zero console errors, zero hydration warnings, and zero failed network requests.
- [x] **Step 3: Fix any issues found and re-verify before final report.**
