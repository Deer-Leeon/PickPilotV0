# One copy, two devices

> Sync check (2026-12-05): if you can read this line from the other device, the shared folder is live.
>
> Reply from this MacBook (2026-12-05, 9:38 PM): I read that line. The shared folder is live on this side.

The project lives in one folder on the Mac reached as `home`:

`/Volumes/External 2TB Drive Leon/Repos/PickPilot/PickPilotV0`

That disk has to be mounted. The home Mac opens the folder directly. This MacBook opens the same folder over SSH (`ssh home` in `~/.ssh/config`). Work in that folder from one device at a time. Uncommitted work is already there when you switch. GitHub is the backup: commit and push when you want the history saved.

A different laptop can connect only after its public key is in `~/.ssh/authorized_keys` on `home`. Right now the key that can connect is this MacBook.

## Start it

On `home`, Node is Homebrew's (`node -v` should be 20.9 or newer). A terminal needs Homebrew on its PATH. `~/.zprofile` and `~/.zshenv` load it with `eval "$(/opt/homebrew/bin/brew shellenv)"`.

```bash
cd Website
npm install
npm run dev        # http://localhost:3000
```

The website reads Supabase when the keys below are present. Without them it reads the saved vendor files in the repo, which is enough for `npm run dev`. `npm run verify` and the phone tests always read those saved files, even when the keys are present, and they do not load logos or headshots from `cdn.nba.com`. A normal visit still loads those pictures from the internet. The Playwright phone run is capped at five minutes.

`npm run dev` on `home` serves localhost on `home`. From the MacBook, use Cursor's port forwarding, or open the site on the home Mac.

The phone tests (`npm run test:phone`) also need Playwright's browsers, once per machine. They are kept outside the repo, in `~/Library/Caches/ms-playwright`:

```bash
cd Website
npx playwright install chromium webkit
```

## Pushing to GitHub

`home` pushes over SSH with a deploy key for this repo alone: `~/.ssh/github_pickpilot`, which `~/.ssh/config` uses for `github.com`. The remote is `git@github.com:Deer-Leeon/PickPilotV0.git`. The key is in the repo's **Settings → Deploy keys** as `home`, with write access. It does not depend on the keychain, so an agent's shell can push too. A deploy key works for one machine, so another machine makes its own:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/github_pickpilot -N "" -C "<machine> PickPilotV0 deploy key"
printf 'Host github.com\n  User git\n  IdentityFile ~/.ssh/github_pickpilot\n  IdentitiesOnly yes\n' >> ~/.ssh/config
cat ~/.ssh/github_pickpilot.pub   # add on GitHub with "Allow write access"
ssh -T git@github.com             # "Hi Deer-Leeon/PickPilotV0!"
```

## A clone is not enough to publish

Pushing to GitHub does not deploy: Vercel is not connected to the repo. The live site is whatever was last deployed from a machine that is linked. To set one up, once per machine:

```bash
npm i -g vercel    # installed on home
vercel login
cd Website
vercel link        # choose the existing PickPilot project
```

`vercel link` writes `Website/.vercel`, which is gitignored, so each machine links itself. Then deploy from `Website/` with `vercel --prod`.

## Not in git

Nothing the app needs to boot is left out of git. `node_modules`, `.next`, `.studio-files` (made by `npm run build`), and the phone tests' `test-results/` and `playwright-report/` are created by the commands above. Do not copy them between machines.

`.env` at the repo root holds `BALLDONTLIE_API_KEY` and `ODDS_API_KEY` for the vendor pull scripts. The live NBA site also needs `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_DB_PASSWORD` in that same file. The service role key and the database password stay secret. Git ignores `.env`, and the shared drive copy is what both machines use. A GitHub clone will not include it. Never commit that file.

After the keys are in `.env`, apply the schema and seed once:

```bash
node --experimental-strip-types scripts/apply-supabase.mts
node --experimental-strip-types scripts/seed-supabase.mts
```

## Keeping the scores current

`scripts/keep-current.mts` is the always-on pull. It reads the rate limit from each Ball Don't Lie response and uses the full allowance. It still writes the local JSON files. When the Supabase keys are in `.env`, it then publishes the changed small files the pages read, which is what lets an open page refresh without a redeploy, and separately copies changed rows into the tables. What it already published and synced is kept in `vendor-samples/balldontlie/` (`studio-publish.json`, `table-sync.json.gz`), and when each price was last confirmed is in `checked.json` there, which fills again by itself. Without the first two files the next run publishes everything again, so only one machine should run this. Scores and tonight's props are asked for first, then tonight's odds, injuries and the next night's odds as they fall due, then everything else. On 5 requests a minute tonight's odds are at most about 5 minutes old, injuries 10 and props 12; the log's `Oldest tonight` says how old. Load it once on the machine that stays on with this disk mounted:

```bash
node --experimental-strip-types scripts/install-keep-current.mts
```

The launch agent restarts it after a reboot, and again if it crashes. A clean stop stays stopped. Logs go to `~/Library/Logs/pickpilot-keep-current.log`. The first line is `start`, then `Keeping the files current`. Stop it with `launchctl bootout gui/$UID/com.pickpilot.keep-current`.

macOS will not let that login job read this external disk until the node binary is allowed to. If the log says so, open System Settings → Privacy & Security → Full Disk Access, add the node binary printed in the log, and run the installer again. Until that is allowed, start the same script from Terminal so the scores still move.

## Keep this file current

When a change needs a tool, a login, a secret, an ignored file, or a step before `npm install` and `npm run dev` work on a new clone, add that step here in the same change. A new npm dependency does not belong here: the lockfile already carries it.
