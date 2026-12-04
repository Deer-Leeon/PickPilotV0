/**
 * Kept out of the client store's module so a server layout can inline the
 * script as a string.
 */

/** Where the side panel's view is saved in the browser. */
export const PANEL_STORAGE_KEY = "pickpilot.panel";

/** Set on `<html>` while the docked panel is open. CSS keys the docked width to it. */
export const PANEL_ATTRIBUTE = "data-panel";

/**
 * Runs before the first paint: reads the saved view and marks the page, so a
 * panel the user left open is already docked when the server HTML appears.
 */
export const PANEL_BOOT_SCRIPT = `try{var s=JSON.parse(localStorage.getItem(${JSON.stringify(PANEL_STORAGE_KEY)})||"null");var v=s&&s.state&&s.state.view;if(v==="standOuts"||v==="slip")document.documentElement.setAttribute(${JSON.stringify(PANEL_ATTRIBUTE)},v)}catch(e){}`;
