import { useEffect, useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { analyticsPolicy, canMeasureAnalytics, filterAnalyticsEvent } from "../analyticsPolicy";
import { syncMarketingAnalytics } from "../marketingAnalytics";

export default function SiteAnalytics() {
  const status = useSyncExternalStore(analyticsPolicy.subscribe, analyticsPolicy.getStatus, () => "pending");
  const location = useLocation();
  useEffect(() => { syncMarketingAnalytics(); }, [status, location.pathname]);

  if (status !== "allowed" || !canMeasureAnalytics()) return null;
  return <>
    <Analytics beforeSend={filterAnalyticsEvent} />
    <SpeedInsights beforeSend={filterAnalyticsEvent} />
  </>;
}
