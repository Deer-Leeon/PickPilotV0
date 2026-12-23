/**
 * Production build for the phone tests. Reads the saved JSON even when this
 * machine has Supabase keys. Skips the build when a server is already on 3220
 * and this is not a fresh verify.
 */
import { spawn } from "node:child_process";
import net from "node:net";

const PORT = 3220;

function portInUse(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host: "127.0.0.1" });
    socket.once("connect", () => {
      socket.end();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
}

if (!process.env.PHONE_FRESH_BUILD && (await portInUse(PORT))) {
  process.exit(0);
}

process.env.PHONE_SAVED_FILES = "1";

const child = spawn("npm", ["run", "build"], {
  stdio: "inherit",
  env: process.env,
});

const code = await new Promise((resolve, reject) => {
  child.on("error", reject);
  child.on("exit", (exitCode, signal) => resolve(signal ? 1 : (exitCode ?? 1)));
});
process.exit(code);
