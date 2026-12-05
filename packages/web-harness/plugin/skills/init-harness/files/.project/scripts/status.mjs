// Writes .project/status.md from the project's files and git history. Zero dependencies.
// Run from the project root: node .project/scripts/status.mjs
// Deterministic on purpose: no branch, HEAD sha or timestamp, and everything sorted,
// so regenerating with no real change leaves git clean.

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';


const PROJECT_DIR = '.project';
const DECISIONS_DIR = `${PROJECT_DIR}/decisions`;
const QUESTIONS_DIR = `${PROJECT_DIR}/questions`;
const ASSUMPTIONS_DIR = `${PROJECT_DIR}/assumptions`;
const CONFIG_PATH = `${PROJECT_DIR}/config.json`;
const STATUS_PATH = `${PROJECT_DIR}/status.md`;

// Scripts the Machine gate expects in package.json:
const EXPECTED_SCRIPTS = ['lint', 'lint:fix', 'typecheck', 'test', 'test:e2e'];

// The value stays on the trailer's line (`\s` would cross a newline):
const HARNESS_TRAILER = /^(Task|Setup|Cleanup):[ \t]*\S/im;
const REVIEWED_TRAILER = /^Reviewed:[ \t]*(.+)$/gim;
const BOT_PATTERN = /\[bot\]|dependabot|renovate/i;
const FRONTMATTER_FENCE = '---';
const UNASSIGNED = 'unassigned';
const README_FILE = 'README.md';
const UNREADABLE_LINE = 'The git history could not be read, so the out-of-harness changes are unknown.';
const SHALLOW_LINE = 'This is a shallow clone, so the out-of-harness changes cannot be listed. Fetch the full history first.';

const SHORT_SHA_LENGTH = 7;
// Shorter prefixes would match too many commits:
const MIN_REVIEWED_LENGTH = 4;
// Bytes:
const GIT_MAX_BUFFER = 64 * 1024 * 1024;
const RECORD_SEPARATOR = '\x1e';
const FIELD_SEPARATOR = '\x1f';

// One emoji, one meaning (the list is in .claude/skills/web-harness/emoji.md):
const HEADINGS = {
  waiting: '⏳ Waiting on humans',
  assumptions: '🤔 Open assumptions',
  decisions: '📌 Decisions',
  outOfHarness: '🔀 Out-of-harness changes',
  checks: '🩺 Checks',
};
const RECIPIENT_MARKER = '👤';
const BLOCKING_MARKER = '🚨 **Blocking**';
const REFERENCE_MARKER = '↪';
const FILE_MARKER = '📄';
const PROBLEM_MARKER = '⚠️';
const PASS_MARKER = '✅';
const SEPARATOR = ' · ';

// A code span: a run of backticks, the text and a run of as many. Authors write them on purpose, so they stay as written:
const CODE_SPAN = /(?<!`)(`+)(?!`)([\s\S]*?[^`])\1(?!`)/g;
// What Markdown reads as markup in a line of text (`&` only where it would start an entity):
const MARKUP = /[\\*_[\]<>#~]|&(?=#?\w+;)/g;
// `<`, `>` and an entity's `&` become entities, which every viewer shows as written; the rest get a backslash:
const ENTITIES = {
  '<': '&lt;',
  '>': '&gt;',
  '&': '&amp;',
};


const fail = (message) =>
{
  console.error(`status: ${message}`);
  process.exit(1);
};

const byText = (a, b) => Number(a > b) - Number(a < b);

// Case-insensitive first, so `jane@example.com` comes before `Joe`:
const byIdentifier = (a, b) => byText(a.toLowerCase(), b.toLowerCase()) || byText(a, b);

const code = (text) => `\`${text}\``;

const escapeChar = (char) => ENTITIES[char] ?? `\\${char}`;

// Text from a record, a commit or the config, as one line of Markdown that shows as written: the markup characters are
// escaped outside the code spans, and so is what would turn the line into a list item:
const escapeMarkdown = (text) =>
{
  let result = '';
  let end = 0;
  for (const span of text.matchAll(CODE_SPAN))
  {
    result += text.slice(end, span.index).replace(MARKUP, escapeChar) + span[0];
    end = span.index + span[0].length;
  }

  result += text.slice(end).replace(MARKUP, escapeChar);
  return result.replace(/^(\d+)([.)])/, '$1\\$2').replace(/^[-+]/, '\\$&');
};

// A link to a file, with its path as written from the folder of status.md (`/` separators); the target is URL-encoded:
const link = (text, path) => `[${text}](${path.split('/').map((part) => encodeURIComponent(part).replace(/[()]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`)).join('/')})`;

// The path of a file of the project, from status.md (which sits in `.project/`):
const fromProject = (path) => (path.startsWith(`${PROJECT_DIR}/`) ? path.slice(PROJECT_DIR.length + 1) : `../${path}`);

const CONFIG_LINK = link(code(CONFIG_PATH), fromProject(CONFIG_PATH));
const PACKAGE_LINK = link(code('package.json'), fromProject('package.json'));

const section = (title, lines) => [`## ${title}`, '', ...lines, ''];

const joinBlocks = (blocks) => blocks.flatMap((block, index) => (index === 0 ? block : ['', ...block]));


// Git and files:

// `core.quotepath=false` keeps git from quoting non-ASCII paths in what it lists:
const git = (args) => execFileSync('git', ['-c', 'core.quotepath=false', ...args], {
  encoding: 'utf8',
  maxBuffer: GIT_MAX_BUFFER,
  stdio: ['ignore', 'pipe', 'pipe'],
});

const tryGit = (args) =>
{
  try {
    return git(args);
  }
  catch {
    return null;
  }
};

// The text of a file with `\n` line endings and no byte order mark (PowerShell 5.1 writes one):
const readText = (path) => readFileSync(path, 'utf8').replace(/^﻿/, '').replace(/\r\n/g, '\n');

const readOptional = (path) =>
{
  if (!existsSync(path)) return null;
  return readText(path);
};

// The `.md` files of a folder, sorted, without its README; a missing folder holds none:
const listMarkdown = (dir) =>
{
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((name) => name.endsWith('.md') && name !== README_FILE).sort(byText);
};


// Frontmatter: flat `key: value` lines between two `---` fences.

const cleanValue = (raw) =>
{
  const value = raw.trim();
  const quoted = value.match(/^(["'])(.*?)\1/);
  if (quoted) return quoted[2];
  return value.replace(/(^|\s)#.*$/, '').trim();
};

const parseFrontmatter = (text) =>
{
  const lines = text.split('\n');
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === FRONTMATTER_FENCE);
  if (lines[0].trim() !== FRONTMATTER_FENCE || end === -1)
  {
    return {
      data: {},
      body: text,
    };
  }

  const data = {};
  for (const line of lines.slice(1, end))
  {
    const match = line.match(/^([A-Za-z][\w-]*):(.*)$/);
    if (match) data[match[1]] = cleanValue(match[2]);
  }
  return {
    data,
    body: lines.slice(end + 1).join('\n'),
  };
};


// Decisions, questions and assumptions: one file each.

// Every entry of a folder with its frontmatter, its body and its path. The id falls back to the file name:
const loadEntries = (dir) => listMarkdown(dir).map((file) =>
{
  const { data, body } = parseFrontmatter(readText(`${dir}/${file}`));
  data.id ||= file.replace(/\.md$/, '');
  return {
    data,
    body: body.trim(),
    path: `${dir}/${file}`,
  };
}).sort((a, b) => byText(a.data.id, b.data.id));

// A line that opens a section of the body (`## Context`), `###` and deeper too; a single `#` is the record's title:
const SECTION_HEADING = /^\s*#{2,}\s/;

// The record's own text, before its sections, as one line: its paragraphs and line breaks joined with spaces, without the
// heading mark of a leading `# Title`:
const ownText = (body) =>
{
  const lines = body.split('\n');
  const sections = lines.findIndex((line) => SECTION_HEADING.test(line));
  return lines.slice(0, sections === -1 ? lines.length : sections).map((line) => line.replace(/^\s*#+\s+/, '').trim()).filter(Boolean).join(' ');
};


// Roles: the `roles` of the config, `{ roleType, identifier }` entries that a question or assumption can be addressed to.

// The `roles` list of the config. An unreadable config, or roles that are not a list, hold none and are reported to the Checks:
const readRoleEntries = (text, problems) =>
{
  try {
    const entries = JSON.parse(text)?.roles ?? [];
    if (Array.isArray(entries)) return entries;
    problems.push(`${code('roles')} in ${CONFIG_LINK} is not a list.`);
  }
  catch {
    problems.push(`${CONFIG_LINK} is not valid JSON.`);
  }
  return [];
};

// The identifiers of each roleType, and the problems the Checks must report. A missing config holds no roles.
// An entry without a string `roleType`, or with a non-string `identifier`, is skipped:
const loadRoles = () =>
{
  const identifiers = new Map();
  const problems = [];
  const text = readOptional(CONFIG_PATH);

  (text === null ? [] : readRoleEntries(text, problems)).forEach((entry, index) =>
  {
    const { roleType, identifier } = entry ?? {};
    if (typeof roleType !== 'string' || (identifier !== undefined && typeof identifier !== 'string'))
    {
      problems.push(`${code(`roles[${index}]`)} in ${CONFIG_LINK} is skipped: it needs a string ${code('roleType')} and, if it has one, a string ${code('identifier')}.`);
      return;
    }

    const known = identifiers.get(roleType) ?? [];
    if (identifier?.trim()) known.push(identifier.trim());
    identifiers.set(roleType, known);
  });
  return {
    identifiers,
    problems,
  };
};

// A recipient with the identifiers of its roles, when it names a roleType: `copywriter (jane@example.com, Joe)`.
const showRecipient = (recipient, identifiers) =>
{
  const known = [...new Set(identifiers.get(recipient) ?? [])].sort(byIdentifier);
  return known.length > 0 ? `${recipient} (${known.join(', ')})` : recipient;
};


// Links to the records and the files they name:

// The kind and the link target of each record id, to resolve a `ref`; `folders` maps a kind to its entries.
// The first folder wins when an id repeats:
const mapRecords = (folders) => new Map(Object.entries(folders)
  .flatMap(([kind, entries]) => entries.map(({ data, path }) => [data.id, {
    kind,
    target: fromProject(path),
  }]))
  .reverse());

const linkRecord = ({ data, path }) => link(escapeMarkdown(data.id), fromProject(path));

// A `ref` is a record id or a path, and the line says which; one that is neither is shown as code:
const showReference = (reference, records) =>
{
  const record = records.get(reference);
  if (record) return `${REFERENCE_MARKER} About ${record.kind} ${link(escapeMarkdown(reference), record.target)}`;
  if (existsSync(reference)) return `${REFERENCE_MARKER} About file ${link(escapeMarkdown(reference), fromProject(reference))}`;

  return `${REFERENCE_MARKER} About ${code(reference)}`;
};

const showFile = (path) =>
{
  if (!existsSync(path)) return `${PROBLEM_MARKER} ${code(path)}`;

  const name = path.replace(/\/+$/, '').split('/').at(-1);
  return `${FILE_MARKER} ${link(escapeMarkdown(name), fromProject(path))}`;
};


// Waiting on humans:

// A bullet whose lines each show on their own line: the next ones are indented to stay in the item, and every line but the
// last ends with a backslash hard break (a text that ends in a backslash was escaped to two, so the break still follows):
const buildItem = (lines) => lines.map((line, index) => `${index === 0 ? '- ' : '  '}${line}${index < lines.length - 1 ? '\\' : ''}`);

// A bullet with its link, the question under it, and what it is about last:
const buildQuestion = (question, records) =>
{
  const { data, body } = question;
  const meta = [
    ...(data.blocking === 'true' ? [BLOCKING_MARKER] : []),
    linkRecord(question),
  ];
  return buildItem([
    meta.join(SEPARATOR),
    escapeMarkdown(ownText(body) || 'no question text'),
    ...(data.ref ? [showReference(data.ref, records)] : []),
  ]);
};

const buildWaitingOnHumans = (questions, identifiers, records) =>
{
  if (questions.length === 0) return ['No open questions.'];

  const recipients = [...new Set(questions.map(({ data }) => data.to || UNASSIGNED))].sort(byText);
  return joinBlocks(recipients.map((recipient) =>
  {
    const own = questions
      .filter(({ data }) => (data.to || UNASSIGNED) === recipient)
      .sort((a, b) => Number(b.data.blocking === 'true') - Number(a.data.blocking === 'true') || byText(a.data.id, b.data.id));
    return [`### ${RECIPIENT_MARKER} ${escapeMarkdown(showRecipient(recipient, identifiers))}`, '', ...own.flatMap((question) => buildQuestion(question, records))];
  }));
};


// Open assumptions and decisions:

const buildAssumption = (assumption, identifiers) =>
{
  const { data, body } = assumption;
  const heading = [
    linkRecord(assumption),
    ...(data.by ? [`by ${escapeMarkdown(data.by)}`] : []),
    `confirms: **${escapeMarkdown(showRecipient(data.to || UNASSIGNED, identifiers))}**`,
  ];
  const files = (data.files ?? '').split(/\s+/).filter(Boolean).map(showFile);
  return buildItem([
    heading.join(SEPARATOR),
    escapeMarkdown(ownText(body) || 'no description'),
    ...(files.length > 0 ? [files.join(SEPARATOR)] : []),
  ]);
};

const buildAssumptions = (assumptions, identifiers) =>
{
  if (assumptions.length === 0) return ['No open assumptions.'];

  return assumptions.flatMap((assumption) => buildAssumption(assumption, identifiers));
};

const buildDecisions = (decisions) =>
{
  if (decisions.length === 0) return ['No decisions recorded.'];

  return decisions.map((decision) => `- ${linkRecord(decision)}${SEPARATOR}${escapeMarkdown(decision.data.title || decision.data.id)}`);
};


// Out-of-harness changes:

const parseCommit = (record) =>
{
  const [hash, name, email, subject, trailers, files] = record.split(FIELD_SEPARATOR);
  return {
    hash,
    name,
    email,
    subject,
    trailers,
    files: files.split('\n').filter(Boolean),
  };
};

const isProjectOnly = (files) => files.length > 0 && files.every((file) => file.startsWith(`${PROJECT_DIR}/`));

// The shas named in the `Reviewed:` trailers of the given commits, as written:
const collectReviewed = (commits) => commits
  .flatMap((commit) => [...commit.trailers.matchAll(REVIEWED_TRAILER)])
  .flatMap((match) => match[1].split(/[\s,]+/))
  .filter((sha) => sha.length >= MIN_REVIEWED_LENGTH);

const buildOutOfHarness = () =>
{
  // A shallow clone lacks the history to compare:
  if (tryGit(['rev-parse', '--is-shallow-repository'])?.trim() === 'true') return [SHALLOW_LINE];

  // The commit that added the config marks where the harness starts (a repo with no commits has none):
  const noConfigLine = `No commit has added ${CONFIG_LINK} yet, so there is nothing to compare.`;
  if (tryGit(['rev-parse', '--verify', '--quiet', 'HEAD']) === null) return [noConfigLine];

  const configLog = tryGit(['log', '--diff-filter=A', '--format=%H', '--', CONFIG_PATH]);
  if (configLog === null) return [UNREADABLE_LINE];

  const [configCommit] = configLog.trim().split('\n');
  if (!configCommit) return [noConfigLine];

  const format = ['%x1e%H', '%an', '%ae', '%s', '%(trailers:only,unfold)', ''].join('%x1f');
  const log = tryGit(['log', '--no-merges', '--no-renames', '--reverse', '--name-only', `--format=${format}`, `${configCommit}..HEAD`]);
  if (log === null) return [UNREADABLE_LINE];

  const all = log.split(RECORD_SEPARATOR).filter(Boolean).map(parseCommit);
  const reviewed = collectReviewed(all);

  const commits = all
    .filter((commit) => !HARNESS_TRAILER.test(commit.trailers))
    .filter((commit) => !BOT_PATTERN.test(`${commit.name} <${commit.email}>`))
    .filter((commit) => !isProjectOnly(commit.files))
    .filter((commit) => !reviewed.some((sha) => commit.hash.startsWith(sha)));
  if (commits.length === 0) return ['No out-of-harness changes.'];

  return commits.map((commit) => `- ${code(commit.hash.slice(0, SHORT_SHA_LENGTH))} ${escapeMarkdown(commit.subject)} (${escapeMarkdown(commit.email)})`);
};


// Checks:

const buildChecks = (roleProblems) =>
{
  const text = readOptional('package.json');
  const problems = [...(text === null ? ['No package.json at the project root.'] : checkScripts(text)), ...roleProblems];
  return problems.length > 0 ? problems.map((problem) => `- ${PROBLEM_MARKER} ${problem}`) : [`${PASS_MARKER} All checks pass.`];
};

const checkScripts = (text) =>
{
  try {
    const { scripts } = JSON.parse(text);
    return EXPECTED_SCRIPTS
      .filter((name) => !(name in (scripts ?? {})))
      .map((name) => `${PACKAGE_LINK} has no ${code(name)} script.`);
  }
  catch {
    return [`${PACKAGE_LINK} is not valid JSON.`];
  }
};


// Main:

const main = () =>
{
  // Only a git root with .project/ qualifies:
  const prefix = tryGit(['rev-parse', '--show-prefix']);
  if (prefix === null) fail('not inside a git repository. Run it from the project root: node .project/scripts/status.mjs');
  if (prefix.trim() !== '') fail('not at the git root. Run it from the project root: node .project/scripts/status.mjs');
  if (!existsSync(PROJECT_DIR)) fail(`no ${PROJECT_DIR}/ folder here. Run /web-harness:init-harness first.`);

  const roles = loadRoles();
  const questions = loadEntries(QUESTIONS_DIR);
  const assumptions = loadEntries(ASSUMPTIONS_DIR);
  const decisions = loadEntries(DECISIONS_DIR);
  const records = mapRecords({
    decision: decisions,
    question: questions,
    assumption: assumptions,
  });
  const lines = [
    '# Status',
    '',
    '*Generated by `pnpm status` (`node .project/scripts/status.mjs`). Never edit it by hand.*',
    '',
    ...section(HEADINGS.waiting, buildWaitingOnHumans(questions, roles.identifiers, records)),
    ...section(HEADINGS.assumptions, buildAssumptions(assumptions, roles.identifiers)),
    ...section(HEADINGS.decisions, buildDecisions(decisions)),
    ...section(HEADINGS.outOfHarness, buildOutOfHarness()),
    ...section(HEADINGS.checks, buildChecks(roles.problems)),
  ];
  writeFileSync(STATUS_PATH, lines.join('\n'));
};

main();
