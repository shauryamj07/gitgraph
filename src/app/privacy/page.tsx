import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy — GitGraph',
  description:
    'How GitGraph handles repositories, local folders, API keys, browser storage, and optional single-unit advertising.',
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-12 text-sm leading-relaxed text-foreground">
      <div className="mb-6 flex items-center justify-between border-b border-border pb-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            GitGraph Legal &amp; Security
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Privacy Policy</h1>
        </div>
        <Link
          href="/"
          className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold hover:bg-secondary"
        >
          Back to GitGraph
        </Link>
      </div>

      <div className="space-y-6 text-muted-foreground">
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            1. Zero Server Database &amp; Local Storage
          </h2>
          <p>
            GitGraph does not operate user accounts or a cloud database. Diagram
            history is stored exclusively inside your own browser&apos;s IndexedDB (
            <code>idb-keyval</code>), and preferences are stored locally in your browser.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            2. User API Keys &amp; GitHub Tokens
          </h2>
          <p>
            Optional API keys (Google Gemini, Groq, OmniRoute, or GitHub Personal Access
            Tokens) are kept in <code>sessionStorage</code> by default so they clear
            automatically when you close your tab (unless you explicitly opt in to save
            them across sessions). Keys are transmitted strictly over HTTPS only for the
            active request and are never logged or stored on GitGraph servers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            3. GitHub Repositories &amp; Local Folders
          </h2>
          <p>
            GitGraph fetches public repository trees and diffs via GitHub&apos;s
            official APIs. Private repositories are accessed only when you provide your
            own GitHub token and are never cached in shared server memory. Local folders
            selected via drag-and-drop or folder upload are parsed inside your browser
            with automatic stripping of <code>.env*</code>, <code>.ssh/</code>,{' '}
            <code>.aws/</code>, and private key files.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            4. Optional Single-Card Advertising
          </h2>
          <p>
            When configured with an active publisher ID, GitGraph may display at most one
            ad unit on the landing page via privacy-respecting networks (such as EthicalAds
            or Carbon Ads) or Google AdSense. AdSense may use cookies or local identifiers
            for ad delivery and measurement in accordance with Google&apos;s Privacy &amp;
            Terms; you can manage ad personalization in your Google Ad Settings.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">5. Contact</h2>
          <p>
            For privacy or takedown questions, contact{' '}
            <a
              href="mailto:shauryapal0001@gmail.com"
              className="font-medium text-primary underline underline-offset-4"
            >
              shauryapal0001@gmail.com
            </a>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
