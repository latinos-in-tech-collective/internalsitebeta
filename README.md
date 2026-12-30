# Latinos in Tech Collective workspace

The internal workspace for the E-Board: people, introductions, organizations, events, volunteers, budgets, sponsors and
decisions. Plain HTML, CSS and JavaScript with no build step, served by GitHub Pages. Sign-in and data come from Supabase.

**Until Supabase is filled in, it runs on dummy data:** made-up records, no sign-in, nothing saved.

The public site is separate, in `latinos-in-tech-collective.github.io`.

## Turn on GitHub Pages

In GitHub, open Settings, then Pages. Deploy from a branch: `main`, folder `/ (root)`.

## Turn on sign-in and saving

You do this once, in the [Supabase dashboard](https://supabase.com/dashboard). Menu names can change a little.

1. **Create a project.** Keep the Data API on. Save the database password somewhere safe; the site never uses it.
2. **Create the tables.** Open the SQL Editor, paste all of `supabase/1-schema.sql`, and run it.
3. **Turn off sign-ups.** In the Authentication settings, turn off "Allow new users to sign up". Leave email sign-in on.
   Set the minimum password length to 12.
4. **Add the four accounts.** Under Authentication, Users, choose Add user, then Create new user. Enter the person's email
   and a temporary password, and tick "Auto Confirm User".
5. **Link accounts to profiles.** Paste `supabase/2-members.sql` into the SQL Editor, replace the example emails there, and
   run it. It should list all four. Do not commit the real emails.
6. **Connect the site.** Copy the project URL and the **publishable** key into `supabase` in `config.js`, then push.

Send each person their temporary password privately. They change it from the account menu at the top right.

The workspace starts empty. The dummy data is not copied in.

## Keep it safe

- **Only the publishable key goes in this repository.** It is meant to be public. The secret key (`sb_secret_...` or
  `service_role`) opens the whole database. If one is ever committed, revoke it in Supabase straight away.
- This repository is public, so real contacts belong only in the database. `.gitignore` skips backup files.
- The tables cannot be reached from outside. The browser can only call three functions, and each checks that the account is
  one of the four members. An account that is not linked sees nothing, even if it can sign in.
- All four members can read and change every record.
- On the shared domain, this site and the public site are the same origin to a browser, so any script added to the public site
  could reach a signed-in session here. Only add scripts you trust, or give the workspace its own subdomain.

## Everyday jobs

- **Back up:** use "Download a backup" in the account menu. Do it regularly: the free plan does not include backups.
- **Paused project:** Supabase pauses free projects after about a week of little use. Resume it from the dashboard.
- **Forgotten password:** delete that user in the dashboard, add them again, and run `2-members.sql` again. No records are lost.
- **Someone leaves the board:** delete their user in the dashboard. Access ends at once.
- **See an earlier version of a record:** every change keeps the previous version in the `litc.history` table. Deleting something
  in the workspace does not remove it from there.

## Files

```
index.html, app.js      the page and the screens
login.html, login.js    sign in and change password
boot.js                 loads the data, then saves each change
config.js               the Supabase address, and fixed lists (board members, packages, forms, map shapes)
sample-data.js          the dummy data
vendor/supabase.js      Supabase's own browser library, copied here so no outside script loads
supabase/               the database setup
test/                   npm install, then npm test and npm run test:browser
```

Each record carries a revision number. If two people edit the same record at once, the second is told and sees the first
person's version. Changes from the others show up within 15 seconds.
