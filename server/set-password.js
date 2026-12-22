'use strict';
// Reset a password from the server's own terminal: npm run set-password -- maria
const path = require('node:path');
const readline = require('node:readline');
const { openDb } = require('./db');
const { auth, MEMBERS, MIN_PASSWORD } = require('./auth');

const id = process.argv[2];
if (!MEMBERS.some(m => m.id === id)) { console.error(`Say whose password to set: ${MEMBERS.map(m => m.id).join(', ')}`); process.exit(1); }
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
rl.question(`New password for ${id} (at least ${MIN_PASSWORD} characters): `, async password => {
  rl.close();
  if (password.length < MIN_PASSWORD) { console.error('\nToo short. Nothing changed.'); process.exit(1); }
  const store = openDb(process.env.LITC_DB || path.join(__dirname, '..', 'data', 'workspace.db'));
  await auth(store.db).setPassword(id, password);
  store.close();
  console.log('\nPassword set. Any open sessions for this account are signed out.');
});
rl._writeToOutput = s => { if (/New password/.test(s)) process.stdout.write(s); };
