// What each kind of record has to look like.

import { DATE_FORMAT } from '../../shared/constants.mjs';
import { code } from '../../shared/markdown.mjs';
import { CONFIG_LINK } from '../links.mjs';


const EMAIL_FORMAT = /^\S+@\S+$/;
const BUILT_IN_RECIPIENTS = ['developer', 'lead-developer', 'tech-lead'];
const BASES = ['evidence', 'stakeholder', 'reasoning'];
// The bases that need a `basis-ref`:
const REFERENCED_BASES = ['evidence', 'stakeholder'];


// How a frontmatter value is checked: `valid` tells if it is right and `expected` says in a problem what it should be. A field
// is required unless its rule says when it is `needed`; a rule with no `valid` takes any text:
const RULES = {
  text: {},
  fileName: {
    valid: (value, { fileId }) => value === fileId,
    expected: 'its file name',
  },
  date: {
    valid: (value) => DATE_FORMAT.test(value),
    expected: 'YYYY-MM-DD',
  },
  boolean: {
    valid: (value) => value === 'true' || value === 'false',
    expected: `${code('true')} or ${code('false')}`,
  },
  recipient: {
    valid: (value, entry, identifiers) => BUILT_IN_RECIPIENTS.includes(value) || identifiers.has(value),
    expected: `${BUILT_IN_RECIPIENTS.map(code).join(', ')} or a ${code('roleType')} in ${CONFIG_LINK}`,
  },
  author: {
    valid: (value) => value === 'conductor' || EMAIL_FORMAT.test(value),
    expected: `an email or ${code('conductor')}`,
  },
  basis: {
    valid: (value) => BASES.includes(value),
    expected: `${BASES.slice(0, -1).map(code).join(', ')} or ${code(BASES.at(-1))}`,
  },
  basisReference: {
    needed: ({ basis }) => REFERENCED_BASES.includes(basis),
  },
};

// How a section is checked: it needs text, and it is required unless its rule says when it is `needed`, as for a field. Only a
// blocking question needs its `## Blocks`:
const SECTION_RULES = {
  required: {},
  whenBlocking: {
    needed: ({ blocking }) => blocking === 'true',
  },
};

// What each kind of record has: its frontmatter fields with their rules and its sections, in order, with theirs. A kind with an
// `## Options` section has its options checked too. The same formats are in `output-styles/conductor.md`:
export const RECORD_FORMATS = {
  decision: {
    fields: {
      'id': RULES.fileName,
      'title': RULES.text,
      'by': RULES.text,
      'proposed-by': RULES.author,
      'basis': RULES.basis,
      'basis-ref': RULES.basisReference,
      'reversible': RULES.boolean,
      'date': RULES.date,
    },
    sections: {
      Decision: SECTION_RULES.required,
      Context: SECTION_RULES.required,
      Consequences: SECTION_RULES.required,
      Alternatives: SECTION_RULES.required,
    },
  },
  question: {
    fields: {
      id: RULES.fileName,
      to: RULES.recipient,
      blocking: RULES.boolean,
      date: RULES.date,
    },
    sections: {
      Question: SECTION_RULES.required,
      Blocks: SECTION_RULES.whenBlocking,
      Context: SECTION_RULES.required,
      Options: SECTION_RULES.required,
    },
  },
  assumption: {
    fields: {
      id: RULES.fileName,
      by: RULES.author,
      to: RULES.recipient,
      files: RULES.text,
      date: RULES.date,
    },
    sections: {
      Assumption: SECTION_RULES.required,
      Context: SECTION_RULES.required,
    },
  },
};
