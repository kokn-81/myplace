// This is a measurement preference, never an authorization or access-control rule.
export const INTERNAL_ANALYTICS_KEY = "nia.analytics.internal";
export type AnalyticsStatus = "pending" | "allowed" | "excluded";

export function isInternalAnalyticsUrl(url: string): boolean {
  try {
    return /^\/(admin|asesor)(\/|$)/i.test(new URL(url, "https://nia-web.com").pathname);
  } catch {
    return true;
  }
}

function browserStorage(): Storage | null {
  try { return typeof window === "undefined" ? null : window.localStorage; }
  catch { return null; }
}

export function createAnalyticsPolicy(storage: Pick<Storage, "getItem" | "setItem"> | null) {
  const remembered = () => {
    try { return storage?.getItem(INTERNAL_ANALYTICS_KEY) === "1"; }
    catch { return false; }
  };
  let status: AnalyticsStatus = remembered() ? "excluded" : "pending";
  let revision = 0;
  const listeners = new Set<() => void>();
  let waiting: Array<() => void> = [];

  const update = (next: AnalyticsStatus) => {
    if (status === "excluded" || remembered()) next = "excluded";
    if (next === "excluded") waiting = [];
    if (status === next) return;
    status = next;
    // Subscribers initialize SDKs before deferred public events are delivered.
    listeners.forEach((listener) => listener());
    if (status === "allowed") {
      const events = waiting;
      waiting = [];
      events.forEach((event) => event());
    }
  };

  const policy = {
    getStatus: () => status,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    isAllowed: () => status === "allowed" && !remembered(),
    beginIdentity() {
      const current = ++revision;
      update("pending");
      return current;
    },
    resolveIdentity(current: number, role: "admin" | "advisor" | "user") {
      if (current !== revision) return;
      if (role === "admin") policy.excludeBrowser();
      else update("allowed");
    },
    excludeBrowser() {
      try { storage?.setItem(INTERNAL_ANALYTICS_KEY, "1"); } catch { /* In-memory exclusion still works. */ }
      update("excluded");
    },
    runWhenAllowed(event: () => void) {
      if (policy.isAllowed()) { event(); return true; }
      if (status === "pending" && !remembered()) waiting.push(event);
      return false;
    },
  };
  return policy;
}

export const analyticsPolicy = createAnalyticsPolicy(browserStorage());

export function canMeasureAnalytics(url?: string): boolean {
  if (!analyticsPolicy.isAllowed() || typeof window === "undefined") return false;
  return !isInternalAnalyticsUrl(window.location.href) && (!url || !isInternalAnalyticsUrl(url));
}

export function filterAnalyticsEvent<T extends { url: string }>(event: T): T | null {
  return canMeasureAnalytics(event.url) ? event : null;
}

// Firebase restores the session asynchronously. A failed/unknown role stays unmeasured.
// The revision prevents an old profile response from admitting the next signed-in user.
export function observeAnalyticsIdentity<User>(options: {
  policy: ReturnType<typeof createAnalyticsPolicy>;
  onAuthStateChanged: (listener: (user: User | null) => void, onError: () => void) => () => void;
  cachedRole: (user: User) => "admin" | "advisor" | "user" | undefined;
  fetchRole: (user: User) => Promise<"admin" | "advisor" | "user">;
}) {
  let active = true;
  const { policy } = options;
  const unsubscribe = options.onAuthStateChanged(async (user) => {
    const current = policy.beginIdentity();
    if (!active || policy.getStatus() === "excluded") return;
    if (!user) { policy.resolveIdentity(current, "user"); return; }
    if (options.cachedRole(user) === "admin") { policy.excludeBrowser(); return; }
    try {
      const role = await options.fetchRole(user);
      if (active) policy.resolveIdentity(current, role);
    } catch { /* Do not guess that an unresolved signed-in user is a visitor. */ }
  }, () => { policy.beginIdentity(); });
  return () => { active = false; unsubscribe(); };
}
