import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { pathToFileURL } from 'node:url';
import { PLUGIN_ROOT, makeFolder, writeFile } from '../helpers.mjs';


const hookUrl = pathToFileURL(join(PLUGIN_ROOT, 'scripts', 'shared', 'hook.mjs')).href;

// Runs a script whose main is the given body, with the real `run` wrapper.
const runMain = (body) =>
{
  const file = join(makeFolder(), 'hook.mjs');
  writeFile(file, `import { run } from '${hookUrl}';\nrun(async () => {\n${body}\n});\n`);

  return spawnSync(process.execPath, [file], { encoding: 'utf8' });
};


describe('run', () =>
{
  it('exits 0 when main finishes', () =>
  {
    assert.equal(runMain('process.stdout.write("ok");').status, 0);
  });

  it('exits 2 when main throws', () =>
  {
    const result = runMain('throw new Error("boom");');

    assert.equal(result.status, 2);
    assert.match(result.stderr, /web-harness hook error: boom/);
  });

  it('exits 2 on an uncaught exception outside main\'s own flow', () =>
  {
    const result = runMain('setTimeout(() => { throw new Error("late boom"); }, 5);\nawait new Promise((resolve) => setTimeout(resolve, 500));');

    assert.equal(result.status, 2);
    assert.match(result.stderr, /late boom/);
  });

  it('exits 2 on an unhandled rejection', () =>
  {
    const result = runMain('Promise.reject(new Error("lost promise"));\nawait new Promise((resolve) => setTimeout(resolve, 500));');

    assert.equal(result.status, 2);
    assert.match(result.stderr, /lost promise/);
  });
});
