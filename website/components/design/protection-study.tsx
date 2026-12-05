"use client";

import { useId, useRef, useState } from "react";
import { BUYER_PROTECTIONS } from "@/components/design/buyer-protections";

const LABELS = ["Authorised seller", "Full offer", "Confirmed answers", "Sign and pay"];
const ORBITS = [{ rx: 196, ry: 116 }, { rx: 148, ry: 88 }, { rx: 108, ry: 64 }, { rx: 68, ry: 40 }];

export function ProtectionStudy() {
  const [selected, setSelected] = useState(0);
  const id = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const orbit = ORBITS[selected]!;
  return (
    <section aria-labelledby={`${id}-title`}>
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 id={`${id}-title`} className="text-title-4">Section study</h2>
        <span className="text-13 text-ink-subtle">Existing copy · prototype</span>
      </div>
      <div className="rounded-lg bg-surface p-8 max-sm:p-6">
        <h3 className="mb-8 text-title-2">Consumer protections</h3>
        <div className="grid grid-cols-[minmax(0,4fr)_minmax(0,5fr)] items-center gap-6 max-sm:grid-cols-1">
          <div>
            <div role="tablist" aria-label="Consumer protections" aria-orientation="vertical" className="grid gap-1">
              {LABELS.map((label, index) => (
                <button key={label} ref={(el) => { tabs.current[index] = el; }} type="button" role="tab" id={`${id}-tab-${index}`} aria-controls={`${id}-panel`} aria-selected={selected === index} tabIndex={selected === index ? 0 : -1}
                  onClick={() => setSelected(index)}
                  onKeyDown={(event) => {
                    let next: number;
                    if (event.key === "ArrowDown") next = (index + 1) % LABELS.length;
                    else if (event.key === "ArrowUp") next = (index + LABELS.length - 1) % LABELS.length;
                    else if (event.key === "Home") next = 0;
                    else if (event.key === "End") next = LABELS.length - 1;
                    else return;
                    event.preventDefault();
                    setSelected(next);
                    tabs.current[next]?.focus();
                  }}
                  className={`cursor-pointer rounded-sm py-2 text-left text-18 transition-colors motion-reduce:transition-none ${selected === index ? "font-medium text-accent" : "text-ink-subtle hover:text-ink"}`}
                >{label}</button>
              ))}
            </div>
            <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${selected}`} tabIndex={0} className="mt-6 grid text-14/5.5 text-ink-muted">
              {BUYER_PROTECTIONS.map((point, index) => (
                <p key={point.lead} aria-hidden={selected !== index} className={`col-start-1 row-start-1 ${selected === index ? "visible" : "invisible"}`}><strong className="font-medium text-ink">{point.lead}</strong> {point.text}</p>
              ))}
            </div>
          </div>
          <svg viewBox="0 0 480 360" className="w-full" role="img" aria-label={`${LABELS[selected]}: one of four protections around the customer`}>
            <text x="240" y="40" textAnchor="middle" fill="var(--accent)" fontSize="20" fontWeight="500">{LABELS[selected]}</text>
            <text x="240" y="66" textAnchor="middle" fill="var(--ink-subtle)" fontSize="14" style={{ fontFamily: "var(--font-plex-mono)" }}>0{selected + 1} / 04</text>
            <path d="M44 224H436M100 142L380 306M320 128L160 320" fill="none" stroke="var(--line)" />
            {ORBITS.map((ring, index) => <ellipse key={ring.rx} cx="240" cy="224" rx={ring.rx} ry={ring.ry} fill="none" stroke={index === selected ? "var(--accent)" : "var(--line-control)"} strokeOpacity={index === selected ? 1 : 0.3} strokeWidth={index === selected ? 2 : 1} />)}
            <path d={`M240 82V${224 - orbit.ry}`} stroke="var(--accent)" fill="none" />
            <circle cx="240" cy={224 - orbit.ry} r="5" fill="var(--accent)" />
            <rect x="167" y="207" width="146" height="34" rx="17" fill="var(--surface)" />
            <text x="240" y="231" textAnchor="middle" fill="var(--ink)" fontSize="20" fontWeight="500">The customer</text>
          </svg>
        </div>
      </div>
    </section>
  );
}
