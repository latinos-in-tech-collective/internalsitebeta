'use strict';
const { open, join, everyScreen, add, saved, day, assert } = require('./browser');
module.exports = async ({ browser, live, p }) => {
  await add(p, 'person', { name: 'Test Person One', email: 'one@example.com', cat: 'Group leader', owner: 'rob', org: 'Example Group' });
};
