// Out-of-harness changes.

import { CONFIG_PATH, PROJECT_DIR } from '../../shared/constants.mjs';
import { tryGit } from '../../shared/git.mjs';
import { code, escapeMarkdown } from '../../shared/markdown.mjs';
import { CONFIG_LINK } from '../links.mjs';


// The value stays on the trailer's line (`\s` would cross a newline):
const HARNESS_TRAILER = /^(Task|Setup):[ \t]*\S/im;
const REVIEWED_TRAILER = /^Reviewed:[ \t]*(.+)$/gim;
const BOT_PATTERN = /\[bot\]|dependabot|renovate/i;
const UNREADABLE_LINE = 'The git history could not be read, so the out-of-harness changes are unknown.';
const SHALLOW_LINE = 'This is a shallow clone, so the out-of-harness changes cannot be listed. Fetch the full history first.';

const SHORT_SHA_LENGTH = 7;
// Shorter prefixes would match too many commits:
const MIN_REVIEWED_LENGTH = 4;
const RECORD_SEPARATOR = '\x1e';
const FIELD_SEPARATOR = '\x1f';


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

// Whether HEAD names a commit:
const hasCommits = () => tryGit(['rev-parse', '--verify', '--quiet', 'HEAD']) !== null;

// `isShallow` is whether the repository is a shallow clone, which lacks the history to compare:
export const buildOutOfHarness = (isShallow) =>
{
  if (isShallow) return [SHALLOW_LINE];

  // The commit that added the config marks where the harness starts. The log fails in a repo with no commits, which has none, and
  // in one whose history can't be read:
  const noConfigLine = `No commit has added ${CONFIG_LINK} yet, so there is nothing to compare.`;
  const configLog = tryGit(['log', '--diff-filter=A', '--format=%H', '-1', '--', CONFIG_PATH]);
  if (configLog === null) return [hasCommits() ? UNREADABLE_LINE : noConfigLine];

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
