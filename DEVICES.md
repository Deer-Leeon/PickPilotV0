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

There is no env file and no database. The games and research are the saved vendor files in the repo. Team logos and player photos load from `cdn.nba.com`, so the machine needs the internet for those pictures. The pages themselves do not.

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

Nothing the app needs to boot is left out of git. `node_modules`, `.next`, and the phone tests' `test-results/` and `playwright-report/` are created by the commands above. Do not copy them between machines.

`.env` at the repo root holds `BALLDONTLIE_API_KEY` and `ODDS_API_KEY`. The website does not read it; the vendor pull scripts do. Git ignores `.env`, and the shared drive copy is what both machines use. A GitHub clone will not include it. Never commit that file.

## Keep this file current

When a change needs a tool, a login, a secret, an ignored file, or a step before `npm install` and `npm run dev` work on a new clone, add that step here in the same change. A new npm dependency does not belong here: the lockfile already carries it.
