import { entryText } from '../helpers.mjs';
import { write } from './fixtures.mjs';


// The question's sections; a blocking question also has a `## Blocks` between its `## Question` and its `## Context`:
export const QUESTION_TEXT = [
  '## Question',
  '',
  'Is the tone formal?',
  '',
];
export const QUESTION_CONTEXT = [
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
      'packages': 'root',
      'date': '2026-11-04',
    },
    body: [
      '## Decision',
      '',
      'The font is self-hosted.',
      '',
      '## Context',
      '',
      'The font loads from a third party.',
      '',
      '## Consequences',
      '',
      'The font files live in the repo.',
      '',
      '## Alternatives',
      '',
      '- Keep the third party: one less file to maintain.',
    ].join('\n'),
  },
  question: {
    folder: 'questions',
    fields: {
      id: '20261112-icons',
      to: 'developer',
      blocking: 'false',
      packages: 'root',
      date: '2026-11-12',
    },
    body: [...QUESTION_TEXT, ...QUESTION_CONTEXT, ...QUESTION_OPTIONS].join('\n'),
    blockingBody: [...QUESTION_TEXT, ...QUESTION_BLOCKS, ...QUESTION_CONTEXT, ...QUESTION_OPTIONS].join('\n'),
  },
  assumption: {
    folder: 'assumptions',
    fields: {
      id: '20261113-hero',
      by: 'conductor',
      to: 'lead-developer',
      packages: 'root',
      date: '2026-11-13',
    },
    body: [
      '## Assumption',
      '',
      'Placeholder hero copy.',
      '',
      '## Context',
      '',
      'The copywriter has not answered.',
    ].join('\n'),
  },
};


// Writes a record of a kind into a project's folder for it, as `<id>.md`; `fileId` names the file when it isn't the id:
export const writeRecord = (root, kind, fields, body, fileId = fields.id) => write(root, `.project/${RECORDS[kind].folder}/${fileId}.md`, entryText(fields, body));
