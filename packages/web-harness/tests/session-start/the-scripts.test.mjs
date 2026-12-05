import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { makeRepo, writeFile } from '../helpers.mjs';
import { SCRIPT, STYLE, contextOf, makeReadyRepo, setStyle, start } from './fixtures.mjs';


describe('session-start the scripts', () =>
{
  it('runs both from the project root and does not inject their output', () =>
  {
    const root = makeReadyRepo();
    const context = contextOf(start(join(root, '.project')));

    assert.ok(existsSync(join(root, 'ran-status.txt')));
    assert.ok(existsSync(join(root, 'ran-coverage.txt')));
    assert.doesNotMatch(context, /SCRIPT-OUTPUT|not regenerated/);
  });

  it('does not fail the session when one fails, runs the other, and mentions it', () =>
  {
    const root = makeReadyRepo();
    writeFile(join(root, '.project', 'scripts', 'status', 'index.mjs'), 'console.error(\'boom in status\');\nprocess.exit(1);\n');
    const context = contextOf(start(root));

    assert.match(context, /status\.md was not regenerated: .*status\/index\.mjs failed \(boom in status\)/);
    assert.doesNotMatch(context, /coverage\.md was not regenerated/);
    assert.ok(existsSync(join(root, 'ran-coverage.txt')));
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
    writeFile(join(root, '.project', 'scripts', 'status', 'index.mjs'), waitForOther('status-started.txt', 'coverage-started.txt'));
    writeFile(join(root, '.project', 'scripts', 'coverage', 'index.mjs'), waitForOther('coverage-started.txt', 'status-started.txt'));

    assert.doesNotMatch(contextOf(start(root)), /not regenerated/);
  });

  it('mentions each script that is missing', () =>
  {
    const root = makeRepo();
    setStyle(root, 'settings.json', STYLE);
    const context = contextOf(start(root));

    assert.match(context, /status\.md was not regenerated: .*status\/index\.mjs is missing/);
    assert.match(context, /coverage\.md was not regenerated: .*coverage\/index\.mjs is missing/);
  });
});
