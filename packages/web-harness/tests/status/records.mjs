// The question's sections; a blocking question also has a `## Blocks` between its `## Context` and its `## Options`:
const QUESTION_CONTEXT = [
  'Is the tone formal?',
  '',
  '## Context',
  '',
  'The design names none.',
  '',
];
const QUESTION_BLOCKS = [
  '## Blocks',
  '',
  'The footer copy, until the tone is chosen. The header can go on.',
  '',
];
const QUESTION_OPTIONS = [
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
];

// One record of each kind that passes the Checks, as its folder, its fields and its body (a test changes what it checks).
// The file of each is `<folder>/<id>.md`; the question also has the `blockingBody` of a blocking one:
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
    body: [...QUESTION_CONTEXT, ...QUESTION_OPTIONS].join('\n'),
    blockingBody: [...QUESTION_CONTEXT, ...QUESTION_BLOCKS, ...QUESTION_OPTIONS].join('\n'),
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
