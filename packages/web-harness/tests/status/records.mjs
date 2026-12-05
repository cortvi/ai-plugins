// A Markdown file with flat frontmatter:
export const entryText = (fields, body = '') => [
  '---',
  ...Object.entries(fields).filter(([, value]) => value !== undefined).map(([key, value]) => `${key}: ${value}`),
  '---',
  '',
  body,
  '',
].join('\n');

// One record of each kind that passes the Checks, as its folder, its fields and its body (a test changes what it checks).
// The file of each is `<folder>/<id>.md`:
export const RECORDS = {
  decision: {
    folder: 'decisions',
    fields: {
      'id': '20261104-font',
      'title': 'Self-hosted font',
      'by': 'dev@example.com',
      'proposed-by': 'conductor',
      'basis': 'reasoning',
      'reversible': 'true',
      'date': '2026-11-04',
    },
    body: [
      '## Context',
      '',
      'The font loads from a third party.',
      '',
      '## Decision',
      '',
      'The font is self-hosted.',
      '',
      '## Alternatives',
      '',
      '- Keep the third party: one less file to maintain.',
      '',
      '## Consequences',
      '',
      'The font files live in the repo.',
    ].join('\n'),
  },
  question: {
    folder: 'questions',
    fields: {
      id: '20261112-icons',
      to: 'developer',
      blocking: 'false',
      date: '2026-11-12',
    },
    body: [
      'Is the tone formal?',
      '',
      '## Context',
      '',
      'The design names none.',
      '',
      '## Options',
      '',
      '1. **Formal**',
      '   - Confidence: 🟢 high',
      '   - Risks:',
      '     - cold for a consumer brand',
      '2. **Casual**',
      '   - Confidence: 🟡 medium',
      '   - Risks:',
      '     - the client may find it too loose',
      '     - hard to keep across authors',
    ].join('\n'),
  },
  assumption: {
    folder: 'assumptions',
    fields: {
      id: '20261113-hero',
      by: 'conductor',
      to: 'lead-developer',
      files: 'apps/web/app/pages/index.vue',
      date: '2026-11-13',
    },
    body: [
      'Placeholder hero copy.',
      '',
      '## Context',
      '',
      'The copywriter has not answered.',
    ].join('\n'),
  },
};

// The lead developer's approval, in the frontmatter of brief.md and stack.md:
export const APPROVED = {
  'approved-by': 'lead@example.com',
  'approved': '2026-11-20',
};

// The body of a stack plan, with these script names under its Expected scripts:
export const stackBody = (scripts) => [
  '## Stack',
  '',
  'Nuxt 4.',
  '',
  '## Config',
  '',
  'None.',
  '',
  '## Expected scripts',
  '',
  ...scripts.map((name) => `- \`${name}\``),
  '',
  '## Remodel',
  '',
  'None.',
  '',
  '## App-code changes',
  '',
  'None.',
].join('\n');
