import { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import MapPage from "./pages/MapPage";
import SiteAnalytics from "./components/SiteAnalytics";
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const NiaMetricsDashboard = lazy(() => import("./pages/NiaMetricsDashboard"));
const AdminCatalogDashboard = lazy(() => import("./pages/AdminCatalogDashboard"));
const AdvisorDashboard = lazy(() => import("./pages/AdvisorDashboard"));
const ContextPage = lazy(() => import("./pages/ContextPage"));

const MAPBOX_TOKEN =
  process.env.VITE_MAPBOX_TOKEN ||
  (import.meta as any).env?.VITE_MAPBOX_TOKEN ||
  (globalThis as any).VITE_MAPBOX_TOKEN ||
  "";

function RouteFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--surface-page)] text-[var(--text-main)] dark:bg-stone-900 dark:text-secondary">
      <div className="h-8 w-8 rounded-full border-2 border-[var(--accent-main)] border-t-transparent animate-spin" />
    </div>
  );
}

export default function App() {
  const hasValidKey = Boolean(MAPBOX_TOKEN) && MAPBOX_TOKEN !== "YOUR_MAPBOX_TOKEN";

  if (!hasValidKey) {
    return (
      <div className="flex h-screen items-center justify-center font-sans bg-[var(--surface-page)] text-[var(--text-main)] dark:bg-stone-900 dark:text-secondary">
        <div className="max-w-xl text-center p-8 bg-[var(--surface-panel)] rounded-xl border border-[var(--border-soft)] shadow-[var(--shadow-warm)]">
          <h2 className="text-3xl font-bold mb-6">Mapbox Token Required</h2>
          <p className="mb-4">
            <strong>Step 1:</strong>{" "}
            <a
              href="https://account.mapbox.com/access-tokens/"
              target="_blank"
              rel="noopener"
              className="text-[var(--accent-main)] hover:text-[var(--accent-hover)] font-bold hover:underline"
            >
              Get a Mapbox Token
            </a>
          </p>
          <p className="mb-2"><strong>Step 2:</strong> Add your token as a secret:</p>
          <ul className="text-left leading-relaxed mb-6 bg-[var(--surface-control)] border border-[var(--border-soft)] p-4 rounded-lg text-sm text-[var(--text-muted)]">
            <li>Open <strong>Settings</strong></li>
            <li>Select <strong>Secrets</strong></li>
            <li>Type <code className="text-[var(--accent-main)] font-bold bg-[var(--surface-panel)] px-1 rounded border border-[var(--border-soft)]">VITE_MAPBOX_TOKEN</code>, press <strong>Enter</strong></li>
            <li>Paste your Mapbox token, press <strong>Enter</strong></li>
          </ul>
          <p className="text-[var(--text-muted)] text-sm">The app rebuilds automatically.</p>
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <SiteAnalytics />
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<MapPage />} />
          <Route path="/ona" element={<MapPage />} />
          <Route path="/ona-residences" element={<MapPage />} />
          <Route path="/gardenzen" element={<MapPage />} />
          <Route path="/garden-zen" element={<MapPage />} />
          <Route path="/zen" element={<MapPage />} />
          <Route path="/bless-tower" element={<MapPage />} />
          <Route path="/blesstower" element={<MapPage />} />
          <Route path="/bless-drei" element={<MapPage />} />
          <Route path="/blessdrei" element={<MapPage />} />
          <Route path="/trivento" element={<MapPage />} />
          <Route path="/trivento-iv" element={<MapPage />} />
          <Route path="/triventoiv" element={<MapPage />} />
          <Route path="/beton-brut-ii" element={<MapPage />} />
          <Route path="/beton-brut" element={<MapPage />} />
          <Route path="/betonbrut" element={<MapPage />} />
          <Route path="/vertical-guemes" element={<MapPage />} />
          <Route path="/verticalguemes" element={<MapPage />} />
          <Route path="/luxe-tower" element={<MapPage />} />
          <Route path="/luxetower" element={<MapPage />} />
          <Route path="/alpha-luxe" element={<MapPage />} />
          <Route path="/alpha-by-luxe" element={<MapPage />} />
          <Route path="/luxe-alpha" element={<MapPage />} />
          <Route path="/alphabyluxe" element={<MapPage />} />
          <Route path="/sky-level" element={<MapPage />} />
          <Route path="/skylevel" element={<MapPage />} />
          <Route path="/sky-equinox" element={<MapPage />} />
          <Route path="/skyequinox" element={<MapPage />} />
          <Route path="/giardino" element={<MapPage />} />
          <Route path="/mare" element={<MapPage />} />
          <Route path="/westgate-tower" element={<MapPage />} />
          <Route path="/westgate" element={<MapPage />} />
          <Route path="/westgatetower" element={<MapPage />} />
          <Route path="/eurodesign" element={<MapPage />} />
          <Route path="/euro-design" element={<MapPage />} />
          <Route path="/domus" element={<MapPage />} />
          <Route path="/domus/:slug" element={<MapPage />} />
          <Route path="/domus-black" element={<MapPage />} />
          <Route path="/domus-gold" element={<MapPage />} />
          <Route path="/domus-onix" element={<MapPage />} />
          <Route path="/domus-tower" element={<MapPage />} />
          <Route path="/domus-infinity" element={<MapPage />} />
          <Route path="/domus-lux" element={<MapPage />} />
          <Route path="/domus-insignia" element={<MapPage />} />
          <Route path="/domus-smart" element={<MapPage />} />
          <Route path="/departamento/:id" element={<MapPage />} />
          <Route path="/proyecto/:slug" element={<MapPage />} />
          <Route path="/p/:slug" element={<MapPage />} />
          <Route path="/c/:slug" element={<ContextPage />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/nia-metrics" element={<NiaMetricsDashboard />} />
          <Route path="/admin/catalogo" element={<AdminCatalogDashboard />} />
          <Route path="/asesor" element={<AdvisorDashboard />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
