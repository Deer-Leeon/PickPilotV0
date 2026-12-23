import path from "node:path";
import type { Page } from "@playwright/test";
import type { PhoneCase } from "./cases";
import { RECORDING } from "./knownIssues";

const PAGE_CHECK = path.join(__dirname, "../../scripts/page-check.js");

interface PageCheckHere {
  open(entry: object): Promise<string[]>;
  audit(): Promise<string[]>;
}

declare global {
  interface Window {
    pageCheck: { here: PageCheckHere };
  }
}

export interface PhoneAudit {
  /** What the page check found, or the one setup problem that stopped it. */
  issues: string[];
  /** The screen once the case is open, before the tap check scrolls anything. Empty when setup failed. */
  screenshot: Buffer;
}

interface OpenOptions {
  /** Room for a home indicator, in px, through the `--safe-bottom` hook that `pb-safe` reads. */
  safeBottom?: number;
}

/**
 * Loads the case, waits until it has hydrated and settled, and opens what it
 * asks for (a sheet, a menu), with motion switched off. Returns the setup
 * problem, if any.
 */
export async function openCase(page: Page, phoneCase: PhoneCase, { safeBottom }: OpenOptions = {}): Promise<string[]> {
  await page.goto(phoneCase.path, { waitUntil: "domcontentloaded" });
  if (safeBottom !== undefined) await page.addStyleTag({ content: `html { --safe-bottom: ${safeBottom}px; }` });
  await page.addScriptTag({ path: PAGE_CHECK });
  return page.evaluate((entry) => window.pageCheck.here.open({ ...entry, phone: true }), phoneCase);
}

/** Opens the case in this phone-sized page and runs the page check on it in phone mode. */
export async function auditPage(page: Page, phoneCase: PhoneCase): Promise<PhoneAudit> {
  const setup = await openCase(page, phoneCase);
  if (setup.length) return { issues: setup, screenshot: Buffer.alloc(0) };
  const screenshot = RECORDING ? await page.screenshot({ type: "jpeg", quality: 75, scale: "css" }) : Buffer.alloc(0);
  const issues = await page.evaluate(() => window.pageCheck.here.audit());
  return { issues, screenshot };
}
