import type { ReactNode } from "react";

const halves = "grid grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-16 max-lg:grid-cols-1 max-lg:gap-12";

export const heroTitle = "mt-4 mb-6 text-display max-sm:text-[36px]/[42px]";

export const lede = "mb-8 max-w-[36rem] text-body-lg text-ink-muted";

export const actions = "flex flex-wrap gap-3";

export function columns(count: 2 | 3) {
  return `grid gap-8 max-lg:grid-cols-1 max-lg:gap-6 ${count === 2 ? "grid-cols-2" : "grid-cols-3"}`;
}

export const column = "grid content-start gap-3 border-t border-ink pt-6";

export function Hero({ aside, children }: { aside: ReactNode; children: ReactNode }) {
  return (
    <section className="border-b py-24 max-lg:py-16">
      <div className={`wrap items-center ${halves}`}>
        <div>{children}</div>
        {aside}
      </div>
    </section>
  );
}

export function Section({ id, band = false, split = false, children }: { id: string; band?: boolean; split?: boolean; children: ReactNode }) {
  return (
    <section id={id} className={`border-b pt-16 pb-24 max-sm:pt-12 max-sm:pb-16 ${band ? "bg-surface" : ""}`}>
      <div className={split ? `wrap items-start ${halves}` : "wrap"}>{children}</div>
    </section>
  );
}

export function SectionHead({
  title,
  split = false,
  action,
  children,
}: {
  title: ReactNode;
  split?: boolean;
  action?: ReactNode;
  children?: ReactNode;
}) {
  const space = split ? "" : "mb-12";
  const head = (
    <header className={`grid max-w-measure gap-3 text-17 text-ink-muted ${action ? "" : space}`}>
      <h2 className="text-title-2 text-ink">{title}</h2>
      {children}
    </header>
  );
  if (!action) return head;
  return (
    <div className={`flex items-start justify-between gap-6 max-sm:flex-col ${space}`}>
      {head}
      <div className="flex-none">{action}</div>
    </div>
  );
}
