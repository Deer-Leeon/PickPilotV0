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

There is no env file and no database. The games and research are mock data in the repo. Team logos and player photos load from `cdn.nba.com`, so the machine needs the internet for those pictures. The pages themselves do not.

`npm run dev` on `home` serves localhost on `home`. From the MacBook, use Cursor's port forwarding, or open the site on the home Mac.

## A clone is not enough to publish

Deploy from `Website/` after the Vercel CLI is logged in and the folder is linked to the existing PickPilot project. `.vercel` is gitignored, and the CLI is not installed on `home` yet. The live site is whatever was last deployed from a machine that was linked.

## Not in git

These stay on the machine where they were made until someone commits them on purpose:

- `docs/PickPilot_Phase1_Revised.pdf`, the revised Phase 1 quote
- `docs/history/`, the design screenshots

`node_modules` and `.next` are created by the commands above. Do not copy them between machines.

## Keep this file current

When a change needs a tool, a login, a secret, an ignored file, or a step before `npm install` and `npm run dev` work on a new clone, add that step here in the same change. A new npm dependency does not belong here: the lockfile already carries it.
