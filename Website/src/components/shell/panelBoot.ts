/**
 * Kept out of the client store's module so a server layout can inline the
 * script as a string.
 */

/** Where the side panel's view is saved in the browser. */
export const PANEL_STORAGE_KEY = "pickpilot.panel";

/** Saved copies older than this opened nothing. They open Stand Outs once. */
export const PANEL_STORAGE_VERSION = 2;

/** Set on `<html>` while the docked panel is open. */
export const PANEL_ATTRIBUTE = "data-panel";

export type BootPanelView = "standOuts" | "slip";

interface SavedPanel {
  state?: { view?: unknown };
  version?: number;
}

/**
 * The docked panel before paint. A first visit, and a save from before Stand
 * Outs became the default, opens Stand Outs. A later close stays closed, and
 * a saved slip stays the slip.
 */
export function panelViewOnBoot(saved: SavedPanel | null): BootPanelView | null {
  const view = saved?.state?.view;
  const chosen = saved && (saved.version ?? 0) >= PANEL_STORAGE_VERSION ? view : view === "slip" ? "slip" : "standOuts";
  return chosen === "standOuts" || chosen === "slip" ? chosen : null;
}

/**
 * Runs before the first paint: reads the saved view and marks the page, so a
 * panel that should be open is already marked when the server HTML appears.
 * The same rules as `panelViewOnBoot`.
 */
export const PANEL_BOOT_SCRIPT = `try{var s=JSON.parse(localStorage.getItem(${JSON.stringify(PANEL_STORAGE_KEY)})||"null");var v=s&&s.state?s.state.view:null;if(!s||s.version<${PANEL_STORAGE_VERSION})v=v==="slip"?"slip":"standOuts";if(v==="standOuts"||v==="slip")document.documentElement.setAttribute(${JSON.stringify(PANEL_ATTRIBUTE)},v)}catch(e){}`;
