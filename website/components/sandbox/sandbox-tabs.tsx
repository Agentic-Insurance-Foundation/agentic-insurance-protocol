"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export interface SandboxTab {
  id: string;
  label: string;
  panel: ReactNode;
}

export function SandboxTabs({ tabs }: { tabs: SandboxTab[] }) {
  const [active, setActive] = useState(tabs[0]?.id);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    function fromHash() {
      const id = window.location.hash.slice(1);
      if (tabs.some((tab) => tab.id === id)) setActive(id);
    }
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [tabs]);

  function open(id: string) {
    setActive(id);
    window.history.replaceState(null, "", id === tabs[0]?.id ? window.location.pathname : `#${id}`);
  }

  function onKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const move = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!move) return;
    event.preventDefault();
    const next = (index + move + tabs.length) % tabs.length;
    const tab = tabs[next];
    if (!tab) return;
    open(tab.id);
    buttons.current[next]?.focus();
  }

  return (
    <div className="grid min-w-0 gap-8">
      <div className="flex gap-8 overflow-x-auto border-b max-sm:gap-6" role="tablist" aria-label="Ways to run the sale">
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            ref={(element) => {
              buttons.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={tab.id === active}
            aria-controls={`panel-${tab.id}`}
            tabIndex={tab.id === active ? 0 : -1}
            className="-mb-px flex-none cursor-pointer border-b-2 border-transparent pb-3 text-15/5 font-medium whitespace-nowrap text-ink-muted hover:text-ink aria-selected:border-ink aria-selected:text-ink"
            onClick={() => open(tab.id)}
            onKeyDown={(event) => onKey(event, index)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div key={tab.id} className="min-w-0" role="tabpanel" id={`panel-${tab.id}`} aria-labelledby={`tab-${tab.id}`} hidden={tab.id !== active}>
          {tab.panel}
        </div>
      ))}
    </div>
  );
}
