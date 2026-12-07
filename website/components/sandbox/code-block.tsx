"use client";

import { useState } from "react";

export function CodeBlock({ title, code, wrap = false }: { title: string; code: string; wrap?: boolean }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="min-w-0 overflow-hidden rounded-md border">
      <div className="flex items-center justify-between gap-3 border-b bg-surface py-1.5 pr-1.5 pl-4">
        <p className="text-13 font-medium text-ink-muted">{title}</p>
        <button
          type="button"
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm px-2 py-1 text-13 font-medium text-ink-muted transition-colors duration-150 hover:bg-line hover:text-ink"
          onClick={() => void copy()}
          aria-label={`Copy ${title}`}
        >
          <svg className="size-3.5 fill-none stroke-current stroke-2" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {copied ? (
              <path d="m5 12 5 5 9-10" />
            ) : (
              <>
                <rect x="9" y="9" width="12" height="12" rx="2" />
                <path d="M5 15V5a2 2 0 0 1 2-2h10" />
              </>
            )}
          </svg>
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className={`px-4 py-3 font-mono text-13/5.5 ${wrap ? "break-words whitespace-pre-wrap" : "overflow-x-auto"}`}>{code}</pre>
    </div>
  );
}
