import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { LEAD, LEAD_CONFIG, PLUGIN_ROOT } from '../helpers.mjs';
import { KICKOFF, generate, makeRepo, sectionOf, write } from './fixtures.mjs';


describe('Kickoff templates', () =>
{
  const FENCED_MARKDOWN = /```markdown\n([\s\S]*?)\n```/;

  // The file `/kickoff` writes, as its skill file shows it in a fenced block:
  const templateOf = (name) =>
  {
    const text = readFileSync(join(PLUGIN_ROOT, 'skills', 'kickoff', name), 'utf8').replace(/\r\n/g, '\n');
    return `${text.match(FENCED_MARKDOWN)[1]}\n`;
  };

  // The template once the lead developer approved it, as `approval.md` has it filled:
  const approved = (text) => text.replace('approved-by:\n', `approved-by: ${LEAD}\n`).replace('approved:\n', 'approved: 2026-11-20\n');

  it('are read by the status script as written: approved', () =>
  {
    const root = makeRepo({ config: { ...LEAD_CONFIG, techLead: [LEAD] } });
    write(root, '.project/brief.md', approved(templateOf('write-brief.md')));
    write(root, '.project/harness-fit.md', approved(templateOf('stack-fit.md')));

    assert.deepEqual(sectionOf(generate(root), KICKOFF).split('\n'), [
      `- [brief.md](brief.md) approved by ${LEAD} on 2026-11-20.`,
      `- [harness-fit.md](harness-fit.md) approved by ${LEAD} on 2026-11-20.`,
    ]);
  });
});
