import type { ReactNode } from "react";

export function IllustrationSurface({ children, className = "", label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <div role={label ? "group" : undefined} aria-label={label} className={`relative isolate overflow-hidden bg-surface ${className}`}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-60"
        style={{
          backgroundImage: "linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px)",
          backgroundSize: "calc(8 * var(--space-1)) calc(8 * var(--space-1))",
          maskImage: "radial-gradient(ellipse at center, black 10%, transparent 75%)",
        }}
      />
      {children}
    </div>
  );
}
