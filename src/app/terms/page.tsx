import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Use — GitGraph',
  description:
    'Acceptable use, open-source MIT licensing, and intellectual property notice for GitGraph.',
};

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-12 text-sm leading-relaxed text-foreground">
      <div className="mb-6 flex items-center justify-between border-b border-border pb-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            GitGraph Legal &amp; Compliance
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Terms of Use</h1>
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
            1. Lawful Engineering &amp; Documentation Use
          </h2>
          <p>
            GitGraph is an open-source codebase visualization and architecture study tool
            released under the MIT License. You agree to analyze only repositories and
            source code you are authorized to inspect, and not to use this service to
            bypass access controls, scrape private data, or abuse upstream rate limits.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            2. Third-Party Code &amp; Copyright Respect
          </h2>
          <p>
            Architecture diagrams and code previews generated from public GitHub
            repositories remain subject to the underlying repository owner&apos;s
            copyright and open-source license. GitGraph does not claim ownership of any
            indexed repository and does not permanently host third-party source code.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            3. No Warranty &amp; AI Output Disclaimer
          </h2>
          <p>
            GitGraph is provided &ldquo;as is&rdquo; without warranty of any kind.
            AI-generated summaries and diagrams can contain inaccuracies; verify critical
            engineering or security decisions directly against your source files.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">4. Contact</h2>
          <p>
            Questions or copyright notices may be sent to{' '}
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
