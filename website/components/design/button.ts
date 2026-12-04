export function button({ primary = false } = {}) {
  return [
    "inline-flex cursor-pointer items-center gap-2 rounded-md border font-medium no-underline transition-[background-color,border-color] duration-150 ease-out",
    primary ? "design-primary border-accent bg-accent text-canvas" : "border-transparent bg-surface text-ink hover:bg-line",
    "px-3 py-2 text-15/5",
  ].join(" ");
}
