import type { Metadata } from 'next';
import { Archivo, JetBrains_Mono } from 'next/font/google';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import './globals.css';

const archivo = Archivo({
  variable: '--font-archivo',
  subsets: ['latin'],
  axes: ['wdth'],
});

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-jetbrains-mono',
  subsets: ['latin'],
});

const ADSENSE_CLIENT =
  (process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? '').trim() ||
  'ca-pub-8761650728922594';
const SITE_URL =
  (process.env.NEXT_PUBLIC_SITE_URL ?? '').trim().replace(/\/+$/, '') ||
  'https://gitgraph-studio.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: '/',
  },
  title: 'GitGraph — Interactive Codebase Architecture & Branch Diff Studio',
  description:
    'Turn any GitHub repository, local folder, or git branch diff into an interactive architecture diagram with live Mermaid v11 SVG, Shiki source inspection, and guided voice tours — 100% free.',
  keywords: [
    'github architecture diagram',
    'codebase visualizer',
    'git branch diff visualizer',
    'mermaid architecture generator',
    'react flow repo map',
  ],
  openGraph: {
    url: SITE_URL,
    title: 'GitGraph — Codebase to Architecture Blueprint',
    description:
      'Visualize any GitHub repo, local folder, or PR branch diff into an interactive architecture studio in seconds.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'GitGraph — Interactive Codebase Architecture Studio',
    description:
      'Free open-source repository & branch-diff architecture mapper with Shiki code inspection.',
  },
  ...(ADSENSE_CLIENT
    ? {
        other: {
          'google-adsense-account': ADSENSE_CLIENT,
        },
      }
    : {}),
  verification: {
    google:
      (process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ?? '').trim() ||
      'faAiKWITjhkI49SZbpyBozi3tYylIaWonOa1H7wIZfk',
  },
};

const JSON_LD = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'GitGraph',
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'Web, macOS, Windows, Linux',
  url: SITE_URL,
  description:
    'Interactive architecture diagrams for any GitHub repo, local folder, or git branch diff with Shiki source inspection, Mermaid v13 live editing, and guided voice tours.',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
  sameAs: ['https://github.com/shauryamj07/gitgraph'],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${archivo.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON_LD }}
        />
        <script
          id="gg-adsense-script"
          async
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
            ADSENSE_CLIENT
          )}`}
          crossOrigin="anonymous"
        />
      </head>
      <body className="gg-table-bg font-sans antialiased">
        <TooltipProvider>
          {children}
          <Toaster richColors position="bottom-right" />
        </TooltipProvider>
      </body>
    </html>
  );
}
