import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { decisionOf, git, makeFolder, makeRepo, reasonOf, runScript, runScriptRaw } from './helpers.mjs';


const bare = makeFolder();

// Repos for the push rules. `develop` has `origin/HEAD` pointing at `develop`.
const makeBranchRepo = (branch) =>
{
  const root = makeRepo();
  if (branch !== 'main') git(root, ['switch', '--quiet', '-c', branch]);

  return root;
};

const onMain = makeBranchRepo('main');
const onFeature = makeBranchRepo('feat/contact-form');
const onDev = makeBranchRepo('dev');
const onMaster = makeBranchRepo('master');
git(onMaster, ['symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/master']);
const onMainWithOrigin = makeBranchRepo('main');
git(onMainWithOrigin, ['symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/main']);
const onDevelop = makeBranchRepo('develop');
git(onDevelop, ['symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/develop']);
const onDetached = makeBranchRepo('main');
git(onDetached, ['switch', '--quiet', '--detach']);

const toSlashes = (path) => path.replaceAll('\\', '/');

const check = (command, { cwd = onFeature, tool = 'Bash' } = {}) => runScript('shell-guard.mjs', {
  cwd,
  hook_event_name: 'PreToolUse',
  tool_name: tool,
  tool_input: { command },
});

const assertDenied = (commands, pattern, options) =>
{
  for (const command of commands)
  {
    const result = check(command, options);

    assert.equal(result.status, 0, command);
    assert.equal(decisionOf(result), 'deny', command);
    assert.match(reasonOf(result), pattern, command);
  }
};

const assertAllowed = (commands, options) =>
{
  for (const command of commands)
  {
    const result = check(command, options);

    assert.equal(result.status, 0, command);
    assert.equal(decisionOf(result), null, `${command} -> ${reasonOf(result)}`);
  }
};


describe('shell-guard', () =>
{
  describe('git push', () =>
  {
    it('allows pushing a working branch', () =>
    {
      assertAllowed([
        'git push',
        'git push origin',
        'git push -u origin feat/contact-form',
        'git push origin feat/contact-form',
        'git push origin HEAD',
        'git push origin HEAD:feat/contact-form',
        'git push origin feat/contact-form:refs/heads/feat/other',
        'git push --set-upstream origin HEAD',
        'git push --dry-run --verbose origin HEAD',
        'git push --tags',
        'git push origin tag v1.0.0',
        'git push --no-verify origin HEAD',
        'git push -o ci.skip origin HEAD',
        'git push -o main origin HEAD',
        'git push --push-option main origin HEAD',
        'git push --repo origin HEAD',
        'git push --repo=origin feat/contact-form',
        'git push origin -- HEAD',
        'git push origin master-fix',
        'git push origin mainline',
        'git push origin refs/tags/main',
        'git push origin HEAD:refs/for/feat',
      ]);
    });

    it('allows push in any shell form and segment when it is allowed', () =>
    {
      assertAllowed([
        'git status && git push',
        'git -C . push',
        'git -c core.editor=true push -u origin HEAD',
        'bash -c "git push origin HEAD"',
        'pwsh -NoProfile -Command git push origin HEAD',
        '/usr/bin/git push',
        'git.exe push',
        'GIT_TRACE=1 git push',
      ]);
    });

    it('denies force pushes', () =>
    {
      assertDenied([
        'git push -f',
        'git push --force',
        'git push origin feat/x --force',
        'git push --force-with-lease',
        'git push --force-with-lease=feat/x:abc123 origin feat/x',
        'git push --force-if-includes origin feat/x',
        'git push -fu origin feat/x',
        'git push -uf origin feat/x',
        'git push origin +feat/x',
        'git push origin +HEAD:feat/x',
        'git push --forc origin feat/x',
        'git push --force-with origin feat/x',
      ], /force pushes are never allowed/);
    });

    it('denies deletions', () =>
    {
      assertDenied([
        'git push --delete origin feat/x',
        'git push origin --delete feat/x',
        'git push -d origin feat/x',
        'git push -ud origin feat/x',
        'git push --del origin feat/x',
        'git push origin :feat/x',
        'git push origin :refs/heads/feat/x',
        'git push origin :refs/tags/v1.0.0',
        'git push --prune origin',
        'git push origin feat/y :feat/x',
      ], /deleting remote branches or tags/);
    });

    it('denies pushing to the default branch with an explicit refspec', () =>
    {
      assertDenied([
        'git push origin main',
        'git push origin dev',
        'git push origin refs/heads/dev',
        'git push origin HEAD:main',
        'git push origin HEAD:dev',
        'git push origin HEAD:refs/heads/main',
        'git push origin HEAD:heads/main',
        'git push origin feat/x:main',
        'git push origin feat/x:refs/heads/dev',
        'git push -u origin main',
        'git push origin refs/heads/main',
        'git push origin feat/y main',
        'git push --repo origin main',
        'git push origin HEAD:HEAD',
        'git push origin refs/heads/*:refs/heads/*',
        'git push origin feat/*:feat/*',
        'git push -o x origin main',
        'git push -ox origin main',
      ], /main, dev and the default branch are never pushed to/);
    });

    it('denies --all and --mirror, and their prefixes', () =>
    {
      assertDenied([
        'git push --all',
        'git push --all origin',
        'git push --mirror',
        'git push --mirror origin',
        'git push --branches origin',
        'git push --al origin',
        'git push --mir origin',
      ], /main, dev and the default branch are never pushed to/);
    });

    it('denies a bare push while on main, dev or the default branch', () =>
    {
      assertDenied([
        'git push',
        'git push origin',
        'git push -u origin',
        'git push --tags',
        'git push origin HEAD',
        'git push --set-upstream origin HEAD',
      ], /main, dev and the default branch are never pushed to/, { cwd: onMain });
      assertDenied(['git push', 'git push origin', 'git push origin HEAD'], /default branch/, { cwd: onDev });
      assertDenied(['git push', 'git push origin', 'git push origin HEAD'], /default branch/, { cwd: onMaster });
    });

    it('also protects the branch origin/HEAD points to, next to main and dev', () =>
    {
      assertDenied(['git push', 'git push origin develop', 'git push origin HEAD:develop'], /default branch/, { cwd: onDevelop });
      assertDenied(['git push origin main', 'git push origin dev'], /default branch/, { cwd: onDevelop });
      assertAllowed(['git push origin feat/x'], { cwd: onDevelop });
    });

    it('protects master only when origin/HEAD points to it', () =>
    {
      assertDenied(['git push origin master', 'git push origin HEAD:master'], /default branch/, { cwd: onMaster });
      assertAllowed(['git push origin master', 'git push origin HEAD:master'], { cwd: onFeature });
    });

    it('lists a default branch that is main once', () =>
    {
      assertDenied(['git push', 'git push origin main'], /default branch/, { cwd: onMainWithOrigin });
      assertAllowed(['git push origin feat/x'], { cwd: onMainWithOrigin });
    });

    it('treats @, git\'s alias for HEAD, like HEAD', () =>
    {
      assertDenied(['git push origin @', 'git push origin @:main', 'git push origin @:refs/heads/dev', 'git push origin feat/x:@', 'git push origin @:@', 'git push origin @:HEAD'], /default branch/, { cwd: onMain });
      assertDenied(['git push origin @:main', 'git push origin @:dev', 'git push origin feat/x:@', 'git push origin @:@'], /default branch/, { cwd: onFeature });
      assertDenied(['git push origin @'], /default branch/, { cwd: onDev });
      assertDenied(['git push origin @'], /cannot tell which branch/, { cwd: onDetached });
      assertAllowed(['git push origin @', 'git push origin @:feat/x', 'git push origin @:refs/heads/feat/other', 'git push -u origin @'], { cwd: onFeature });
    });

    it('follows git -C, --git-dir and --work-tree to the repo they name', () =>
    {
      assertDenied([`git -C ${toSlashes(onMain)} push`, `git -C "${toSlashes(onMain)}" push origin HEAD`, `git --git-dir=${toSlashes(onMain)}/.git push`], /default branch/, { cwd: onFeature });
      assertDenied([`git --git-dir ${toSlashes(onMain)}/.git --work-tree ${toSlashes(onMain)} push`], /default branch/, { cwd: onFeature });
      assertAllowed([`git -C ${toSlashes(onFeature)} push`, `git -C ${toSlashes(onFeature)} push origin HEAD`], { cwd: onMain });
    });

    it('denies a bare push when git cannot tell the branch', () =>
    {
      assertDenied([
        'git push',
        'git push origin',
        'git push origin HEAD',
        'git push --tags',
      ], /cannot tell which branch/, { cwd: onDetached });
      assertDenied(['git push', 'git push origin HEAD'], /cannot tell which branch/, { cwd: bare });
      assertDenied(['cd ../other && git push', 'pushd sub; git push origin HEAD', 'Set-Location x; git push'], /cannot tell which branch/, { cwd: onFeature });
    });

    it('does not need git for a push that names its branch', () =>
    {
      assertAllowed(['git push origin feat/x', 'cd sub && git push origin feat/x', 'git push -u origin feat/x:feat/x'], { cwd: bare });
      assertAllowed(['git push origin feat/x'], { cwd: onDetached });
      assertDenied(['git push origin main', 'cd sub && git push origin HEAD:main'], /default branch/, { cwd: bare });
    });

    it('denies a push hidden in a segment or another shell', () =>
    {
      assertDenied([
        'git status && git push origin main',
        'git add . || git push --force',
        'echo done; git push origin :feat/x',
        'echo a\ngit push origin main',
        '(git push --force)',
        'echo $(git push origin main)',
        'echo "$(git push origin main)"',
        'git \\\n  push origin main',
        '& git push -f',
        'bash -c "git push origin main"',
        'sh -lc \'git status && git push --force\'',
        'pwsh -NoProfile -Command git push origin main',
        'powershell.exe -Command "git push --delete origin x"',
        'cmd /c git push --mirror',
        'eval "git push -f"',
        'bash -c "bash -c \'git push origin main\'"',
        'sudo -u deploy git push --all',
        'GIT push origin main',
      ], /git push is blocked/);
    });

    it('allows other git commands and text that only mentions push', () =>
    {
      assertAllowed([
        'git status',
        'git pull --rebase',
        'git fetch origin',
        'git log --oneline -5',
        'git -C ../x log',
        'git remote get-url origin',
        'git commit -m "fix git push docs"',
        'git commit -m "a; git push --force"',
        'git commit -m \'one && git push origin main\'',
        'echo "git push -f"',
        'grep -rn "git push" docs',
        'git commit -m "$(cat <<\'EOF\'\nfeat: x\n\ngit push --force is for nobody\nEOF\n)"',
        'cat <<EOF\ngit push -f\nEOF',
      ], { cwd: onMain });
    });

    it('also guards the PowerShell tool', () =>
    {
      assert.equal(decisionOf(check('git push origin main', { tool: 'PowerShell' })), 'deny');
      assert.equal(decisionOf(check('git push origin HEAD', { tool: 'PowerShell' })), null);
    });
  });

  describe('env files', () =>
  {
    it('denies reading .env and .env.* through the shell', () =>
    {
      assertDenied([
        'cat .env',
        'cat .env.local',
        'cat .env.production',
        'cat apps/web/.env',
        'cat ./.env',
        'cat "./.env"',
        'cat < .env',
        'cat<.env',
        'head -n 2 .env',
        'grep KEY .env',
        'grep KEY .env*',
        'source .env',
        'node --env-file=.env server.js',
        'echo hi | tee out.txt && cat .env',
        'bash -c "cat .env"',
        'cat $(echo .env)',
      ], /\.env/);
    });

    it('denies the PowerShell ways of reading them', () =>
    {
      assertDenied([
        'Get-Content .env',
        'Get-Content -Path .env.local',
        'Get-Content -LiteralPath ".env"',
        'gc .\\.env',
        'gc apps\\web\\.env',
        'type .env.production',
        'Get-Content C:\\work\\site\\.env',
        '[IO.File]::ReadAllText(\'.env\')',
      ], /\.env/);
    });

    it('allows .env.example and other files', () =>
    {
      assertAllowed([
        'cat .env.example',
        'cat apps/web/.env.example',
        'Get-Content .env.example',
        'Get-Content apps\\web\\.env.example',
        'type .\\.env.example',
        'cat .envrc',
        'cat README.md',
        'ls -la',
        'git commit -m "document the .env variables"',
        'echo FOO=1 > .env',
        'echo FOO=1 >> apps/web/.env.local',
        'echo "see .env"',
      ]);
    });

    it('still checks the env rules next to an allowed push', () =>
    {
      assertDenied(['git push origin feat/x && cat .env', 'git push origin feat/x .env'], /\.env/);
    });
  });

  describe('where it runs', () =>
  {
    it('is active in a folder that is not a git repo', () =>
    {
      assert.equal(decisionOf(check('git push origin main', { cwd: bare })), 'deny');
      assert.equal(decisionOf(check('cat .env', { cwd: bare })), 'deny');
    });

    it('is active in a project with .project/', () =>
    {
      assert.equal(decisionOf(check('git push', { cwd: onMain })), 'deny');
      assert.equal(decisionOf(check('git status', { cwd: onMain })), null);
    });
  });

  describe('failing closed', () =>
  {
    it('exits 2 on input that is not JSON', () =>
    {
      assert.equal(runScriptRaw('shell-guard.mjs', '{').status, 2);
    });

    it('exits 2 when the tool input has no command', () =>
    {
      const result = runScript('shell-guard.mjs', { cwd: bare, tool_name: 'Bash', tool_input: {} });

      assert.equal(result.status, 2);
    });

    it('exits 2 on a command that nests shells too deeply to check', () =>
    {
      let command = 'echo x';
      for (let level = 0; level < 8; level++) command = `eval ${JSON.stringify(command)}`;

      assert.equal(check(command).status, 2);
    });
  });
});
