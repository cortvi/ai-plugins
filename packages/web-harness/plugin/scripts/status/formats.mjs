// What each kind of record has to look like.

import { existsSync } from 'node:fs';
import { posix } from 'node:path';
import { DATE_FORMAT, PROJECT_DIR } from '../shared/constants.mjs';
import { code } from '../shared/markdown.mjs';
import { ROOT_PACKAGE } from './constants.mjs';
import { CONFIG_LINK } from './links.mjs';
import { splitPackages } from './packages.mjs';
import { isBlocking } from './records.mjs';


const EMAIL_FORMAT = /^\S+@\S+$/;
const BUILT_IN_RECIPIENTS = ['developer', 'lead-developer', 'tech-lead'];
const BASES = ['evidence', 'stakeholder', 'reasoning'];
// The bases that need a `basis-ref`:
const REFERENCED_BASES = ['evidence', 'stakeholder'];
// A path that is not written plainly: it starts with `.`, `..` or `/`, or ends with `/`. A folder has one plain form, so its records group together:
const NOT_PLAIN_PATH = /^(\.\.?(\/|$)|\/)|\/$/;


// Whether a path is the folder of a package of the project, written in its one plain form. The checks run at the project root, as the ones of a record file do:
const isPackageFolder = (path) => !NOT_PLAIN_PATH.test(path) && posix.normalize(path) === path && existsSync(`${path}/package.json`);

// How a frontmatter value is checked: `valid` tells if it is right (given the value, the entry and the role identifiers) and `expected`
// says in a problem what it should be. A field is required unless its rule says when it is `needed` of the entry; a rule with no
// `valid` takes any text:
const RULES = {
  text: {},
  fileName: {
    valid: (value, { path }) => value === posix.basename(path, '.md'),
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
  packages: {
    valid: (value) => value === ROOT_PACKAGE || splitPackages(value).every(isPackageFolder),
    expected: `${code(ROOT_PACKAGE)} or the folders of workspace packages`,
  },
  basisReference: {
    needed: ({ data }) => REFERENCED_BASES.includes(data.basis),
  },
};

// How a section is checked: it needs text when the record has it, and it is required unless its rule says when it is `needed`,
// as for a field. A `last` one comes after every other section the record has:
const SECTION_RULES = {
  required: {},
  whenBlocking: {
    needed: isBlocking,
  },
  // The links of a record, which none needs:
  references: {
    needed: () => false,
    last: true,
  },
};

// What each kind of record has: its `folder`, its frontmatter fields with their rules and its sections, in order, with theirs. A kind
// with an `## Options` section has its options checked too. A kind whose status line shows the text of a section has it as its
// `summary`, with what the line says when it is empty. The same formats are in `output-styles/conductor.md`:
export const RECORD_FORMATS = {
  decision: {
    folder: `${PROJECT_DIR}/decisions`,
    fields: {
      'id': RULES.fileName,
      'title': RULES.text,
      'by': RULES.text,
      'proposed-by': RULES.author,
      'basis': RULES.basis,
      'basis-ref': RULES.basisReference,
      'reversible': RULES.boolean,
      'packages': RULES.packages,
      'date': RULES.date,
    },
    sections: {
      Decision: SECTION_RULES.required,
      Context: SECTION_RULES.required,
      Consequences: SECTION_RULES.required,
      Alternatives: SECTION_RULES.required,
      References: SECTION_RULES.references,
    },
  },
  question: {
    folder: `${PROJECT_DIR}/questions`,
    summary: {
      section: 'Question',
      empty: 'no question text',
    },
    fields: {
      id: RULES.fileName,
      to: RULES.recipient,
      blocking: RULES.boolean,
      packages: RULES.packages,
      date: RULES.date,
    },
    sections: {
      Question: SECTION_RULES.required,
      Blocks: SECTION_RULES.whenBlocking,
      Context: SECTION_RULES.required,
      Options: SECTION_RULES.required,
      References: SECTION_RULES.references,
    },
  },
  assumption: {
    folder: `${PROJECT_DIR}/assumptions`,
    summary: {
      section: 'Assumption',
      empty: 'no description',
    },
    fields: {
      id: RULES.fileName,
      by: RULES.author,
      to: RULES.recipient,
      packages: RULES.packages,
      date: RULES.date,
    },
    sections: {
      Assumption: SECTION_RULES.required,
      Context: SECTION_RULES.required,
      References: SECTION_RULES.references,
    },
  },
};
