"use client";

import { useId, useRef, useState } from "react";

export interface Safeguard {
  name: string;
  lead: string;
  text: string;
  href: string;
  link?: string;
}

const CENTER = { x: 240, y: 232 };
const PIN_TOP = 76;
const MOTION = "transition-all duration-500 ease-out motion-reduce:transition-none";

export function Safeguards({ items }: { items: Safeguard[] }) {
  const [selected, setSelected] = useState(0);
  const id = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const orbits = items.map((_, index) => {
    const rx = 212 - index * 24;
    return { rx, ry: Math.round(rx * 0.56) };
  });
  const orbit = orbits[selected]!;

  function select(next: number) {
    setSelected(next);
    tabs.current[next]?.focus();
  }

  return (
    <div className="grid grid-cols-[minmax(0,4fr)_minmax(0,5fr)] items-center gap-8 rounded-lg bg-surface p-8 max-lg:grid-cols-1 max-sm:p-6">
      <div>
        <div role="tablist" aria-label="Safeguards" aria-orientation="vertical" className="grid gap-0.5">
          {items.map((item, index) => (
            <button
              key={item.name}
              ref={(element) => {
                tabs.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${index}`}
              aria-controls={`${id}-panel`}
              aria-selected={selected === index}
              tabIndex={selected === index ? 0 : -1}
              onClick={() => setSelected(index)}
              onKeyDown={(event) => {
                const last = items.length - 1;
                if (event.key === "ArrowDown") select(index === last ? 0 : index + 1);
                else if (event.key === "ArrowUp") select(index === 0 ? last : index - 1);
                else if (event.key === "Home") select(0);
                else if (event.key === "End") select(last);
                else return;
                event.preventDefault();
              }}
              className={`flex cursor-pointer gap-3 rounded-sm py-1.5 text-left text-18 transition-colors motion-reduce:transition-none ${selected === index ? "font-medium text-accent" : "text-ink-subtle hover:text-ink"}`}
            >
              <span className="w-4 font-mono text-14/7 text-ink-subtle">{index + 1}</span>
              {item.name}
            </button>
          ))}
        </div>
        <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${selected}`} tabIndex={0} className="mt-6 grid text-15 text-ink-muted">
          {items.map((item, index) => (
            <p key={item.name} aria-hidden={selected !== index} className={`col-start-1 row-start-1 ${selected === index ? "visible animate-sale-in motion-reduce:animate-none" : "invisible"}`}>
              <strong className="font-medium text-ink">{item.lead}</strong> {item.text}{" "}
              <a className="whitespace-nowrap" href={item.href} tabIndex={selected === index ? 0 : -1}>
                {item.link ?? "The rule"}
              </a>
            </p>
          ))}
        </div>
      </div>
      <svg viewBox="0 0 480 380" className="w-full" role="img" aria-label={`${items[selected]!.name}: safeguard ${selected + 1} of ${items.length} around the customer`}>
        <text key={`name-${selected}`} x="240" y="36" textAnchor="middle" fill="var(--accent)" fontSize="20" fontWeight="500" className="animate-sale-in motion-reduce:animate-none">
          {items[selected]!.name}
        </text>
        <text x="240" y="62" textAnchor="middle" fill="var(--ink-subtle)" fontSize="14" style={{ fontFamily: "var(--font-plex-mono)" }}>
          {selected + 1} / {items.length}
        </text>
        <path d={`M28 ${CENTER.y}H452M96 140L384 324M320 128L160 336`} fill="none" stroke="var(--line)" />
        {orbits.map((ring, index) => (
          <ellipse
            key={ring.rx}
            cx={CENTER.x}
            cy={CENTER.y}
            rx={ring.rx}
            ry={ring.ry}
            fill="none"
            style={{
              stroke: index === selected ? "var(--accent)" : "var(--line-control)",
              strokeOpacity: index === selected ? 1 : 0.3,
              strokeWidth: index === selected ? 2 : 1,
            }}
            className={`cursor-pointer ${MOTION}`}
            onClick={() => setSelected(index)}
          />
        ))}
        <line
          x1="240"
          y1="0"
          x2="240"
          y2="1"
          stroke="var(--accent)"
          vectorEffect="non-scaling-stroke"
          style={{ transform: `translateY(${PIN_TOP}px) scaleY(${CENTER.y - orbit.ry - PIN_TOP})` }}
          className={MOTION}
        />
        <circle cx="240" cy="0" r="5" fill="var(--accent)" style={{ transform: `translateY(${CENTER.y - orbit.ry}px)` }} className={MOTION} />
        <rect x="167" y={CENTER.y - 17} width="146" height="34" rx="17" fill="var(--surface)" />
        <text x="240" y={CENTER.y + 7} textAnchor="middle" fill="var(--ink)" fontSize="20" fontWeight="500">
          The customer
        </text>
      </svg>
    </div>
  );
}
