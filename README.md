# Latinos in Tech Collective workspace

The private workspace for the four E-Board members: people, introductions, organizations, events, volunteers,
budgets, sponsors and decisions.

The public site is separate. It lives in `latinos-in-tech-collective.github.io` and nothing here changes it.

## Run it on your computer

You need Node 22.13 or later. There is nothing to install.

```bash
LITC_LOCAL=1 LITC_SETUP_CODE=choose-a-long-code npm start
```

Open http://localhost:3000, choose "First time here? Set your password", and enter that code. The workspace starts empty.

To explore with made-up records instead, run `npm run demo`. The demo has no sign-in and saves nothing.

## Put it online

**GitHub Pages cannot run this.** Pages only serves files, and this needs a server with a private database. Turn Pages
off for this repository if it is on. Any host that runs a Node app or a Docker image and gives it a **persistent disk** will do.

1. Deploy this repository. The start command is `npm start`, or use the `Dockerfile`.
2. Attach a persistent disk and point `LITC_DB` at it. Without one, each deploy erases everything.
3. Set `LITC_SETUP_CODE` to a long random code and give it privately to the other three.
4. Use the host's HTTPS address. Sign-in needs HTTPS.
5. Once all four have set a password, remove `LITC_SETUP_CODE`.

| Setting | What it does |
| --- | --- |
| `LITC_DB` | Where the database file goes. Default: `data/workspace.db` |
| `LITC_SETUP_CODE` | Lets a member without a password set one. At least 12 characters. Unset turns setup off |
| `LITC_TRUST_PROXY=1` | Set this when the host puts a proxy in front, as most do, so sign-in limits count each visitor separately |
| `LITC_LOCAL=1` | Local use only: allows sign-in without HTTPS and answers only on this computer |
| `PORT`, `HOST` | Where to listen. Default: port 3000 |

Run one copy of the server at a time. The database is a single file.

## Everyday jobs

- **Reset a password:** `npm run set-password -- maria` on the server.
- **Back up:** "Download a backup" at the bottom of every page saves the records as JSON. For a full copy that can be
  put straight back, use the host's disk snapshots, or stop the server and copy the database file.
- **Bring in a Luma guest list:** in Luma, export the guests as CSV. Then use Add and import, and choose the event.
- **Change a list, a package price or a form:** edit `web/config.js`.

## Privacy

This repository is public. The database holds people's personal information, so never commit it: `.gitignore` skips
`data/` and `*.db`. Exported backups hold the same information. All four members can read and change every record.

The server keeps the earlier version of every changed record in its `history` table. Deleting something in the workspace
does not remove it from there.

## Not built yet

- The public site's forms still go to their own Google Sheet. Until they are connected, use "Log a form".
- Luma has no automatic sync. Import a CSV after each event.
- Event leads have no accounts.
- There is no screen to enter survey results or monthly hours, and no one-step way to erase a person.
- Nothing here sends email.

## How it works

```
server/   sign-in, the record API and the database (Node's built-in SQLite, no dependencies)
web/      the frontend: boot.js loads and saves, app.js draws the screens, config.js holds the fixed lists
test/     npm test runs the server tests; test/browser.js clicks through every screen
```

`app.js` edits records in memory. After each interaction `boot.js` sends the ones that changed. Each record carries a
revision number, so if two people edit the same one, the second is told and sees the first person's version.
