# GitGraph

**100% Free ($0 / ₹0), Open-Source Codebase Architecture Studio & Branch-Diff Visualizer**

Turn any public GitHub repository, local folder/file bundle, or git branch diff into an interactive architecture diagram with click-to-inspect syntax-highlighted source code, a live Mermaid v11 editor, a browser-native voice tour, and zero database fees.

---

## Features

- **3 Zero-Cost Ingestion Modes:**
  - **Public GitHub Repo:** Paste `owner/repo`, `https://github.com/owner/repo`, or `.../tree/branch` (quota-safe: at most 2 REST calls + unmetered `raw.githubusercontent.com`).
  - **Local Folder / Multi-File Upload:** Drag-and-drop Finder folders, pick a directory (`webkitdirectory`), or select individual source files — processed 100% client-side in your browser so private code never leaves your machine unless you route it to an external LLM. Automatically strips `.env` secrets, lockfiles, and build artifacts.
  - **Git Branch / Commit Diff:** Compare `base...head` branches/tags/SHAs to highlight `+ Added`, `~ Modified`, and `- Removed` architectural nodes and inspect unified git patches.
- **Built-in Instant Demo & Live Examples:** Pre-loaded real snapshot of `gitgraph/workspace` works immediately on boot with zero API keys, alongside quick presets (`facebook/react`, `vercel/ai`, `fastapi/fastapi`, `shadcn-ui/ui`).
- **Multi-Provider $0 AI Routing + Auto-Fallback:**
  - Local **OmniRoute** (`http://127.0.0.1:20128/v1`)
  - Local **Ollama** (`http://localhost:11434/v1`)
  - Free **Google AI Studio Gemini** (`gemini-2.5-flash`)
  - Free **Groq** (`llama-3.3-70b-versatile`)
  - Zero-key offline fallback (`static-analyzer`) builds an accurate import/symbol topology even when no AI server or API key is configured.
- **Interactive Canvas + Mermaid v11 Split View:**
  - `@xyflow/react` + `@dagrejs/dagre` swimlane tiers (`TIER 01..N`), hover-trace edge highlighting, live category count filters, `/` search shortcut, Dark/Light studio themes, and live editable Mermaid v11 SVG preview with 1-shot AI syntax repair.
- **Slide-Over Code Drawer, Voice Tour & Local Cache:**
  - Upstream/downstream clickable neighbor pills, `shiki` dark/light syntax highlighting (with instant preview on large files), browser `window.speechSynthesis` walkthrough with auto-pan/zoom, IndexedDB (`idb-keyval`) history, and PNG/SVG/`.mmd` exports.

---

## Quick Start on macOS (with OmniRoute)

1. **Optional local $0 LLM router:**
   - Start **OmniRoute** on port `20128` (`http://127.0.0.1:20128/v1`) or **Ollama** (`ollama pull qwen2.5-coder:7b`), or add a free **Gemini** / **Groq** key in `.env.local` or the in-app **API Settings** modal.

2. **Install & Run Locally:**
   ```bash
   npm install
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000). Explore immediately with `gitgraph/workspace`, click **Examples**, or load any local folder!

---

## 1-Click Deploy to Vercel (Free Hobby Tier)

GitGraph uses zero databases (IndexedDB + `localStorage` in-browser) and automatically skips loopback `127.0.0.1` / `localhost` URLs when deployed on Vercel (`VERCEL=1`), falling back cleanly to `GEMINI_API_KEY`, `GROQ_API_KEY`, visitor keys saved in **API Settings**, or the built-in static analyzer.

1. Push this repository to GitHub (`.gitignore` excludes `.env*`).
2. Go to [vercel.com/new](https://vercel.com/new) and import your repository.
3. Under **Environment Variables**, optionally set:
   - `AI_PROVIDER=gemini` (or `groq`)
   - `GEMINI_API_KEY=...` (free from [aistudio.google.com](https://aistudio.google.com))
   - `GROQ_API_KEY=...` (free from [console.groq.com](https://console.groq.com))
   - `GITHUB_TOKEN=...` (optional free PAT to raise GitHub limit from 60 to 5,000 req/hr)
4. Click **Deploy**. Total monthly infrastructure cost: **$0**.

---

## Single Ad Card Setup ($0 Overhead)

GitGraph includes one reserved single-card ad slot on the home page (`SponsorSlot`, strictly **1** ad card maximum—hidden cleanly when unconfigured):

1. **Google AdSense (fastest start after deploying):**
   - Set `NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-...` (also outputs the `<meta name="google-adsense-account">` tag automatically) and `NEXT_PUBLIC_ADSENSE_SLOT=...` in Vercel Environment Variables.
2. **Carbon Ads (`support@buysellads.com`, ~10k–50k+ monthly views):**
   - Set `NEXT_PUBLIC_CARBON_SERVE=...` and `NEXT_PUBLIC_CARBON_PLACEMENT=gitgraphapp`.
3. **EthicalAds (`ads@ethicalads.io`, privacy-first dev network):**
   - Set `NEXT_PUBLIC_ETHICALADS_PUBLISHER=...`.

### Viral Growth Loop Already Built-In
- **Shareable Deep Links (`/?repo=owner/repo` & `/?repo=owner/repo&mode=diff&base=main&head=dev`):** Opening any link automatically maps that repository and opens the Studio.
- **Copy README Badge (`Download -> Copy README Badge`):** Gives open-source maintainers a 1-click Markdown badge linking back to your hosted GitGraph site.
