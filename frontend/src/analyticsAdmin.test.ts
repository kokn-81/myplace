import assert from "node:assert/strict";
import test from "node:test";
import { analyticsPolicy, filterAnalyticsEvent } from "./analyticsPolicy";
import { startMarketingAnalyticsPolicy } from "./marketingAnalytics";
import { createMetaViewTracker, trackMetaLead } from "./metaPixel";

test("una carga directa de proyecto con sesión admin no inicializa ninguno de los proveedores", () => {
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
    createMetaViewTracker()({ id: "5", title: "ONA Residences" });
    trackMetaLead({ id: "5", title: "ONA Residences" });
    analyticsPolicy.resolveIdentity(analyticsPolicy.beginIdentity(), "admin");
    assert.deepEqual(scripts, []);
    assert.equal(target.fbq, undefined);
    assert.equal(target.gtag, undefined);
    assert.equal(target.dataLayer, undefined);
    assert.equal(target["ga-disable-G-GXMBLBBWYM"], true);
    for (const type of ["pageview", "event", "vital"]) {
      assert.equal(filterAnalyticsEvent({ type, url: target.location.href }), null);
    }
    analyticsPolicy.resolveIdentity(analyticsPolicy.beginIdentity(), "user");
    assert.equal(trackMetaLead({ id: "5", title: "ONA Residences" }), false);
    assert.deepEqual(scripts, []);
  } finally {
    stop();
    for (const [name, previous] of [["window", previousWindow], ["document", previousDocument]] as const) {
      if (previous) Object.defineProperty(globalThis, name, previous);
      else Reflect.deleteProperty(globalThis, name);
    }
  }
});
