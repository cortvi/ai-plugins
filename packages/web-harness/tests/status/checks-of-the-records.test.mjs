import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LEAD_CONFIG, entryText } from '../helpers.mjs';
import { ALL_PASS, CHECKS, EXPECTED_SCRIPTS, PACKAGE_LINK, generate, makeRepo, resetProject, sectionOf, write } from './fixtures.mjs';
import { QUESTION_CONTEXT, QUESTION_TEXT, RECORDS } from './records.mjs';


describe('Checks of the records', () =>
{
  const CONFIG_LINK = '[`.project/config.json`](config.json)';
  const RECIPIENTS = `\`developer\`, \`lead-developer\`, \`tech-lead\` or a \`roleType\` in ${CONFIG_LINK}`;
  const PACKAGES = '`root` or the folders of workspace packages';
  // The folders that hold a package.json, and one that does not:
  const PACKAGE_FILES = ['apps/cms/package.json', 'packages/sanity/package.json'];
  const TITLES = ['Decision', 'Context', 'Consequences', 'Alternatives'];
  const FORMAL = ['1. **Formal**', '   - Confidence: 🟢 high', '   - Risks:', '     - cold for a consumer brand'];

  // Every run builds its project in this repo, a new one each time costing more than the check:
  let repo = null;

  // The Checks of a project with a record of the kind that passes them: `changes` apply to its fields and `body` replaces its own:
  const checksOf = (kind, { changes = {}, body, roles } = {}) =>
  {
    const { folder, fields, body: validBody } = RECORDS[kind];
    const root = repo ??= makeRepo();
    resetProject(root);
    for (const path of PACKAGE_FILES) write(root, path, '{}');
    write(root, 'apps/bare/README.md', '');
    if (roles !== undefined) write(root, '.project/config.json', JSON.stringify({ roles }));
    write(root, `.project/${folder}/${fields.id}.md`, entryText({ ...fields, ...changes }, body ?? validBody));
    return sectionOf(generate(root), CHECKS).split('\n');
  };

  // The line of a problem of the record of a kind (the file is the record's own, the id is the one the link shows):
  const problem = (kind, text, id = RECORDS[kind].fields.id) => `- ⚠️ [${id}](${RECORDS[kind].folder}/${RECORDS[kind].fields.id}.md) ${text}`;

  // A question with its Question and Context, and the Blocks and Options it is given:
  const questionBody = ({ blocks = [], options = [] } = {}) => [...QUESTION_TEXT, ...blocks, ...QUESTION_CONTEXT, ...options].join('\n');

  // The sections of a record's valid body, each as its text from its `##` heading on:
  const sectionsOf = (kind) => RECORDS[kind].body.split(/^(?=## )/m);

  const REFERENCES = '## References';

  const optionsSection = (...lines) => ['## Options', '', ...lines];

  // A decision with each of its sections, but those it skips or leaves empty:
  const decisionBody = (skipped = [], empty = []) => TITLES
    .filter((title) => !skipped.includes(title))
    .map((title) => `## ${title}\n\n${empty.includes(title) ? '' : `The ${title} text.`}\n`)
    .join('\n');

  it('passes a record of each kind that follows its format', () =>
  {
    for (const kind of Object.keys(RECORDS)) assert.deepEqual(checksOf(kind), [ALL_PASS], kind);
  });

  it('passes what is optional or only sometimes needed: a basis-ref, a quoted source, an approval, a built-in or role recipient', () =>
  {
    const roles = [{ roleType: 'copywriter' }];
    assert.deepEqual(checksOf('question', { changes: { to: 'tech-lead' } }), [ALL_PASS]);
    assert.deepEqual(checksOf('question', { changes: { to: 'copywriter' }, roles }), [ALL_PASS]);
    assert.deepEqual(checksOf('assumption', { changes: { by: 'jane@example.com', to: 'copywriter' }, roles }), [ALL_PASS]);
    assert.deepEqual(checksOf('decision', { changes: { 'by': '"client: marketing lead"', 'basis': 'stakeholder', 'basis-ref': 'kickoff call notes', 'approved-by': 'lead@example.com', 'approved-on': '2026-11-05' } }), [ALL_PASS]);
    assert.deepEqual(checksOf('decision', { changes: { 'basis': 'evidence', 'basis-ref': 'https://example.com/benchmark' } }), [ALL_PASS]);
  });

  it('names a field a record lacks, or leaves empty', () =>
  {
    for (const kind of Object.keys(RECORDS))
    {
      for (const name of Object.keys(RECORDS[kind].fields))
      {
        assert.deepEqual(checksOf(kind, { changes: { [name]: undefined } }), [problem(kind, `has no \`${name}\`.`)], `${kind} ${name}`);
        assert.deepEqual(checksOf(kind, { changes: { [name]: '' } }), [problem(kind, `has no \`${name}\`.`)], `${kind} ${name} empty`);
      }
    }
  });

  it('names a field whose value is not one the format allows', () =>
  {
    for (const [kind, name, value, expected] of [
      ['question', 'to', 'nobody', RECIPIENTS],
      ['question', 'blocking', 'yes', '`true` or `false`'],
      ['question', 'date', '12/11/2026', 'YYYY-MM-DD'],
      ['question', 'date', '2026-1-2', 'YYYY-MM-DD'],
      ['assumption', 'by', 'someone', 'an email or `conductor`'],
      ['assumption', 'to', 'Nobody', RECIPIENTS],
      ['assumption', 'date', 'soon', 'YYYY-MM-DD'],
      ['decision', 'proposed-by', 'someone', 'an email or `conductor`'],
      ['decision', 'basis', 'guess', '`evidence`, `stakeholder` or `reasoning`'],
      ['decision', 'reversible', 'maybe', '`true` or `false`'],
      ['decision', 'date', '2026-11', 'YYYY-MM-DD'],
      ['decision', 'packages', 'apps/gone', PACKAGES],
      ['question', 'packages', 'apps/gone', PACKAGES],
      ['assumption', 'packages', 'apps/gone', PACKAGES],
    ])
    {
      assert.deepEqual(checksOf(kind, { changes: { [name]: value } }), [problem(kind, `has a \`${name}\` that is not ${expected}.`)], `${kind} ${name}`);
    }
  });

  it('takes root, or the folders of packages that hold a package.json, as packages', () =>
  {
    for (const kind of Object.keys(RECORDS))
    {
      for (const packages of ['root', 'apps/cms', 'apps/cms packages/sanity']) assert.deepEqual(checksOf(kind, { changes: { packages } }), [ALL_PASS], `${kind} ${packages}`);
    }
  });

  it('names packages that are not root or the folders of packages: a folder with no package.json, a missing one, root with folders, a path not written plainly', () =>
  {
    for (const packages of ['apps/bare', 'apps/gone', 'apps/cms apps/gone', 'root apps/cms', 'apps/cms root', 'apps/cms/', './apps/cms', '../apps/cms', 'apps//cms', '.'])
    {
      assert.deepEqual(checksOf('assumption', { changes: { packages } }), [problem('assumption', `has a \`packages\` that is not ${PACKAGES}.`)], packages);
    }
  });

  it('names an id that is not the file name', () =>
  {
    for (const kind of Object.keys(RECORDS))
    {
      assert.deepEqual(checksOf(kind, { changes: { id: '20260101-other' } }), [problem(kind, 'has a `id` that is not its file name.', '20260101-other')], kind);
    }
  });

  it('takes a roleType of config.json as a recipient only when it is listed with a string roleType', () =>
  {
    assert.deepEqual(checksOf('question', { changes: { to: 'designer' }, roles: [{ roleType: 'copywriter' }] }), [problem('question', `has a \`to\` that is not ${RECIPIENTS}.`)]);
    assert.deepEqual(checksOf('question', { changes: { to: 'designer' }, roles: [{ roleType: 'designer', identifier: 'Dana' }] }), [ALL_PASS]);
  });

  it('asks for a basis-ref only when the basis is evidence or stakeholder', () =>
  {
    for (const basis of ['evidence', 'stakeholder']) assert.deepEqual(checksOf('decision', { changes: { basis } }), [problem('decision', 'has no `basis-ref`.')], basis);
    assert.deepEqual(checksOf('decision', { changes: { basis: 'reasoning' } }), [ALL_PASS]);
  });

  it('names a section that is missing or empty, and takes a subsection with text as text', () =>
  {
    for (const [kind, title] of [['question', 'Context'], ['question', 'Question'], ['assumption', 'Context'], ['assumption', 'Assumption']])
    {
      const heading = `## ${title}`;
      const sections = sectionsOf(kind);
      const index = sections.findIndex((section) => section.startsWith(`${heading}\n`));
      const withSection = (text) => sections.with(index, text).join('');
      assert.deepEqual(checksOf(kind, { body: sections.toSpliced(index, 1).join('') }), [problem(kind, `has no \`${heading}\` section.`)], `${kind} ${title} missing`);
      assert.deepEqual(checksOf(kind, { body: withSection(`${heading}\n\n`) }), [problem(kind, `has an empty \`${heading}\` section.`)], `${kind} ${title} empty`);
      assert.deepEqual(checksOf(kind, { body: withSection(`${heading}\n\n### Checked\n\n`) }), [problem(kind, `has an empty \`${heading}\` section.`)], `${kind} ${title} heading only`);
      assert.deepEqual(checksOf(kind, { body: withSection(`${heading}\n\n### Checked\n\nThe design.\n\n`) }), [ALL_PASS], `${kind} ${title} subsection`);
    }
  });

  it('takes a References section as the last section of a record of each kind', () =>
  {
    for (const kind of Object.keys(RECORDS))
    {
      assert.deepEqual(checksOf(kind, { body: `${RECORDS[kind].body}\n\n${REFERENCES}\n\n- [viewport.ts](../../packages/nuxt-shared/app/composables/viewport.ts)` }), [ALL_PASS], kind);
    }
  });

  it('names a References section that is empty', () =>
  {
    for (const kind of Object.keys(RECORDS))
    {
      assert.deepEqual(checksOf(kind, { body: `${RECORDS[kind].body}\n\n${REFERENCES}\n` }), [problem(kind, 'has an empty `## References` section.')], kind);
    }
  });

  it('names a References section that is not last', () =>
  {
    for (const kind of Object.keys(RECORDS))
    {
      const sections = sectionsOf(kind);
      const body = [...sections.slice(0, -1), `${REFERENCES}\n\n- [index.vue](../../apps/web/app/pages/index.vue)\n\n`, sections.at(-1)].join('');
      assert.deepEqual(checksOf(kind, { body }), [problem(kind, 'has a `## References` section that is not last.')], kind);
    }
  });

  it('names text before the first section', () =>
  {
    for (const kind of Object.keys(RECORDS)) assert.deepEqual(checksOf(kind, { body: `Some words.\n\n${RECORDS[kind].body}` }), [problem(kind, 'has text before its first section.')], kind);
  });

  it('names each ADR section that is missing or empty', () =>
  {
    assert.deepEqual(checksOf('decision', { body: decisionBody() }), [ALL_PASS]);
    for (const title of TITLES)
    {
      assert.deepEqual(checksOf('decision', { body: decisionBody([title]) }), [problem('decision', `has no \`## ${title}\` section.`)], `${title} missing`);
      assert.deepEqual(checksOf('decision', { body: decisionBody([], [title]) }), [problem('decision', `has an empty \`## ${title}\` section.`)], `${title} empty`);
    }
  });

  it('names an Options section that is missing or empty, without more problems about its options', () =>
  {
    assert.deepEqual(checksOf('question', { body: questionBody() }), [problem('question', 'has no `## Options` section.')]);
    assert.deepEqual(checksOf('question', { body: questionBody({ options: optionsSection() }) }), [problem('question', 'has an empty `## Options` section.')]);
  });

  it('names a Blocks section that a blocking question lacks or leaves empty, and asks for none of a question that does not block', () =>
  {
    const blocking = { changes: { blocking: 'true' } };
    assert.deepEqual(checksOf('question', { ...blocking, body: RECORDS.question.blockingBody }), [ALL_PASS]);
    assert.deepEqual(checksOf('question', { ...blocking, body: questionBody({ options: optionsSection(...FORMAL) }) }), [problem('question', 'has no `## Blocks` section.')]);
    assert.deepEqual(checksOf('question', { ...blocking, body: questionBody({ blocks: ['## Blocks', ''], options: optionsSection(...FORMAL) }) }), [problem('question', 'has an empty `## Blocks` section.')]);
    assert.deepEqual(checksOf('question', { body: questionBody({ options: optionsSection(...FORMAL) }) }), [ALL_PASS]);
    assert.deepEqual(checksOf('question', { body: RECORDS.question.blockingBody }), [ALL_PASS]);
  });

  it('accepts one to three options, with sub-bullets at any indentation', () =>
  {
    assert.deepEqual(checksOf('question', { body: questionBody({ options: optionsSection(...FORMAL) }) }), [ALL_PASS]);
    assert.deepEqual(checksOf('question', { body: questionBody({ options: optionsSection(...FORMAL, ...FORMAL, ...FORMAL) }) }), [ALL_PASS]);
    assert.deepEqual(checksOf('question', { body: questionBody({ options: optionsSection('1. **Formal**', '  - Confidence: 🔴 low', '  - Risks:', '    - cold', '    - stiff') }) }), [ALL_PASS]);
  });

  it('names what is wrong with the options, numbering the option it is in', () =>
  {
    for (const [name, lines, expected] of [
      ['no option', ['Some prose.'], ['has no numbered option under `## Options`.']],
      ['four options', [...FORMAL, ...FORMAL, ...FORMAL, ...FORMAL], ['has more than 3 options.']],
      ['an option not in bold', ['1. Formal', ...FORMAL.slice(1)], ['option 1 is not written `N. **option**`.']],
      ['no confidence', ['1. **Formal**', '   - Risks:', '     - cold'], ['option 1 has no `- Confidence:` line.']],
      ['a level that is not listed', ['1. **Formal**', '   - Confidence: high', '   - Risks:', '     - cold'], ['option 1 has a confidence that is not 🟢 high, 🟡 medium or 🔴 low.']],
      ['no risks', ['1. **Formal**', '   - Confidence: 🟢 high'], ['option 1 has no `- Risks:` line.']],
      ['risks with nothing under it', ['1. **Formal**', '   - Confidence: 🟢 high', '   - Risks:'], ['option 1 lists no risk under `- Risks:`.']],
      ['a risk that is not nested', ['1. **Formal**', '   - Confidence: 🟢 high', '   - Risks:', '   - cold'], ['option 1 lists no risk under `- Risks:`.']],
      ['the second option bare', [...FORMAL, '2. **Casual**'], ['option 2 has no `- Confidence:` line.', 'option 2 has no `- Risks:` line.']],
    ])
    {
      assert.deepEqual(checksOf('question', { body: questionBody({ options: optionsSection(...lines) }) }), expected.map((text) => problem('question', text)), name);
    }
  });

  it('puts each problem on its own line, with a link to its record: package and config first, then decisions, questions and assumptions by id', () =>
  {
    const root = makeRepo({ config: { ...LEAD_CONFIG, expectedScripts: EXPECTED_SCRIPTS, roles: [42] } });
    write(root, 'package.json', JSON.stringify({ scripts: { 'lint': 'eslint .', 'lint:fix': 'x', 'typecheck': 'x', 'test': 'x' } }));
    for (const [kind, id] of [['assumption', '20261113-hero'], ['question', '20261112-icons'], ['decision', '20261102-b'], ['decision', '20261101-a']])
    {
      write(root, `.project/${RECORDS[kind].folder}/${id}.md`, entryText({ ...RECORDS[kind].fields, id, date: 'never' }, RECORDS[kind].body));
    }

    const [packageLine, rolesLine, ...records] = sectionOf(generate(root), CHECKS).split('\n');
    assert.equal(packageLine, `- ⚠️ ${PACKAGE_LINK} has no \`test:e2e\` script.`);
    assert.match(rolesLine, /^- ⚠️ `roles\[0\]` in /);
    assert.deepEqual(records, [
      '- ⚠️ [20261101-a](decisions/20261101-a.md) has a `date` that is not YYYY-MM-DD.',
      '- ⚠️ [20261102-b](decisions/20261102-b.md) has a `date` that is not YYYY-MM-DD.',
      '- ⚠️ [20261112-icons](questions/20261112-icons.md) has a `date` that is not YYYY-MM-DD.',
      '- ⚠️ [20261113-hero](assumptions/20261113-hero.md) has a `date` that is not YYYY-MM-DD.',
    ]);
  });

  it('lists every problem of a record, in the order of its format: fields, text before its sections, sections', () =>
  {
    const root = makeRepo();
    write(root, '.project/questions/20261112-bare.md', entryText({ id: '20261112-bare' }, '## Options\n\n1. **Formal**'));
    assert.deepEqual(sectionOf(generate(root), CHECKS).split('\n'), [
      '- ⚠️ [20261112-bare](questions/20261112-bare.md) has no `to`.',
      '- ⚠️ [20261112-bare](questions/20261112-bare.md) has no `blocking`.',
      '- ⚠️ [20261112-bare](questions/20261112-bare.md) has no `packages`.',
      '- ⚠️ [20261112-bare](questions/20261112-bare.md) has no `date`.',
      '- ⚠️ [20261112-bare](questions/20261112-bare.md) has no `## Question` section.',
      '- ⚠️ [20261112-bare](questions/20261112-bare.md) has no `## Context` section.',
      '- ⚠️ [20261112-bare](questions/20261112-bare.md) option 1 has no `- Confidence:` line.',
      '- ⚠️ [20261112-bare](questions/20261112-bare.md) option 1 has no `- Risks:` line.',
    ]);
  });

  it('ignores the README of each folder', () =>
  {
    const root = makeRepo();
    for (const { folder } of Object.values(RECORDS)) write(root, `.project/${folder}/README.md`, '# What goes here\n');
    assert.equal(sectionOf(generate(root), CHECKS), ALL_PASS);
  });
});
