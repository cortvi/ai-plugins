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
const SUMMARY_MAX_CHARS = 160;
// Bytes:
const GIT_MAX_BUFFER = 64 * 1024 * 1024;
const RECORD_SEPARATOR = '\x1e';
const FIELD_SEPARATOR = '\x1f';


const fail = (message) =>
{
  console.error(`status: ${message}`);
  process.exit(1);
};

const byText = (a, b) => Number(a > b) - Number(a < b);

// Case-insensitive first, so `jane@example.com` comes before `Joe`:
const byIdentifier = (a, b) => byText(a.toLowerCase(), b.toLowerCase()) || byText(a, b);

const code = (text) => `\`${text}\``;

const section = (title, lines) => [`## ${title}`, '', ...lines, ''];

const joinBlocks = (blocks) => blocks.flatMap((block, index) => (index === 0 ? block : ['', ...block]));

// A line that is cut at a word when it is too long:
const shorten = (text) => text.length <= SUMMARY_MAX_CHARS ? text : `${text.slice(0, SUMMARY_MAX_CHARS).replace(/\s+\S*$/, '')}...`;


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

// The body as one line: its paragraphs and line breaks joined with spaces.
const flatten = (body) => body.split('\n').map((line) => line.trim()).filter(Boolean).join(' ');

// The first non-empty line of the body, without a heading mark:
const firstLine = (body) => (body.split('\n').map((line) => line.replace(/^#+\s*/, '').trim()).find(Boolean) ?? '');


// Roles: the `roles` of the config, `{ roleType, identifier }` entries that a question or assumption can be addressed to.

// The `roles` list of the config. An unreadable config, or roles that are not a list, hold none and are reported to the Checks:
const readRoleEntries = (text, problems) =>
{
  try {
    const entries = JSON.parse(text)?.roles ?? [];
    if (Array.isArray(entries)) return entries;
    problems.push(`- ${code('roles')} in ${code(CONFIG_PATH)} is not a list.`);
  }
  catch {
    problems.push(`- ${code(CONFIG_PATH)} is not valid JSON.`);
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
      problems.push(`- ${code(`roles[${index}]`)} in ${code(CONFIG_PATH)} is skipped: it needs a string ${code('roleType')} and, if it has one, a string ${code('identifier')}.`);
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


// Waiting on humans:

const buildQuestionLine = ({ data, body, path }) =>
{
  const blocking = data.blocking === 'true' ? ' (blocking)' : '';
  const reference = data.ref ? ` [ref: ${data.ref}]` : '';
  return `- ${data.id}${blocking}: ${flatten(body) || 'no question text'}${reference} (${code(path)})`;
};

const buildWaitingOnHumans = (questions, identifiers) =>
{
  if (questions.length === 0) return ['No open questions.'];

  const recipients = [...new Set(questions.map(({ data }) => data.to || UNASSIGNED))].sort(byText);
  return joinBlocks(recipients.map((recipient) =>
  {
    const own = questions
      .filter(({ data }) => (data.to || UNASSIGNED) === recipient)
      .sort((a, b) => Number(b.data.blocking === 'true') - Number(a.data.blocking === 'true') || byText(a.data.id, b.data.id));
    return [`### ${showRecipient(recipient, identifiers)}`, '', ...own.map(buildQuestionLine)];
  }));
};


// Open assumptions and decisions:

const buildAssumptions = (assumptions, identifiers) =>
{
  if (assumptions.length === 0) return ['No open assumptions.'];

  return assumptions.map(({ data, body, path }) =>
  {
    const files = data.files ? `, files: ${data.files.split(/\s+/).join(' ')}` : '';
    return `- ${data.id}: ${shorten(firstLine(body)) || 'no description'} [to: ${showRecipient(data.to || UNASSIGNED, identifiers)}${files}] (${code(path)})`;
  });
};

const buildDecisions = (decisions) =>
{
  if (decisions.length === 0) return ['No decisions recorded.'];

  return decisions.map(({ data, path }) => `- ${data.id}: ${data.title || data.id} (${code(path)})`);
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
  const noConfigLine = `No commit has added ${code(CONFIG_PATH)} yet, so there is nothing to compare.`;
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

  return commits.map((commit) => `- ${code(commit.hash.slice(0, SHORT_SHA_LENGTH))} ${commit.subject} (${commit.email})`);
};


// Checks:

const buildChecks = (roleProblems) =>
{
  const text = readOptional('package.json');
  const lines = [...(text === null ? ['- No package.json at the project root.'] : checkScripts(text)), ...roleProblems];
  return lines.length > 0 ? lines : ['All checks pass.'];
};

const checkScripts = (text) =>
{
  try {
    const { scripts } = JSON.parse(text);
    return EXPECTED_SCRIPTS
      .filter((name) => !(name in (scripts ?? {})))
      .map((name) => `- package.json has no ${code(name)} script.`);
  }
  catch {
    return ['- package.json is not valid JSON.'];
  }
};


// Main:

const main = () =>
{
  // Only a git root with .project/ qualifies:
  const prefix = tryGit(['rev-parse', '--show-prefix']);
  if (prefix === null) fail('not inside a git repository. Run it from the project root: node .project/scripts/status.mjs');
  if (prefix.trim() !== '') fail('not at the git root. Run it from the project root: node .project/scripts/status.mjs');
  if (!existsSync(PROJECT_DIR)) fail(`no ${PROJECT_DIR}/ folder here. Run /web-agentic-harness:init-harness first.`);

  const roles = loadRoles();
  const lines = [
    '# Status',
    '',
    'Generated by `pnpm status` (`node .project/scripts/status.mjs`). Never edit it by hand.',
    '',
    ...section('Waiting on humans', buildWaitingOnHumans(loadEntries(QUESTIONS_DIR), roles.identifiers)),
    ...section('Open assumptions', buildAssumptions(loadEntries(ASSUMPTIONS_DIR), roles.identifiers)),
    ...section('Decisions', buildDecisions(loadEntries(DECISIONS_DIR))),
    ...section('Out-of-harness changes', buildOutOfHarness()),
    ...section('Checks', buildChecks(roles.problems)),
  ];
  writeFileSync(STATUS_PATH, lines.join('\n'));
};

main();
