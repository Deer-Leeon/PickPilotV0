/**
 * Loads the always-on Ball Don't Lie pull for this machine.
 *
 *   node --experimental-strip-types scripts/install-keep-current.mts
 */
import { mkdirSync, writeFileSync, chmodSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const node = process.execPath;
const home = process.env.HOME ?? "";
const uid = process.getuid?.();
if (uid === undefined) throw new Error("This installer is for macOS.");
const support = resolve(home, "Library/Application Support/PickPilot");
const wrapper = resolve(support, "keep-current.sh");
const plistPath = resolve(home, "Library/LaunchAgents/com.pickpilot.keep-current.plist");
const readyFile = resolve(support, "keep-current.ready");
const logDir = resolve(home, "Library/Logs");
const log = resolve(logDir, "pickpilot-keep-current.log");
const errors = resolve(logDir, "pickpilot-keep-current.err.log");

mkdirSync(support, { recursive: true });
writeFileSync(
  wrapper,
  `#!/bin/zsh
echo "start $(date -u +%Y-%m-%dT%H:%M:%SZ)"
cd ${JSON.stringify(home)} || exit 1
${JSON.stringify(node)} --experimental-strip-types --import ${JSON.stringify(resolve(root, "Website/scripts/node-ts.mjs"))} ${JSON.stringify(resolve(root, "scripts/keep-current.mts"))} &
child=$!
trap 'kill -TERM $child 2>/dev/null; exit 0' TERM INT
for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do
  if ! kill -0 $child 2>/dev/null; then
    wait $child
    exit $?
  fi
  if [ -f ${JSON.stringify(readyFile)} ] && [ "$(cat ${JSON.stringify(readyFile)})" = "$child" ]; then
    wait $child
    exit $?
  fi
  sleep 1
done
echo "macOS is not letting this login job read the external disk. In System Settings, Privacy and Security, Full Disk Access, add ${node} and run the installer again."
kill -TERM $child 2>/dev/null
exit 1
`,
);
chmodSync(wrapper, 0o755);

const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>com.pickpilot.keep-current</string>
  <key>ProgramArguments</key>
  <array>
    <string>${wrapper}</string>
  </array>
  <key>WorkingDirectory</key>
  <string>${home}</string>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <dict>
    <key>SuccessfulExit</key>
    <false/>
  </dict>
  <key>ThrottleInterval</key>
  <integer>30</integer>
  <key>StandardOutPath</key>
  <string>${log}</string>
  <key>StandardErrorPath</key>
  <string>${errors}</string>
</dict>
</plist>
`;

writeFileSync(plistPath, plist);
const domain = `gui/${uid}`;
try {
  execFileSync("launchctl", ["bootout", domain, plistPath], { stdio: "ignore" });
} catch {
  /* it was not loaded */
}
execFileSync("launchctl", ["bootstrap", domain, plistPath], { stdio: "inherit" });
console.log(`Loaded com.pickpilot.keep-current. Log: ${log}`);
