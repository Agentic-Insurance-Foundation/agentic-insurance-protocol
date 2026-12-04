import localFont from "next/font/local";
import type { CSSProperties, ReactNode } from "react";
import { readRepoFile } from "@/lib/repo-files";
import "./design.css";

const ronzino = localFont({
  src: [
    { path: "./fonts/Ronzino-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Ronzino-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/Ronzino-Bold.woff2", weight: "700", style: "normal" },
    { path: "./fonts/Ronzino-Oblique.woff2", weight: "400", style: "italic" },
    { path: "./fonts/Ronzino-MediumOblique.woff2", weight: "500", style: "italic" },
    { path: "./fonts/Ronzino-BoldOblique.woff2", weight: "700", style: "italic" },
  ],
  variable: "--font-ronzino",
  display: "swap",
});
const css = readRepoFile("website/app/design/reference-tokens.css");
const tokens = Object.fromEntries([...css.matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)].map((match) => [match[1], match[2]?.trim()])) as CSSProperties;

export default function DesignLayout({ children }: { children: ReactNode }) {
  return <div className={ronzino.variable} style={tokens}>{children}</div>;
}
