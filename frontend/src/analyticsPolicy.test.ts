import assert from "node:assert/strict";
import test from "node:test";
import { createAnalyticsPolicy, INTERNAL_ANALYTICS_KEY, isInternalAnalyticsUrl, observeAnalyticsIdentity } from "./analyticsPolicy";

function memoryStorage() {
  const entries = new Map<string, string>();
  return { getItem: (key: string) => entries.get(key) ?? null, setItem: (key: string, value: string) => { entries.set(key, value); } };
}

function identityHarness(policy = createAnalyticsPolicy(memoryStorage())) {
  let listener: (user: { uid: string } | null) => void;
  let onError: () => void;
  const requests = new Map<string, { resolve: (role: "admin" | "user" | "advisor") => void; reject: () => void }>();
  const cached = new Map<string, "admin" | "user" | "advisor">();
  const stop = observeAnalyticsIdentity({
    policy,
    onAuthStateChanged: (next, error) => { listener = next; onError = error; return () => {}; },
    cachedRole: (user: { uid: string }) => cached.get(user.uid),
    fetchRole: (user) => new Promise<"admin" | "user" | "advisor">((resolve, reject) => { requests.set(user.uid, { resolve, reject }); }),
  });
  return { policy, user: (uid: string | null) => listener(uid ? { uid } : null), error: () => onError(), requests, cached, stop };
}

test("la sesión restaurada espera el rol: ningún evento sale antes de reconocer al administrador", async () => {
  const h = identityHarness();
  let events = 0;
  h.policy.runWhenAllowed(() => { events++; });
  const request = h.user("owner");
  assert.equal(h.policy.isAllowed(), false);
  h.requests.get("owner")!.resolve("admin");
  await request;
  assert.equal(h.policy.getStatus(), "excluded");
  assert.equal(events, 0);
  h.policy.runWhenAllowed(() => { events++; });
  assert.equal(events, 0);
});

test("visitantes anónimos, clientes y asesores conservan la medición pública", async () => {
  for (const role of [null, "user", "advisor"] as const) {
    const h = identityHarness();
    let events = 0;
    h.policy.runWhenAllowed(() => { events++; });
    const request = h.user(role);
    if (role) h.requests.get(role)!.resolve(role);
    await request;
    assert.equal(h.policy.isAllowed(), true);
    assert.equal(events, 1);
    h.policy.runWhenAllowed(() => { events++; });
    assert.equal(events, 2);
  }
});

test("el navegador del administrador sigue excluido después de salir y recargar", () => {
  const storage = memoryStorage();
  const policy = createAnalyticsPolicy(storage);
  policy.resolveIdentity(policy.beginIdentity(), "admin");
  assert.equal(storage.getItem(INTERNAL_ANALYTICS_KEY), "1");
  policy.resolveIdentity(policy.beginIdentity(), "user");
  assert.equal(policy.isAllowed(), false);
  const reloaded = createAnalyticsPolicy(storage);
  assert.equal(reloaded.getStatus(), "excluded");
  reloaded.resolveIdentity(reloaded.beginIdentity(), "user");
  assert.equal(reloaded.isAllowed(), false);
});

test("un administrador en caché se excluye sin depender del backend", async () => {
  const h = identityHarness();
  h.cached.set("owner", "admin");
  await h.user("owner");
  assert.equal(h.policy.getStatus(), "excluded");
  assert.equal(h.requests.size, 0);
});

test("el fallo al validar un usuario no lo admite como visitante por defecto", async () => {
  const h = identityHarness();
  const request = h.user("owner");
  h.requests.get("owner")!.reject();
  await request;
  assert.equal(h.policy.isAllowed(), false);
  h.error();
  assert.equal(h.policy.isAllowed(), false);
});

test("una respuesta vieja no puede activar las estadísticas del siguiente usuario", async () => {
  const h = identityHarness();
  const old = h.user("client");
  const current = h.user("owner");
  h.requests.get("client")!.resolve("user");
  await old;
  assert.equal(h.policy.isAllowed(), false);
  h.requests.get("owner")!.resolve("admin");
  await current;
  assert.equal(h.policy.isAllowed(), false);
});

test("la exclusión funciona en memoria cuando el navegador bloquea el almacenamiento", () => {
  const policy = createAnalyticsPolicy({ getItem() { throw new Error(); }, setItem() { throw new Error(); } });
  policy.resolveIdentity(policy.beginIdentity(), "admin");
  policy.resolveIdentity(policy.beginIdentity(), "user");
  assert.equal(policy.getStatus(), "excluded");
});

test("una exclusión guardada en otra pestaña también bloquea los envíos", () => {
  const storage = memoryStorage();
  const policy = createAnalyticsPolicy(storage);
  policy.resolveIdentity(policy.beginIdentity(), "user");
  assert.equal(policy.isAllowed(), true);
  storage.setItem(INTERNAL_ANALYTICS_KEY, "1");
  assert.equal(policy.isAllowed(), false);
});

test("los paneles internos se omiten sin confundir rutas públicas", () => {
  for (const path of ["/admin", "/admin/nia-metrics?x=1", "/admin/catalogo", "/asesor"]) assert.equal(isInternalAnalyticsUrl(path), true);
  for (const path of ["/", "/ona", "/domus/domus-black", "/?proyecto=ona", "/administracion-residences"]) assert.equal(isInternalAnalyticsUrl(path), false);
});
