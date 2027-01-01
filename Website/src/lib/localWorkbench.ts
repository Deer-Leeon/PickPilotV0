/** The port `npm run dev` and a local `npm run start` listen on. */
export const LOCAL_PORT = "3002";

/**
 * The mockups page and its header control. True only for the local server:
 * port 3002 on localhost, loopback, or a private IPv4 address. A public host,
 * a missing port, and any other port are false, so the live site and the
 * phone suite (port 3220) never see it.
 */
export function localWorkbench(host: string | null): boolean {
  const parsed = host ? splitHost(host.trim()) : null;
  if (!parsed || parsed.port !== LOCAL_PORT) return false;
  const name = parsed.hostname.toLowerCase();
  return name === "localhost" || name === "127.0.0.1" || name === "::1" || isPrivateIPv4(name);
}

function splitHost(host: string): { hostname: string; port: string } | null {
  if (host.startsWith("[")) {
    const end = host.indexOf("]");
    if (end <= 1) return null;
    const rest = host.slice(end + 1);
    if (!rest.startsWith(":")) return null;
    return { hostname: host.slice(1, end), port: rest.slice(1) };
  }
  const colon = host.lastIndexOf(":");
  if (colon <= 0 || host.indexOf(":") !== colon) return null;
  return { hostname: host.slice(0, colon), port: host.slice(colon + 1) };
}

/** 10.0.0.0/8, 172.16.0.0/12, and 192.168.0.0/16. */
function isPrivateIPv4(hostname: string): boolean {
  const parts = hostname.split(".");
  if (parts.length !== 4) return false;
  const nums = parts.map((part) => (/^\d{1,3}$/.test(part) ? Number(part) : Number.NaN));
  if (nums.some((num) => !Number.isInteger(num) || num < 0 || num > 255)) return false;
  const [first, second] = nums;
  if (first === 10) return true;
  if (first === 172 && second >= 16 && second <= 31) return true;
  return first === 192 && second === 168;
}
