# Latinos in Tech Collective workspace

The internal workspace for the E-Board: people, introductions, organizations, events, volunteers, budgets, sponsors and
decisions. Plain HTML, CSS and JavaScript with no build step, so GitHub Pages can serve it.

**It runs on dummy data for now.** Every person and organization in it is made up, apart from the four E-Board names.
You can click through and change anything, but nothing is saved: reloading the page puts it back.

The public site is separate, in `latinos-in-tech-collective.github.io`.

## Turn on GitHub Pages

1. In GitHub, open Settings, then Pages.
2. Set the source to "Deploy from a branch", branch `main`, folder `/ (root)`, and save.
3. The site appears a minute or two later, at the address shown on that page.

Anyone with the link can open it, and there is no sign-in. **Do not put real contacts in this repository.**

## Preview on your computer

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Files

```
index.html       the page and its styles
config.js        where the data comes from, and the fixed lists (board members, packages, forms, map shapes)
sample-data.js   the dummy data
boot.js          loads the data and starts the app
app.js           the screens
server/, test/, package.json, Dockerfile    not used by Pages; see below
```

## Connect a database later

1. Host an API that answers the calls listed at the top of `boot.js`. It must run somewhere other than Pages.
2. Set `api` in `config.js` to its address.

The site then loads from the API, saves each change, and stops using the dummy data. The API has to handle sign-in,
because the files on Pages are open to anyone. If it is on a different address from the site, it also needs to allow
requests from the site, and the sign-in in `boot.js` needs adapting to it.

`server/` is a working example with sign-in for the four members and a SQLite database. It serves the site and the API
together, so nothing needs adapting:

```bash
LITC_LOCAL=1 LITC_SETUP_CODE=choose-a-long-code npm start    # Node 22.13+, then http://localhost:3000
```

To host it, use a Node or Docker host with a persistent disk and set `LITC_DB` to a file on that disk, `LITC_SETUP_CODE`
to a long code until all four have set a password, and `LITC_TRUST_PROXY=1` if the host puts a proxy in front. Reset a
password with `npm run set-password -- maria`.

`npm test` checks the server. `test/browser.js` clicks through the site as Pages serves it, and through the server version.
