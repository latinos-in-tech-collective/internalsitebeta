'use strict';
const path = require('node:path');
const { createApp } = require('./app');

const on = v => ['1', 'true', 'yes'].includes(String(v || '').toLowerCase());
const demo = on(process.env.LITC_DEMO);
const local = on(process.env.LITC_LOCAL);
const setupCode = process.env.LITC_SETUP_CODE || '';
if (setupCode && setupCode.length < 12) { console.error('LITC_SETUP_CODE needs at least 12 characters.'); process.exit(1); }

const { server } = createApp({
  file: process.env.LITC_DB || path.join(__dirname, '..', 'data', 'workspace.db'),
  setupCode, demo, secure: !local && !demo, trustProxy: on(process.env.LITC_TRUST_PROXY),
});
const port = Number(process.env.PORT) || 3000;
// Local and demo runs answer only on this computer.
const host = process.env.HOST || (local || demo ? '127.0.0.1' : '0.0.0.0');
server.listen(port, host, () => console.log(`${demo ? 'Demo' : 'Workspace'} running at http://${host}:${port}`));
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { server.close(() => process.exit(0)); server.closeAllConnections(); });
