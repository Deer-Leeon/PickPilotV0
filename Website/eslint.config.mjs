import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * Class names that bypass the theme: a raw colour (hex, white or black,
 * a Tailwind palette colour, or rgb() inside an arbitrary value), a pixel or
 * Tailwind font size, or a hand-set letter spacing. Classic and Studio take
 * all of them from their theme scope in globals.css. SVG attributes such as
 * fill="#…" are not class names and pass.
 */
const THEME_BYPASS = [
  { pattern: String.raw`-\[#[0-9a-fA-F]`, message: "Use a colour token (bg-card, text-fg-muted…) instead of a raw hex class." },
  {
    pattern: String.raw`(^|\s|:)(bg|text|border(-[trblxy])?|from|via|to|ring|fill|stroke|shadow|outline|divide)-(white|black)\b`,
    message: "Use a colour token (text-fg, bg-highlight, bg-control, bg-scrim…) instead of white or black.",
  },
  {
    pattern: String.raw`(^|\s|:)[a-z-]+-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|pink|rose)-\d{2,3}\b`,
    message: "Use a colour token (bg-good, text-bad-fg, bg-away…) instead of a Tailwind palette colour.",
  },
  { pattern: String.raw`-\[[^\]]*(rgb|hsl)a?\(`, message: "Use a colour or shadow token instead of rgb() in an arbitrary value." },
  { pattern: String.raw`(^|\s|:)text-\[\d+(\.\d+)?px\]`, message: "Use a type-scale step (text-caption, text-label, text-body…) instead of text-[Npx]." },
  {
    pattern: String.raw`(^|\s|:)text-(xs|sm|base|lg|[2-9]?xl)\b`,
    message: "Use a type-scale step (text-caption, text-label, text-body…) instead of a Tailwind font size.",
  },
  { pattern: String.raw`tracking-\[[^\]]*em\]`, message: "Labels use normal letter spacing; display headlines take theirs from the shared styles." },
];

const themeBypassRules = THEME_BYPASS.flatMap(({ pattern, message }) => [
  { selector: `Literal[value=/${pattern}/]`, message },
  { selector: `TemplateElement[value.raw=/${pattern}/]`, message },
]);

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: [
      "src/features/{studio,games,game-detail,player-research,leaders,broadcast}/**/*.{ts,tsx}",
      "src/components/{shell,research}/**/*.{ts,tsx}",
      "src/app/\\[league\\]/\\(studio\\)/**/*.{ts,tsx}",
      "src/app/\\[league\\]/\\(app\\)/**/*.{ts,tsx}",
      "src/app/\\[league\\]/\\(broadcast\\)/**/*.{ts,tsx}",
    ],
    rules: {
      "no-restricted-syntax": ["error", ...themeBypassRules],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
