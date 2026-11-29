import { analyticsPolicy, canMeasureAnalytics } from "./analyticsPolicy";

export const GA_MEASUREMENT_ID = "G-GXMBLBBWYM";
const GTM_CONTAINER_ID = "GTM-38TF57TX";
const META_PIXEL_ID = "1656618562720762";

type MetaPixel = {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: MetaPixel;
  loaded: boolean;
  version: string;
};
type MarketingWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  fbq?: MetaPixel;
  _fbq?: MetaPixel;
  niaMarketingStarted?: boolean;
};

function loadScript(src: string) {
  const script = document.createElement("script");
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
}

export function syncMarketingAnalytics() {
  if (typeof window === "undefined") return;
  const target = window as MarketingWindow;
  const allowed = canMeasureAnalytics();
  // Also stops an already-loaded GA tag when this visitor signs in as admin.
  (target as unknown as Record<string, unknown>)[`ga-disable-${GA_MEASUREMENT_ID}`] = !allowed;
  if (!allowed) {
    target.fbq?.("consent", "revoke");
    return;
  }

  if (target.niaMarketingStarted) {
    target.fbq?.("consent", "grant");
    return;
  }
  target.niaMarketingStarted = true;
  target.dataLayer = target.dataLayer || [];
  target.gtag = target.gtag || function () { target.dataLayer!.push(arguments); };
  // GA4 remains managed by the existing GTM container; do not add a second GA tag.
  target.gtag("js", new Date());
  target.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  loadScript(`https://www.googletagmanager.com/gtm.js?id=${GTM_CONTAINER_ID}`);

  if (!target.fbq) {
    const pixel = function (...args: unknown[]) {
      if (pixel.callMethod) pixel.callMethod(...args);
      else pixel.queue.push(args);
    } as MetaPixel;
    pixel.queue = [];
    pixel.push = pixel;
    pixel.loaded = true;
    pixel.version = "2.0";
    target.fbq = pixel;
    target._fbq = target._fbq || pixel;
    loadScript("https://connect.facebook.net/en_US/fbevents.js");
  }
  target.fbq("init", META_PIXEL_ID);
  target.fbq("track", "PageView");
}

// Run before React renders or restores a project, not after its first view event.
export function startMarketingAnalyticsPolicy() {
  syncMarketingAnalytics();
  return analyticsPolicy.subscribe(syncMarketingAnalytics);
}
