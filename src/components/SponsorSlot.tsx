'use client';

import { useEffect, useRef } from 'react';

const CARBON_SERVE = (process.env.NEXT_PUBLIC_CARBON_SERVE ?? '').trim();
const CARBON_PLACEMENT = (
  process.env.NEXT_PUBLIC_CARBON_PLACEMENT ?? 'gitgraphapp'
).trim();
const ETHICALADS_PUBLISHER = (
  process.env.NEXT_PUBLIC_ETHICALADS_PUBLISHER ?? ''
).trim();
const ADSENSE_CLIENT = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? '').trim();
const ADSENSE_SLOT = (process.env.NEXT_PUBLIC_ADSENSE_SLOT ?? '').trim();

declare global {
  interface Window {
    ethicalads?: {
      load?: () => void;
    };
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

function CarbonAdCard({ serve, placement }: { serve: string; placement: string }) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.innerHTML = '';
    const script = document.createElement('script');
    script.async = true;
    script.id = '_carbonads_js';
    script.type = 'text/javascript';
    script.src = `https://cdn.carbonads.com/carbon.js?serve=${encodeURIComponent(
      serve
    )}&placement=${encodeURIComponent(placement)}`;
    container.appendChild(script);

    return () => {
      container.innerHTML = '';
    };
  }, [serve, placement]);

  return (
    <aside aria-label="Advertisement" className="gg-key rounded-2xl px-4 py-3 text-left">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Ad · Carbon
        </span>
      </div>
      <div ref={containerRef} className="min-h-[48px] text-xs text-muted-foreground" />
    </aside>
  );
}

function EthicalAdCard({ publisher }: { publisher: string }) {
  useEffect(() => {
    const loadAds = () => {
      window.ethicalads?.load?.();
    };

    const existing = document.getElementById('gg-ethicalads-script');
    if (existing) {
      loadAds();
      return;
    }

    const script = document.createElement('script');
    script.id = 'gg-ethicalads-script';
    script.async = true;
    script.src = 'https://media.ethicalads.io/media/client/ethicalads.min.js';
    script.onload = loadAds;
    document.head.appendChild(script);
  }, [publisher]);

  return (
    <aside aria-label="Advertisement" className="gg-key rounded-2xl px-4 py-3 text-left">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Ad · EthicalAds
        </span>
      </div>
      <div
        data-ea-publisher={publisher}
        data-ea-type="text"
        data-ea-keywords="github|typescript|nextjs|developer-tools|architecture"
        className="min-h-[40px] text-xs text-foreground"
      />
    </aside>
  );
}

function AdSenseSingleCard({ client, slot }: { client: string; slot: string }) {
  useEffect(() => {
    const pushAd = () => {
      try {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
      } catch {
        // Ignore duplicate push on strict-mode remount
      }
    };

    const existing = document.getElementById('gg-adsense-script');
    if (!existing) {
      const script = document.createElement('script');
      script.id = 'gg-adsense-script';
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
        client
      )}`;
      script.onload = pushAd;
      document.head.appendChild(script);
    } else {
      pushAd();
    }
  }, [client, slot]);

  return (
    <aside aria-label="Advertisement" className="gg-key rounded-2xl px-4 py-3 text-left">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Ad
        </span>
      </div>
      <ins
        className="adsbygoogle block min-h-[52px]"
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format="horizontal"
        data-full-width-responsive="true"
      />
    </aside>
  );
}

/**
 * Renders strictly 1 trusted single-unit ad card when a real publisher key is configured.
 * Renders nothing when unconfigured so there are zero fake placeholders or sponsor prompts.
 */
export function SponsorSlot() {
  if (CARBON_SERVE) {
    return <CarbonAdCard serve={CARBON_SERVE} placement={CARBON_PLACEMENT} />;
  }

  if (ETHICALADS_PUBLISHER) {
    return <EthicalAdCard publisher={ETHICALADS_PUBLISHER} />;
  }

  if (ADSENSE_CLIENT && ADSENSE_SLOT) {
    return <AdSenseSingleCard client={ADSENSE_CLIENT} slot={ADSENSE_SLOT} />;
  }

  return null;
}
