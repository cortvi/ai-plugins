import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { PLUGIN_ROOT } from '../helpers.mjs';
import { CHECKS, KICKOFF, PACKAGE_LINK, generate, makeRepo, sectionOf, write } from './fixtures.mjs';


describe('Kickoff templates', () =>
{
  const LEAD = 'lead@example.com';
  const FENCED_MARKDOWN = /```markdown\n([\s\S]*?)\n```/;

  // The file `/kickoff` writes, as its skill file shows it in a fenced block:
  const templateOf = (name) =>
  {
    const text = readFileSync(join(PLUGIN_ROOT, 'skills', 'kickoff', name), 'utf8').replace(/\r\n/g, '\n');
    return `${text.match(FENCED_MARKDOWN)[1]}\n`;
  };

  // The template once the lead developer approved it, as `approval.md` has it filled:
  const approved = (text) => text.replace('approved-by:\n', `approved-by: ${LEAD}\n`).replace('approved:\n', 'approved: 2026-11-20\n');

  it('are read by the status script as written: approved, with the scripts the stack plan expects', () =>
  {
    const root = makeRepo();
    write(root, '.project/config.json', JSON.stringify({ leadDeveloper: LEAD }));
    write(root, '.project/brief.md', approved(templateOf('write-brief.md')));
    write(root, '.project/stack.md', approved(templateOf('stack-fit.md')).replace('## Expected scripts\n\n', '## Expected scripts\n\n- `build:docs`\n- `check:links`\n'));
    write(root, 'package.json', JSON.stringify({ scripts: { lint: 'eslint .', test: 'vitest run' } }));
    const status = generate(root);

    assert.deepEqual(sectionOf(status, KICKOFF).split('\n'), [
      `- [brief.md](brief.md) approved by ${LEAD} on 2026-11-20.`,
      `- [stack.md](stack.md) approved by ${LEAD} on 2026-11-20.`,
    ]);
    assert.deepEqual(sectionOf(status, CHECKS).split('\n'), [
      `- ⚠️ ${PACKAGE_LINK} has no \`build:docs\` script.`,
      `- ⚠️ ${PACKAGE_LINK} has no \`check:links\` script.`,
    ]);
  });
});
