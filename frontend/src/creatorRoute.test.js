import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { matchRoutes } from 'react-router-dom';
import { creatorUsername } from './creatorRoute.js';

// Use the real route declarations so a regression in App.jsx fails this check.
const app = readFileSync(new URL('./App.jsx', import.meta.url), 'utf8');
const routes = [...app.matchAll(/<Route\s+path="([^"]+)"/g)].map(([, path]) => ({ path }));

test('creator links resolve and provide the username without @', () => {
  for (const handle of ['demo', 'rudra_123', 'Creator']) {
    const matches = matchRoutes(routes, `/@${handle}`);
    assert.equal(matches.at(-1).route.path, '/:handle');
    assert.equal(creatorUsername(matches.at(-1).params.handle), handle);
  }
});

test('workspace routes retain precedence over the creator route', () => {
  for (const path of ['/login', '/signup', '/dashboard', '/settings', '/enquiries']) {
    assert.equal(matchRoutes(routes, path).at(-1).route.path, path);
  }
});

test('unrecognized paths are not treated as creator profiles', () => {
  for (const handle of ['unknown', '@', '@bad-handle', undefined]) {
    assert.equal(creatorUsername(handle), null);
  }
});
