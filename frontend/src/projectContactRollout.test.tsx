import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import ProjectLandingPage from "./components/ProjectLandingPage";
import { ProjectContactActions, ProjectContactShortcut } from "./components/ProjectContactActions";
import type { Property } from "./types";

export const CONTACT_PROJECT_CASES = [
  ["5", "ONA Residences"], ["1816", "Tower Eurodesign"],
  ["garden-zen", "Garden Zen"], ["bless-tower", "Bless Tower"], ["bless-drei", "Bless Drei"],
  ["trivento-iv", "Trivento IV"], ["beton-brut-ii", "Béton Brut II"], ["vertical-guemes", "Vertical Güemes"],
  ["luxe-tower", "Luxe Tower"], ["alpha-luxe", "Alpha by Luxe Design"],
  ["sky-level", "Sky Level"], ["sky-equinox", "Sky Equinox"], ["giardino", "Giardino"],
  ["mare", "Mare"], ["westgate-tower", "Westgate Tower"],
  ...["black", "gold", "onix", "insignia", "luxury", "tower", "infinity"].map(name => [`domus-${name}`, `DOMUS ${name.toUpperCase()}`]),
];

for (const [id, title] of CONTACT_PROJECT_CASES) test(`${title}: el cierre ofrece reserva y asesoría y conserva las secciones del proyecto`, () => {
  const property: Property = { id, title, description: "", complejoNombre: title, price: 0, rooms: 1, bathrooms: 1, area: "Santa Cruz", zone: "Equipetrol", lat: -17.77, lng: -63.19, type: "Proyecto (preventa)", operation: "Venta", currency: "USD", images: [], amenities: [] };
  const html = renderToStaticMarkup(<ProjectLandingPage property={property} onClose={() => {}} />);
  const expectedSections = ["intro", "lugar", "amenidades", "tipologias", "equipamiento", "constructora", "pago", "disponibilidad", "cierre"].filter(section => id !== "giardino" || section !== "constructora");
  assert.deepEqual([...html.matchAll(/<section id="([^"]+)"/g)].map(match => match[1]), expectedSections);
  const closing = html.match(/<section id="cierre"[\s\S]*?<\/section>/)?.[0];
  assert.ok(closing);
  assert.equal((closing.match(/Reservar unidad elegida/g) || []).length, 1);
  assert.equal((closing.match(/Agendar asesoría por WhatsApp/g) || []).length, 1);
  assert.match(closing, /role="group" aria-label="Reserva y asesoría"/);
  const bar = html.match(/<aside aria-label="Contacto rápido de ([^"]+)"[\s\S]*?<\/aside>/);
  assert.ok(bar, `${title}: falta la barra permanente`);
  assert.equal(bar[1].toLocaleLowerCase(), title.toLocaleLowerCase());
  assert.match(bar[0], /Habla con un asesor/);
  assert.match(bar[0], /Elegir unidad/);
  assert.match(bar[0], /\/whatsapp.svg/);
  assert.match(bar[0], /fixed inset-x-0 bottom-0/);
  assert.doesNotMatch(bar[0], /Escríbeme|Brochure|USD|2027|2028/);
  const href = bar[0].match(/<a href="([^"]+)"/)![1];
  const url = new URL(href);
  assert.equal(url.origin, "https://wa.me");
  assert.equal(url.pathname, "/59157015854");
  assert.equal(url.searchParams.get("text"), `Hola, quiero conocer más del proyecto ${bar[1]}. ¿Me compartes más información?`);
  assert.doesNotMatch(url.searchParams.get("text")!, /unidad|piso|Plan:|USD/);
  const intro = html.match(/<section id="intro"[\s\S]*?<\/section>/)?.[0];
  assert.ok(intro);
  assert.match(intro, /Brochure/, `${title}: el brochure debe seguir en Inicio`);
});

test("sin unidad disponible se deshabilita la reserva y se conserva el acceso a asesoría y al cotizador", () => {
  const html = renderToStaticMarkup(<ProjectContactActions canReserve={false} onReserve={() => {}} onAdvice={() => {}} onChooseUnit={() => {}} />);
  assert.match(html, /<button[^>]*disabled=""[^>]*>[\s\S]*?Reservar unidad elegida/);
  assert.match(html, /Agendar asesoría por WhatsApp/);
  assert.match(html, /Elige una unidad disponible para reservar/);
});

test("el acceso flotante apunta al cierre y conserva el icono y el tamaño táctil", () => {
  const html = renderToStaticMarkup(<ProjectContactShortcut onClick={() => {}} />);
  assert.match(html, /aria-controls="cierre"/);
  assert.match(html, /Ver opciones de reserva y asesoría/);
  assert.match(html, /h-11 w-11/);
  assert.match(html, /\/whatsapp.svg/);
  assert.doesNotMatch(html, /wa\.me|target="_blank"/);
});

test("ONA conserva la consulta general aprobada con el texto Habla con un asesor", () => {
  const property: Property = { id: "5", title: "ONA Residences", description: "", price: 0, rooms: 1, bathrooms: 1, area: "Los Cusis", lat: -17.76, lng: -63.17, type: "Proyecto (preventa)", operation: "Venta", currency: "USD", images: [], amenities: [] };
  const html = renderToStaticMarkup(<ProjectLandingPage property={property} onClose={() => {}} />);
  const bar = html.match(/<aside aria-label="Contacto rápido de ONA Residences"[\s\S]*?<\/aside>/)?.[0];
  assert.ok(bar);
  assert.match(bar, /fixed inset-x-0 bottom-0/);
  assert.match(bar, /Te interesa ONA/);
  assert.match(bar, /Habla con un asesor/);
  assert.match(bar, /Elegir unidad/);
  assert.match(bar, /\/whatsapp.svg/);
  assert.doesNotMatch(bar, /Brochure|USD|Junio|2028/);
  const link = bar.match(/<a href="([^"]+)"[^>]*>/)?.[0];
  assert.ok(link);
  assert.match(link, /target="_blank"/);
  const url = new URL(link.match(/href="([^"]+)"/)![1]);
  assert.equal(url.origin, "https://wa.me");
  assert.equal(url.pathname, "/59157015854");
  assert.equal(url.searchParams.get("text"), "Hola, quiero conocer más del proyecto ONA Residences. ¿Me compartes más información?");
  assert.doesNotMatch(url.searchParams.get("text")!, /unidad|piso|Plan:|USD/);
  // The brochure remains available inside the project presentation.
  assert.match(html, />Brochure<|>\s*Brochure\s*</);
});
