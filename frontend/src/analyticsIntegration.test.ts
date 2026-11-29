import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { analyticsPolicy, filterAnalyticsEvent } from "./analyticsPolicy";
import { startMarketingAnalyticsPolicy, syncMarketingAnalytics } from "./marketingAnalytics";
import { createMetaViewTracker, trackMetaLead } from "./metaPixel";

test("medición integrada: espera inicial, visitante normal, navegación y exclusión permanente del admin", () => {
  const scripts: string[] = [];
  const target = { location: { href: "https://nia-web.com/ona" } } as any;
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const previousDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  Object.defineProperty(globalThis, "window", { configurable: true, value: target });
  Object.defineProperty(globalThis, "document", { configurable: true, value: {
    createElement: () => ({}), head: { appendChild: (script: { src: string }) => scripts.push(script.src) },
  } });
  const stop = startMarketingAnalyticsPolicy();
  try {
    // Initial content may render before Firebase answers; it must not be lost for clients.
    const trackView = createMetaViewTracker();
    const ona = { id: "5", title: "ONA Residences" };
    trackView(ona);
    assert.equal(scripts.length, 0);
    assert.equal(target["ga-disable-G-GXMBLBBWYM"], true);
    const visit = { type: "pageview", url: target.location.href };
    const vital = { type: "vital", url: target.location.href };
    assert.equal(filterAnalyticsEvent(visit), null);
    assert.equal(filterAnalyticsEvent(vital), null);

    analyticsPolicy.resolveIdentity(analyticsPolicy.beginIdentity(), "user");
    assert.deepEqual(scripts, [
      "https://www.googletagmanager.com/gtm.js?id=GTM-38TF57TX",
      "https://connect.facebook.net/en_US/fbevents.js",
    ]);
    assert.equal(target["ga-disable-G-GXMBLBBWYM"], false);
    assert.equal(target.dataLayer.filter((item: any) => item.event === "gtm.js").length, 1);
    assert.deepEqual(target.fbq.queue.map((event: unknown[]) => event.slice(0, 2)), [
      ["init", "1656618562720762"], ["track", "PageView"], ["track", "ViewContent"],
    ]);
    assert.equal(filterAnalyticsEvent(visit), visit);
    assert.equal(filterAnalyticsEvent(vital), vital);
    assert.equal(trackMetaLead(ona), true);
    assert.equal(target.fbq.queue.at(-1)[1], "Lead");

    // Re-renders/route effects must not duplicate initialization or the page view.
    syncMarketingAnalytics();
    syncMarketingAnalytics();
    assert.equal(scripts.length, 2);
    assert.equal(target.fbq.queue.filter((event: unknown[]) => event[1] === "PageView").length, 1);
    target.location.href = "https://nia-web.com/admin/nia-metrics";
    syncMarketingAnalytics();
    assert.equal(target["ga-disable-G-GXMBLBBWYM"], true);
    assert.equal(filterAnalyticsEvent(visit), null);
    assert.equal(filterAnalyticsEvent(vital), null);
    assert.equal(trackMetaLead(ona), false);
    assert.deepEqual(target.fbq.queue.at(-1), ["consent", "revoke"]);

    target.location.href = "https://nia-web.com/ona";
    syncMarketingAnalytics();
    // Signing in suspends already-loaded SDKs while the fresh role is checked.
    const identity = analyticsPolicy.beginIdentity();
    assert.equal(target["ga-disable-G-GXMBLBBWYM"], true);
    const before = target.fbq.queue.length;
    trackView({ id: "domus-black", title: "DOMUS Black" });
    trackMetaLead(ona);
    analyticsPolicy.resolveIdentity(identity, "admin");
    assert.equal(analyticsPolicy.getStatus(), "excluded");
    assert.equal(target.fbq.queue.slice(before).some((event: unknown[]) => event[0] === "track"), false);
    assert.equal(filterAnalyticsEvent(visit), null);
    assert.equal(filterAnalyticsEvent(vital), null);
    assert.equal(trackMetaLead(ona), false);
    analyticsPolicy.resolveIdentity(analyticsPolicy.beginIdentity(), "user");
    syncMarketingAnalytics();
    assert.equal(target["ga-disable-G-GXMBLBBWYM"], true);
    assert.deepEqual(target.fbq.queue.at(-1), ["consent", "revoke"]);
    assert.equal(scripts.length, 2);
  } finally {
    stop();
    for (const [name, previous] of [["window", previousWindow], ["document", previousDocument]] as const) {
      if (previous) Object.defineProperty(globalThis, name, previous);
      else Reflect.deleteProperty(globalThis, name);
    }
  }
});

test("el HTML inicial no puede enviar visitas antes de comprobar la exclusión, ni mediante noscript", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.doesNotMatch(html, /googletagmanager\.com|connect\.facebook\.net|facebook\.com\/tr|fbq\(/);
});
