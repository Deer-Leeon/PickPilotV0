import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "PickPilot — NBA Statistical Research",
    template: "%s · PickPilot",
  },
  description:
    "Research tonight's games, lines and player props with hit rates, matchup filters and a research slip.",
};

export const viewport: Viewport = {
  themeColor: "#09090b",
  colorScheme: "dark",
  viewportFit: "cover",
  // The on-screen keyboard shrinks the page (Android), so a full-height frame and its sheets end above it.
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Classic's and Studio's boot script marks the open side panel on <html> before React hydrates.
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`} suppressHydrationWarning>
      <body>
        {/* nuqs keeps page state (stat, sample, filters, tabs) in the URL. */}
        <NuqsAdapter>{children}</NuqsAdapter>
      </body>
    </html>
  );
}
