# GitDiagram Pro — UI & Design Specification

**Theme:** Precision Dark Developer Workspace (Vercel / Linear / Raycast aesthetic)  
**Cost Constraint:** ₹0 / $0 — 100% client-side persistence (`localStorage` + IndexedDB via `idb-keyval`), browser-native `window.speechSynthesis`, and client-side PNG/SVG/Mermaid export.

---

## 1. Visual System & Color Tokens

### Surfaces & Borders
| Token | Hex / Tailwind | Usage |
| :--- | :--- | :--- |
| Canvas Background | `#09090b` (`bg-zinc-950`) | Main app shell, React Flow canvas background |
| Elevated Surface | `#18181b` (`bg-zinc-900`) | Top Command Bar, Node cards, Code Drawer, Modals, Floating Voice Tour |
| Subtle Surface | `#27272a` (`bg-zinc-800`) | Hover states, active pills, code block header bar |
| Hairline Border | `#27272a` (`border-zinc-800`) | `1px solid #27272a` across all cards, drawers, inputs, and panels |
| Active Border | `#3f3f46` (`border-zinc-700`) | Focused inputs, hovered nodes |
| Primary Text | `#fafafa` (`text-zinc-50`) | Titles, node labels, headings |
| Secondary Text | `#a1a1aa` (`text-zinc-400`) | Subtitles, edge labels, descriptions |
| Muted Text | `#71717a` (`text-zinc-500`) | File paths, metadata, placeholder copy |

### Typography
- **UI Sans:** `Inter` (`next/font/google`) — headings, labels, buttons, summaries.
- **Code / Paths:** `JetBrains Mono` (`next/font/google`) — file path chips (`src/app/api/generate/route.ts`), Mermaid editor, Shiki viewer, branch refs, and key function badges.

### Semantic Category Colors (Nodes & Filter Pills)
Each node displays a `2px` top/left accent bar and a subtle translucent category pill:
| Category | Accent Hex | Badge Classes |
| :--- | :--- | :--- |
| `frontend` | `#3b82f6` (Blue 500) | `bg-blue-500/10 text-blue-400 border-blue-500/25` |
| `backend` | `#10b981` (Emerald 500) | `bg-emerald-500/10 text-emerald-400 border-emerald-500/25` |
| `database` | `#f59e0b` (Amber 500) | `bg-amber-500/10 text-amber-400 border-amber-500/25` |
| `ai` | `#a855f7` (Purple 500) | `bg-purple-500/10 text-purple-400 border-purple-500/25` |
| `config` | `#71717a` (Zinc 500) | `bg-zinc-500/10 text-zinc-300 border-zinc-500/25` |
| `external` | `#06b6d4` (Cyan 500) | `bg-cyan-500/10 text-cyan-400 border-cyan-500/25` |

### Branch Diff Status Badges (Diff Mode Only)
| `diffStatus` | Pill Label | Styling |
| :--- | :--- | :--- |
| `added` | `+ Added` | `bg-emerald-500/15 text-emerald-400 border-emerald-500/30` + emerald ring |
| `modified` | `~ Modified` | `bg-amber-500/15 text-amber-400 border-amber-500/30` + amber ring |
| `removed` | `- Removed` | `bg-rose-500/15 text-rose-400 border-rose-500/30 opacity-80` + dashed border |
| `unchanged` | *(omitted or subtle dot)* | Default `border-zinc-800` |

---

## 2. Layout & Responsive Viewport Architecture

### Desktop (`1920x1080` / `>= 1024px`)
1. **Top Command Bar (Two compact rows, sticky `z-30`, `bg-zinc-900/95 backdrop-blur border-b border-zinc-800`):**
   - **Row 1 (Source & Primary Actions):**
     - Brand mark (`GitDiagram Pro` + `$0` free badge + active provider status pill, e.g., `OmniRoute` / `Gemini` / `Sample`).
     - Mode segmented toggle: `Repo Map` | `Branch Diff`.
     - Repo Input (`owner/repo`, GitHub URL, or branch tree URL). In `Branch Diff` mode, reveals compact `Base` (e.g., `main`) and `Head` (e.g., `dev`) inputs beside the repo field.
     - `Load Folder` button (triggers hidden `<input type="file" webkitdirectory multiple />` + drag-and-drop overlay on the canvas).
     - `Try Sample Repo` button (instant zero-API snapshot of `ahmedkhaleel2004/gitdiagram`).
     - Primary CTA: `Generate Diagram` (shows multi-stage progress pill while running: `Fetching Tree` → `Ranking Files` → `Mapping Architecture` → `Rendering Canvas`).
   - **Row 2 (Controls, Presets & Utilities):**
     - Architecture Preset dropdown: `System Architecture` | `Data & API Flow` | `File & Module Dependencies` (auto-locked/switched to `Branch Diff Architecture` when Mode = `Branch Diff`).
     - Custom Focus input (`e.g. "Map only auth and DB queries"`).
     - `History` dropdown (cached diagrams from IndexedDB with timestamp & provider badge, plus clear/delete).
     - `Export` dropdown (`Download PNG`, `Download SVG`, `Copy .mmd`, `Download .mmd`).
     - `API Settings` icon/button (opens provider config + live Test Connection dialog).

2. **Main Workspace (`h-[calc(100vh-104px)] relative bg-zinc-950`):**
   - **Top-left floating toolbar inside canvas:**
     - View tabs (`Interactive Canvas` | `Mermaid SVG & Code`).
     - Category filter pills (`Frontend`, `Backend`, `Database`, `AI`, `Config`, `External`) — clicking toggles visibility without re-calling the LLM.
     - Search-to-highlight node input (`Cmd/Ctrl + K` or inline search box) that dims non-matching nodes and highlights matches.
   - **Tab 1 — Interactive Node Canvas (`@xyflow/react` + `@dagrejs/dagre`):**
     - Custom React Flow node card (`260px` wide, `bg-zinc-900 border border-zinc-800 rounded-lg shadow-sm`).
     - Displays: Category accent stripe, Category badge + Diff badge (if applicable), Node title (`text-sm font-semibold`), 1-line summary, monospace `filePath` chip (`font-mono text-[11px]`), and subtle active tour glow (`ring-2 ring-purple-500 shadow-[0_0_24px_rgba(168,85,247,0.35)]`) during Voice Tour.
     - Labeled smoothstep/bezier edges with `dataType` tag pill on hover/label.
     - Dot-grid `<Background color="#27272a" gap={20} />`, `<Controls />`, and collapsible `<MiniMap />`.
   - **Tab 2 — Mermaid SVG & Live Code Split View:**
     - Left/Right resizable or 50/50 split on desktop (stacked on mobile):
       - Code pane: Monospace `<textarea>` with live syntax error banner (if invalid) + `Copy .mmd` + `Reset to AI Output` buttons.
       - Preview pane: Dark-themed Mermaid v11 SVG renderer with zoom/pan controls and export target ref.
   - **Floating Repo Summary Chip (Top-right of canvas):**
     - Dismissible/collapsible compact card showing `repoSummary` (2 sentences) and active provider badge.
   - **Floating Guided Voice Tour Controller (Bottom-center):**
     - Pill-shaped media bar (`bg-zinc-900/95 border border-zinc-800 rounded-full px-4 py-2 shadow-xl`):
       - `Play Tour` / `Pause`, `Prev`, `Next`, Step counter (`2 / 6`), Speed selector (`1x` | `1.25x` | `1.5x`), and Mute/Captions toggle.
       - Above the bar when active: compact live subtitle card showing `tourStep.title` and `tourStep.narration`.

3. **Slide-Over Code & Architecture Drawer (`shadcn/ui Sheet`, `side="right"`, `sm:max-w-2xl`):**
   - Header: Node Title, Category badge, Diff badge (if Diff mode), `filePath` in `JetBrains Mono`.
   - Architectural Summary + `keyFunctions` pills.
   - Relationship Navigation:
     - `Called By` (upstream clickable node chips)
     - `Calls` (downstream clickable node chips) — clicking any chip selects that node, pans the canvas to it, and updates the drawer.
   - Source Code / Diff Viewer:
     - Rendered via `shiki/bundle/web` (`github-dark` theme) with language auto-detected from `filePath` (or `diff` for unified patch in Diff Mode when file is removed/patched).
     - Toggle between `Source` and `Patch Diff` when both exist in Diff Mode.
     - One-click `Copy Code` button.

### Mobile (`390x844` / `< 768px`)
- Command bar wraps cleanly without horizontal overflow (`flex-wrap`, collapsible secondary controls behind a compact `Filters & Options` popover/accordion on small screens).
- Tab 2 split view stacks vertically (SVG preview on top, collapsible code editor below).
- Code Drawer expands to full width (`w-full`).
- Voice Tour controller stays pinned safely above bottom edge with concise caption text.

---

## 3. Interaction & Motion States

- **Drag-and-Drop Folder Overlay:** Dragging a folder over the workspace shows a dashed `#3b82f6` dropzone overlay: *"Drop a local folder — processed 100% in your browser, zero files uploaded."*
- **Progress Stages:** Deterministic UI state stepper during generation (`Fetching Tree` → `Ranking Files` → `Mapping Architecture` → `Validating Diagram` → `Rendering Canvas`).
- **Accessibility:** All toolbar controls have `aria-label`s, keyboard focus rings (`focus-visible:ring-2 focus-visible:ring-zinc-400`), and high-contrast zinc palette (`>= 4.5:1` for primary text).
