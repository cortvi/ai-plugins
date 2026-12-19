import { generatedNote } from '../shared/cli.mjs';
import { KINDS } from './constants.mjs';


export const buildHeader = (name) => [
  '# Test coverage',
  '',
  generatedNote(name),
  '',
  `It lists what each test file covers: the project files it imports, the reason it exists (the \`/** */\` comment at the top of the file) and its \`describe\`, \`it\` and \`test\` titles. Titles are read from the code without running it, so one that is not a plain string is shown as written. ${KINDS.todo.marker} (\`it.todo\`) and ${KINDS.fixme.marker} (\`test.fixme\`) are the known gaps; ${KINDS.skipped.marker} and ${KINDS.only.marker} mark \`.skip\` and \`.only\`.`,
  '',
];
