import { onAuthStateChanged, type User } from "firebase/auth";
import { auth } from "./firebase";
import { fetchAuthProfile, getCachedAuthProfile, getLastCachedAuthProfile } from "./roleAccess";
import { analyticsPolicy, INTERNAL_ANALYTICS_KEY, observeAnalyticsIdentity } from "./analyticsPolicy";
import { startMarketingAnalyticsPolicy } from "./marketingAnalytics";

export function startAnalyticsSession() {
  // Migrate browsers that already know the administrator, even before Firebase restores.
  if (getLastCachedAuthProfile()?.role === "admin") analyticsPolicy.excludeBrowser();
  startMarketingAnalyticsPolicy();
  observeAnalyticsIdentity<User>({
    policy: analyticsPolicy,
    onAuthStateChanged: (listener, onError) => onAuthStateChanged(auth, listener, onError),
    cachedRole: (user) => getCachedAuthProfile(user.email)?.role,
    fetchRole: async (user) => (await fetchAuthProfile(user)).role,
  });
  window.addEventListener("storage", (event) => {
    if (event.key === INTERNAL_ANALYTICS_KEY && event.newValue === "1") analyticsPolicy.excludeBrowser();
  });
}
