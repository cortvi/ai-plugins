import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { RECORD_FORMATS } from '../../plugin/scripts/status/formats.mjs';
import { readText } from '../helpers.mjs';


describe('The record formats', () =>
{
  // The title of each kind's bullet in the conductor's Project records, as it starts the bullet:
  const BULLETS = {
    decision: 'ADR',
    question: 'Question',
    assumption: 'Assumption',
  };
  // The fields the conductor names that the checks don't look at, as they are optional and have nothing to validate:
  const UNCHECKED = ['approved-by', 'approved-on'];

  const records = readText('output-styles', 'conductor.md').split(/^## /m).find((section) => section.startsWith('Project records\n'));

  // The lines under the bullet of a kind, without their nesting:
  const linesOf = (kind) =>
  {
    const lines = records.split('\n');
    const start = lines.findIndex((line) => line.startsWith(`- ${BULLETS[kind]}, `));
    assert.notEqual(start, -1, `no bullet for ${kind}`);
    const length = lines.slice(start + 1).findIndex((line) => !line.startsWith('  '));

    return lines.slice(start + 1, length === -1 ? undefined : start + 1 + length).map((line) => line.trim());
  };

  // What a line of a kind says after its label, e.g. `Frontmatter`:
  const labelled = (kind, label) =>
  {
    const line = linesOf(kind).find((text) => text.startsWith(`- ${label}: `));
    assert.ok(line, `no ${label} for ${kind}`);

    return line.slice(`- ${label}: `.length);
  };

  // Text without what is in parentheses, which describes the name before it:
  const withoutParentheses = (text) =>
  {
    let depth = 0;

    return [...text].filter((character) =>
    {
      if (character === '(') depth++;
      const kept = depth === 0;
      if (character === ')') depth--;

      return kept;
    }).join('');
  };

  const fieldsOf = (kind) => [...withoutParentheses(labelled(kind, 'Frontmatter')).matchAll(/`([^`]+)`/g)].map((match) => match[1]);

  // The `## ` names of a Body line, or the names of a Sections one:
  const sectionsOf = (kind) =>
  {
    if (kind === 'decision') return labelled(kind, 'Sections').replace(/\.$/, '').split(', ');

    return [...labelled(kind, 'Body').matchAll(/`## ([^`]+)`/g)].map((match) => match[1]);
  };

  it('name the frontmatter fields of each kind as the conductor does, but the ones the checks leave alone', () =>
  {
    for (const kind of Object.keys(BULLETS))
    {
      assert.deepEqual(Object.keys(RECORD_FORMATS[kind].fields), fieldsOf(kind).filter((name) => !UNCHECKED.includes(name)), kind);
    }
  });

  it('name the sections of each kind as the conductor does, with the optional References last', () =>
  {
    assert.match(records, /optional `## References` bullet list, the record's last section/);
    for (const kind of Object.keys(BULLETS))
    {
      assert.deepEqual(Object.keys(RECORD_FORMATS[kind].sections), [...sectionsOf(kind), 'References'], kind);
    }
  });
});
