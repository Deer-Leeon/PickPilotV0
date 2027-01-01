/**
 * Serves the phone-test production build on port 3220 from the saved JSON,
 * even when this machine has Supabase keys. SIGINT/SIGTERM stop Next so
 * Stop, Ctrl-C, and a timed-out run free the port.
 */
import { spawn } from "node:child_process";

const PORT = process.env.PORT || "3220";
process.env.PORT = PORT;
process.env.PHONE_SAVED_FILES = "1";

let shuttingDown = false;

const child = spawn("npm", ["run", "start"], {
  stdio: "inherit",
  env: process.env,
});

function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  child.kill(signal);
  const timer = setTimeout(() => child.kill("SIGKILL"), 4000);
  timer.unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

child.on("error", (error) => {
  console.error(error);
  process.exit(1);
});
child.on("exit", (code) => process.exit(shuttingDown ? 0 : (code ?? 1)));
