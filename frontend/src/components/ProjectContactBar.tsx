import { useEffect, useRef } from "react";
import { recordLeadEvent } from "../leadTracking";
import { trackMetaLead } from "../metaPixel";
import { buildProjectInquiry } from "../projectContact";
import type { Property } from "../types";

interface Props {
  property: Pick<Property, "id" | "title" | "zone">;
  projectName: string;
  shortName?: string;
  onChooseUnit: () => void;
  tone?: "gold" | "chocolate";
}

export default function ProjectContactBar({ property, projectName, shortName = projectName, onChooseUnit, tone = "gold" }: Props) {
  const barRef = useRef<HTMLElement>(null);
  const inquiry = buildProjectInquiry({ projectName, propertyRef: property.id, zone: property.zone });

  useEffect(() => {
    const bar = barRef.current;
    const root = bar?.closest<HTMLElement>(".nia-project-landing");
    if (!bar || !root) return;
    // Long names, larger text and the phone's safe area can change the bar height.
    const resize = () => root.style.setProperty("--nia-contact-bar-height", `${Math.ceil(bar.getBoundingClientRect().height)}px`);
    resize();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize);
    observer?.observe(bar);
    window.addEventListener("resize", resize);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", resize);
      root.style.removeProperty("--nia-contact-bar-height");
    };
  }, []);

  const trackInquiry = () => {
    trackMetaLead(property);
    void recordLeadEvent(inquiry.lead);
  };

  return <aside ref={barRef} aria-label={`Contacto rápido de ${projectName}`} className={`fixed inset-x-0 bottom-0 z-[110] flex items-center justify-between gap-2 border-t border-stone-200 px-3 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] backdrop-blur-md sm:gap-3 sm:px-5 lg:left-[44%] ${tone === "chocolate" ? "bg-[#f8f1e7]/95" : "bg-[#f7f5f0]/95"}`}>
    <div className="min-w-0 flex-1">
      <p className="text-xs font-semibold leading-tight text-stone-900">¿Te interesa {shortName}?</p>
      <p className="mt-0.5 text-[11px] leading-tight text-stone-600">Habla con un asesor</p>
    </div>
    <div className="flex shrink-0 items-center gap-1.5">
      <a href={inquiry.url} onClick={trackInquiry} target="_blank" rel="noopener noreferrer" aria-label={`Consultar ${projectName} por WhatsApp`} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-[#075E54] px-2.5 py-2 text-[11px] font-semibold uppercase tracking-wide text-white transition-colors hover:bg-[#064c44] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#075E54] sm:px-3">
        <img src="/whatsapp.svg" alt="" aria-hidden="true" className="h-4 w-4 shrink-0 brightness-0 invert" />
        WhatsApp
      </a>
      <button type="button" onClick={onChooseUnit} className={`min-h-11 rounded-lg px-2.5 py-2 text-[11px] font-bold uppercase tracking-wide text-white sm:px-3 ${tone === "chocolate" ? "bg-[#5c2414]" : "bg-[#1C1917]"}`}>
        Elegir unidad
      </button>
    </div>
  </aside>;
}
