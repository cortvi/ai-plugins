import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { parseFrontmatter, splitFrontmatter } from '../../plugin/scripts/shared/frontmatter.mjs';
import { PLUGIN_ROOT } from '../helpers.mjs';
import { listFiles, readText } from './fixtures.mjs';


// A value that starts with one of these is not a plain YAML scalar (`[` is fine for a flow list, checked apart):
const YAML_INDICATORS = ['{', '*', '&', '!', '|', '>', '%', '@', '`'];

const frontmatterFiles = [
  ...listFiles('agents').filter((name) => name.endsWith('.md')).map((name) => `agents/${name}`),
  ...listFiles('skills').map((name) => `skills/${name}/SKILL.md`),
  ...listFiles('output-styles').filter((name) => name.endsWith('.md')).map((name) => `output-styles/${name}`),
];

// The problems of a frontmatter block, one message each:
const checkFrontmatter = (text) =>
{
  // The raw lines, which parseFrontmatter cleans (quotes, comments) before they can be checked:
  const split = splitFrontmatter(text);
  if (split === null) return ['no frontmatter between two --- fences'];

  const { data } = parseFrontmatter(text);
  const problems = [];
  for (const line of split.lines)
  {
    if (line.trim() === '' || /^\s/.test(line)) continue;

    const match = line.match(/^([A-Za-z][\w-]*):(?: (.*))?$/);
    if (!match)
    {
      problems.push(`not a "key: value" line: ${line}`);
      continue;
    }

    const [, key, raw = ''] = match;
    const value = raw.trim();

    if (value.startsWith('"') || value.startsWith('\'')) continue;
    if (value.includes(': ')) problems.push(`${key}: the unquoted value contains ": ", so YAML reads it as a nested mapping`);
    if (YAML_INDICATORS.some((indicator) => value.startsWith(indicator))) problems.push(`${key}: the value starts with "${value[0]}", which YAML reads as syntax; quote it`);
    if (value.startsWith('[') && !value.endsWith(']')) problems.push(`${key}: the flow list is not closed on its line`);
  }

  for (const required of ['name', 'description'])
  {
    if (!data[required]) problems.push(`no ${required}`);
  }

  return problems;
};


describe('plugin files frontmatter', () =>
{
  it('finds the agents, skills and output styles to check', () =>
  {
    assert.ok(frontmatterFiles.length >= 6, frontmatterFiles.join(', '));
    assert.ok(frontmatterFiles.every((file) => existsSync(join(PLUGIN_ROOT, file))));
  });

  for (const file of frontmatterFiles)
  {
    it(`${file} has valid frontmatter`, () =>
    {
      assert.deepEqual(checkFrontmatter(readText(file)), []);
    });
  }

  for (const skill of listFiles('skills'))
  {
    it(`${skill} is named after its folder and is either run by the developer or preloaded by workers`, () =>
    {
      const { data } = parseFrontmatter(readText('skills', skill, 'SKILL.md'));
      const developerRuns = data['disable-model-invocation'] === 'true';
      const workersPreload = data['user-invocable'] === 'false';

      assert.equal(data.name, skill);
      assert.ok(developerRuns !== workersPreload, 'set exactly one of disable-model-invocation: true (the developer starts it, the model never does) and user-invocable: false (an agent preloads it)');
    });
  }

  it('catches an unquoted colon, a YAML indicator and a missing fence', () =>
  {
    assert.match(checkFrontmatter('---\nname: a\ndescription: Writes tests: unit and e2e.\n---\n').join('\n'), /contains ": "/);
    assert.match(checkFrontmatter('---\nname: a\ndescription: *star\n---\n').join('\n'), /starts with "\*"/);
    assert.match(checkFrontmatter('---\nname: a\ndescription: `code`\n---\n').join('\n'), /starts with "`"/);
    assert.deepEqual(checkFrontmatter('---\nname: a\ndescription: "Writes tests: unit and e2e."\n---\n'), []);
    assert.deepEqual(checkFrontmatter('---\nname: a\ndescription: b\ntools: [A, B]\n---\n'), []);
    assert.match(checkFrontmatter('---\nname: a\ndescription: b\n').join('\n'), /no frontmatter/);
    assert.match(checkFrontmatter('# Title\n').join('\n'), /no frontmatter/);
    assert.match(checkFrontmatter('---\nname: a\n---\n').join('\n'), /no description/);
  });
});
