import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { coverageOf } from './fixtures.mjs';


describe('the imports', () =>
{
  const importsOf = (source) => coverageOf(source).match(/^📦 Imports: (.+)$/m)?.[1] ?? '';

  it('lists the project files, as written, sorted and without repeats', () =>
  {
    const source = [
      'import { b } from \'~/utils/b\';',
      'import a from \'../../app/utils/a\';',
      'import type { T } from \'@/types/t\';',
      'import { c } from \'./helpers/c\';',
      'import { b2 } from \'~/utils/b\';',
      'import \'~~/setup\';',
      'export { d } from \'../d\';',
      'it(\'x\', () => {});',
    ].join('\n');

    assert.equal(importsOf(source), '`../../app/utils/a`, `../d`, `./helpers/c`, `@/types/t`, `~/utils/b`, `~~/setup`');
  });

  it('leaves out packages, node built-ins and aliases it cannot resolve', () =>
  {
    const source = [
      'import { it } from \'vitest\';',
      'import { mount } from \'@vue/test-utils\';',
      'import { x } from \'@repo/sanity\';',
      'import { y } from \'node:fs\';',
      'import { z } from \'#imports\';',
      'it(\'x\', () => {});',
    ].join('\n');

    assert.equal(importsOf(source), '');
    assert.doesNotMatch(coverageOf(source), /Imports:/);
  });

  it('reads dynamic imports and require calls', () =>
  {
    const source = 'const a = await import(\'~/utils/a\');\nconst b = require("../b");\nit(\'x\', () => {});\n';

    assert.equal(importsOf(source), '`../b`, `~/utils/a`');
  });

  it('ignores imports in comments and strings, and the word from used otherwise', () =>
  {
    const source = [
      '// import { a } from \'~/in/comment\';',
      '/* import { b } from \'~/in/block\'; */',
      'const text = "import { c } from \'~/in/string\'";',
      'const other = `import { d } from \'~/in/template\'`;',
      'const list = Array.from(\'~/not-an-import\');',
      'it(\'x\', () => {});',
    ].join('\n');

    assert.equal(importsOf(source), '');
  });
});
