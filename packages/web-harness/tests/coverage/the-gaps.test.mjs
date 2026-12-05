import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { makeRepo, writeFile } from '../helpers.mjs';
import { coverageOf, generate } from './fixtures.mjs';


describe('the gaps', () =>
{
  it('lists every todo with the file and the describe titles above it, at the top', () =>
  {
    const root = makeRepo();
    writeFile(join(root, 'tests', 'a.test.ts'), 'describe(\'outer\', () => { describe(\'inner\', () => { it.todo(\'first gap\'); }); it.todo(\'second gap\'); });\ntest.todo(\'third gap\');\n');
    writeFile(join(root, 'tests', 'b.test.ts'), 'it(\'fine\', () => {});\n');
    const text = generate(root);

    assert.match(text, /\n## 🕳️ Gaps\n\nKnown missing tests: an `it\.todo` is a case to write later, a `test\.fixme` a test known to fail\. 3 gaps in 1 file\.\n\n### 🧪 \[tests\/a\.test\.ts\]\(\.\.\/tests\/a\.test\.ts\)\n\n- 📝 \*\*todo\*\* · outer › inner › first gap\n- 📝 \*\*todo\*\* · outer › second gap\n- 📝 \*\*todo\*\* · third gap\n\n## 📁 tests\n/);
    assert.ok(text.indexOf('## 🕳️ Gaps') < text.indexOf('## 📁 tests'));
  });

  it('counts the gaps and the files with gaps, singular and plural', () =>
  {
    const root = makeRepo();
    writeFile(join(root, 'tests', 'a.test.ts'), 'it.todo(\'one\');\n');
    assert.match(generate(root), / 1 gap in 1 file\.\n/);

    writeFile(join(root, 'tests', 'b.test.ts'), 'it.todo(\'two\');\ntest.fixme(\'three\', () => {});\n');
    writeFile(join(root, 'tests', 'c.test.ts'), 'it(\'fine\', () => {});\n');
    writeFile(join(root, 'tests', 'd.test.ts'), 'describe(\'d\', () => { it.todo(\'four\'); });\n');
    const text = generate(root);

    assert.match(text, / 4 gaps in 3 files\.\n/);
    assert.deepEqual([...text.slice(0, text.indexOf('## 📁')).matchAll(/^### 🧪 \[(.+?)\]/gm)].map((match) => match[1]), ['tests/a.test.ts', 'tests/b.test.ts', 'tests/d.test.ts']);
  });

  it('has no Gaps section when nothing is a todo or a fixme', () =>
  {
    assert.doesNotMatch(coverageOf('it(\'x\', () => {});\nit.skip(\'y\', () => {});\n'), /Gaps/);
  });
});
