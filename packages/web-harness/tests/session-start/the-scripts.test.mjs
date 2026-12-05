import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { contextOf, makeHookWith, makeReadyRepo, markerScript, start } from './fixtures.mjs';


describe('session-start the scripts', () =>
{
  it('regenerates status.md and coverage.md with the plugin\'s own scripts', () =>
  {
    const root = makeReadyRepo();

    assert.equal(contextOf(start(root)), 'Git email: dev@example.com.');
    assert.ok(existsSync(join(root, '.project', 'status.md')));
    assert.ok(existsSync(join(root, '.project', 'coverage.md')));
  });

  it('runs both from the project root and does not inject their output', () =>
  {
    const root = makeReadyRepo();
    const hook = makeHookWith({
      status: markerScript('status'),
      coverage: markerScript('coverage'),
    });
    const context = contextOf(start(join(root, '.project'), {}, hook));

    assert.ok(existsSync(join(root, 'status-ran.txt')));
    assert.ok(existsSync(join(root, 'coverage-ran.txt')));
    assert.doesNotMatch(context, /SCRIPT-OUTPUT|not regenerated/);
  });

  it('does not fail the session when one fails, runs the other, and mentions it', () =>
  {
    const root = makeReadyRepo();
    const hook = makeHookWith({
      status: 'console.error(\'boom in status\');\nprocess.exit(1);\n',
      coverage: markerScript('coverage'),
    });
    const context = contextOf(start(root, {}, hook));

    assert.match(context, /status\.md was not regenerated: .*status\/index\.mjs failed \(boom in status\)/);
    assert.doesNotMatch(context, /coverage\.md was not regenerated/);
    assert.ok(existsSync(join(root, 'coverage-ran.txt')));
  });

  it('runs them at the same time', () =>
  {
    // Each waits for the other to start, so one after the other fails (and a script that waits too long exits 1):
    const waitForOther = (own, other) => [
      'import { existsSync, writeFileSync } from \'node:fs\';',
      `writeFileSync('${own}', '');`,
      'const end = Date.now() + 8000;',
      `while (!existsSync('${other}') && Date.now() < end) await new Promise((resolve) => setTimeout(resolve, 20));`,
      `if (!existsSync('${other}')) { console.error('the other script never started'); process.exit(1); }`,
    ].join('\n');
    const root = makeReadyRepo();
    const hook = makeHookWith({
      status: waitForOther('status-started.txt', 'coverage-started.txt'),
      coverage: waitForOther('coverage-started.txt', 'status-started.txt'),
    });

    assert.doesNotMatch(contextOf(start(root, {}, hook)), /not regenerated/);
  });

  it('mentions each script that is missing from the plugin', () =>
  {
    const root = makeReadyRepo();
    const context = contextOf(start(root, {}, makeHookWith({})));

    assert.match(context, /status\.md was not regenerated: .*status\/index\.mjs is missing/);
    assert.match(context, /coverage\.md was not regenerated: .*coverage\/index\.mjs is missing/);
  });
});
