import type { ReactNode } from "react";
import { Barlow_Condensed, Space_Grotesk } from "next/font/google";
import { DEFAULT_LEAGUE } from "@/lib/routes";

const studioDisplay = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-studio-display",
  display: "swap",
});

const studioSans = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-studio-sans",
  display: "swap",
});

/** Leagues built ahead of time. The original app and the broadcast declare the same list. */
export function generateStaticParams() {
  return [{ league: DEFAULT_LEAGUE }];
}

/** The studio fills the viewport with its own shell and its own type. The other pages keep theirs. */
export default function StudioLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${studioDisplay.variable} ${studioSans.variable} h-dvh overflow-hidden bg-[#0D1017] font-[family-name:var(--font-studio-sans)] text-warm`}>
      {children}
    </div>
  );
}
