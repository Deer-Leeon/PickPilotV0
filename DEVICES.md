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

Nothing the app needs to boot is left out of git. `node_modules`, `.next`, `.studio-files` and `.studio-files-cbb` (made by `npm run build`), and the phone tests' `test-results/` and `playwright-report/` are created by the commands above. Do not copy them between machines.

`.env` at the repo root holds `BALLDONTLIE_API_KEY` and `ODDS_API_KEY` for the vendor pull scripts. The live NBA site also needs `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_DB_PASSWORD` in that same file. The service role key and the database password stay secret. Git ignores `.env`, and the shared drive copy is what both machines use. A GitHub clone will not include it. Never commit that file.

After the keys are in `.env`, apply the schema and seed once:

```bash
node --experimental-strip-types scripts/apply-supabase.mts
node --experimental-strip-types scripts/seed-supabase.mts
```

## Keeping the scores current

`scripts/keep-current.mts` is the always-on pull. It reads the rate limit from each Ball Don't Lie response and uses the full allowance. It writes the saved JSON, then publishes the changed small files the pages read, and separately copies changed rows into the tables. What it already published and synced is kept beside those files (`studio-publish.json`, `table-sync.json.gz`), and when each price was last confirmed is in `checked.json`, which fills again by itself.

Only the holder of the `updater_lock` row in Supabase may publish or copy tables. The holder renews that row every round. A second copy exits. After three minutes without a renewal, another copy may take the lock.

`PICKPILOT_DATA` names the folder that holds `nba/`, `cbb/`, `balldontlie/` and `cbb-vendor/`. Without it, the saved files stay in `Website/src/data/fixtures/nba` and `Website/src/data/fixtures/cbb`, and the updater's own files in `vendor-samples`. The process lock file is in the temporary folder, not in that data folder, so a restart is not blocked by an old process number. If the updater makes no successful request and finishes no round for 10 minutes, it exits and the service starts it again. An empty data folder is filled from the full save in Supabase.

The BallDontLie key is read from the environment first, then from `.env`.

While this Mac still runs the updater, load it once with the disk mounted:

```bash
node --experimental-strip-types scripts/install-keep-current.mts
```

The launch agent restarts it after a reboot, and again if it crashes. A clean stop stays stopped. Logs go to `~/Library/Logs/pickpilot-keep-current.log`. Stop it with `launchctl bootout gui/$UID/com.pickpilot.keep-current`, and remove `~/Library/LaunchAgents/com.pickpilot.keep-current.plist` or the next login starts it again.

macOS will not let that login job read this external disk until the node binary is allowed to. If the log says so, open System Settings → Privacy & Security → Full Disk Access, add the node binary printed in the log, and run the installer again. Until that is allowed, start the same script from Terminal so the scores still move.

After the updater runs on Railway, this Mac copies the current NBA save, and the gallery's play-by-play, with:

```bash
node --experimental-strip-types --import ./Website/scripts/node-ts.mjs scripts/download-current.mts
```

That command also reads the college snapshot. It writes college files only when `PICKPILOT_DATA` is set, so the repo seed stays put. College is kept current on Railway and saved in Supabase. The Mac does not pull BallDontLie, ESPN or the Odds API for college.

## Railway

The updater service is the only thing on Railway, in the project `bountiful-charisma`. The site stays on Vercel and the data stays in Supabase. `.railway/railway.ts` is the service: one copy in US East, restarted whenever it stops, built from the `Dockerfile` at the repo root with Node 26.12.0. A 10 GB volume mounted at `/data` holds the save, with a daily backup. The full save in Supabase is the other copy. A new deploy starts only when the Dockerfile, `scripts/`, `supabase/`, the website scripts, `Website/src/data/**/*.ts`, or the website package files change.

Set these on the service, and nowhere in git: `BALLDONTLIE_API_KEY`, `ODDS_API_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. The database password is not needed. A missing `ODDS_API_KEY` skips the college prop pull, and those pages stay on the box-score log. `PICKPILOT_DATA` is `/data`. `PICKPILOT_PUBLISH=0` lets a rehearsal fetch and save without publishing; leave it unset when the service is the one updater.

Redeploy only when `Dockerfile`, `scripts/`, `Website/src/data/`, `Website/scripts/publish-studio-files.mts`, `Website/scripts/publish-cbb.mts`, `Website/scripts/sync-supabase.mts`, `Website/package.json` or `supabase/` change. After a new version, the updater rebuilds every night's files. After the college save is on `main`, the updater fills `/data/cbb` and publishes `cbb-read`.

Install the command-line tool with `brew install railway`. `railway login` opens the browser.

## Keep this file current

When a change needs a tool, a login, a secret, an ignored file, or a step before `npm install` and `npm run dev` work on a new clone, add that step here in the same change. A new npm dependency does not belong here: the lockfile already carries it.
