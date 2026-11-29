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

    it('denies a refspec with a variable, a substitution or a brace expansion: the branch is unknown', () =>
    {
      assertDenied([
        'git push origin $(git branch --show-current)',
        'git push origin "$(git branch --show-current)"',
        'git push origin `git branch --show-current`',
        'git push origin "`git branch --show-current`"',
        'git push origin HEAD:`whoami`',
        'git push origin refs/heads/`whoami`',
        'git push -u origin `git branch --show-current` 2>&1',
        'git push origin $BRANCH',
        'git push origin ${BRANCH}',
        'git push origin "${BRANCH}"',
        'git push origin HEAD:$BRANCH',
        'git push -u origin "refs/heads/$(whoami)"',
        'git push origin {main,feat/x}',
        'git push origin feat/{a,b}',
      ], /cannot tell which branch/);
      assertDenied(['git push origin $env:BRANCH', 'git push origin "$($b)"'], /cannot tell which branch/, { tool: 'PowerShell' });
    });

    it('keeps every word of an unquoted substitution next to a command, so none is lost', () =>
    {
      assertDenied(['git push origin `git branch --show-current` && echo done', 'echo `date` && git push origin main'], /git push is blocked/);
      assertDenied([
        'git push --force `echo origin`',
        'git push `echo origin` --force',
        'git push $(echo origin) --force',
        'git push "$(echo origin)" --force',
        'git push $(echo origin; echo x) --force',
        'git push $(echo $(echo origin)) --force',
        'git push `echo origin` $(echo x) --force',
      ], /force pushes/);
      assertDenied(['git push `echo origin` main'], /default branch/, { cwd: onFeature });
      assertAllowed(['echo `date`; git push origin feat/x', 'git push origin feat/x && echo `date`']);
    });

    it('reads { and } as a group only when they are words of their own', () =>
    {
      assertDenied([
        '{ git push --force; }',
        'echo hi; { git push origin main; }',
        '{\ngit push origin main\n}',
        'ls && { git push origin main ; }',
      ], /git push is blocked/);
      assertAllowed(['{ git status; }', 'echo ${#name}', 'echo ${name:-x}'], { cwd: onMain });
    });

    it('still gives the force and delete reasons before the unknown one', () =>
    {
      assertDenied(['git push --force origin $BRANCH', 'git push origin +$BRANCH'], /force pushes/);
      assertDenied(['git push origin :$BRANCH'], /deleting remote branches/);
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

  describe('how the command line is read', () =>
  {
    describe('redirect descriptors', () =>
    {
      it('does not read the number of 2>&1 and its kin as a refspec', () =>
      {
        assertDenied([
          'git push origin 2>&1',
          'git push 2>&1',
          'git push origin 2>/dev/null',
          'git push origin 2>>log.txt',
          'git push origin 1>out.txt 2>&1',
          'git push origin &>/dev/null',
          'git push origin 2>&1 | tail -n 3',
          'git push -u origin 2>&1; echo done',
        ], /main, dev and the default branch are never pushed to/, { cwd: onMain });
        assertDenied(['git push origin 2>&1', 'git push origin *>&1', 'git push 3>log.txt'], /default branch/, { cwd: onMain, tool: 'PowerShell' });
        assertAllowed(['git push origin 2>&1', 'git push origin 2>/dev/null', 'git push origin &>/dev/null', 'git push origin feat/x 2>&1'], { cwd: onFeature });
      });

      it('reads a number that does not touch the redirect as an argument', () =>
      {
        assertAllowed(['git push origin 2 >out.txt', 'git push origin 2 2>&1'], { cwd: onMain });
        assertDenied(['git push origin main 2>&1', 'git push origin 2 main >log.txt'], /default branch/, { cwd: onFeature });
      });

      it('does not read a descriptor as the target of an env rule or an argument of another command', () =>
      {
        assertDenied(['cat .env 2>&1', 'cat .env 2>/dev/null', 'cat 0<.env'], /\.env/);
        assertAllowed(['cat README.md 2>&1', 'ls .env.example 2>&1', 'git status 2>&1']);
      });
    });

    describe('comments', () =>
    {
      it('ends a comment at the line break, so an apostrophe in it opens no quote', () =>
      {
        assertDenied([
          '# don\'t push yet\ngit push origin main',
          'echo hi # it\'s done\ngit push --force',
          'git status # "quoted\ngit push origin :feat/x',
          'git push origin main # ship it',
          'git push origin main #',
        ], /git push is blocked/);
        assertDenied(['# don\'t push yet\ngit push origin main', 'git push origin main # ship it'], /default branch/, { tool: 'PowerShell' });
      });

      it('does not read a command that is only in a comment', () =>
      {
        assertAllowed([
          'ls # git push origin main',
          'echo hi # git push --force',
          '# git push -f\nls',
          'git status #git push --force',
          'cat README.md # not .env',
        ], { cwd: onMain });
        assertAllowed(['ls # git push origin main', '# git push -f\nls'], { cwd: onMain, tool: 'PowerShell' });
      });

      it('reads a # inside a word, after $ or in quotes as it is', () =>
      {
        assertDenied([
          'echo a#b; git push origin main',
          'echo $#; git push origin main',
          'echo ${#name} ; git push origin main',
          'echo "# not a comment"; git push --force',
          'git push origin feat/x#1; git push origin main',
        ], /git push is blocked/);
      });

      it('skips PowerShell block comments, and no longer reads their end as a redirect', () =>
      {
        const powershell = { tool: 'PowerShell' };

        assertAllowed([
          'git status <# git push origin main #> ; ls',
          'git <# git push --force #> status',
          'git <# one\ngit push origin main\ntwo #> status',
        ], { cwd: onMain, ...powershell });
        assertDenied([
          '<# it\'s a note #> git push origin main',
          'git push origin main <# note #>',
          '<# it\'s a note #>\ngit push --force',
        ], /git push is blocked/, powershell);
        assertDenied(['<# note #> Get-Content .env'], /\.env/, powershell);
      });
    });

    describe('quotes per shell', () =>
    {
      const bash = { tool: 'Bash' };
      const powershell = { tool: 'PowerShell' };

      it('reads a backslash before a quote as an escape in Bash and as a plain character in PowerShell', () =>
      {
        const command = 'echo "x\\" ; git push --force ; "';

        assertAllowed([command], bash);
        assertDenied([command], /force pushes/, powershell);
      });

      it('does not let a path that ends in a backslash swallow the rest of a PowerShell command', () =>
      {
        assertDenied([
          'Test-Path "C:\\proj\\" ; git push --force',
          'Test-Path \'C:\\proj\\\' ; git push origin main',
          'Join-Path "a\\" "b" ; git push -f',
          'Set-Location "C:\\proj\\"; git push --delete origin feat/x',
          'Test-Path "C:\\proj\\"\ngit push origin main',
        ], /git push is blocked/, powershell);
      });

      it('reads a backslash outside quotes as an escape in Bash and as a plain character in PowerShell', () =>
      {
        assertDenied(['echo don\\\'t; git push origin main', 'echo a\\ b; git push -f'], /git push is blocked/, bash);
        assertDenied(['cat C:\\proj\\.env', 'cat .\\.env'], /\.env/, powershell);
        assertAllowed(['find . -name x -exec echo {} \\;'], bash);
      });

      it('reads a doubled quote in PowerShell strings as a quote, and the backtick as an escape', () =>
      {
        assertAllowed([
          'Write-Output "say ""hi""; git push --force"',
          'Write-Output \'it\'\'s; git push --force\'',
          'Write-Output "a `" ; git push --force ; b"',
          'Write-Output "cost: `$5 ; git push --force"',
        ], powershell);
        assertDenied([
          'Write-Output "say ""hi"" "; git push --force',
          'Write-Output \'it\'\'s\'; git push --force',
          'Write-Output "a `" b"; git push --force',
        ], /force pushes/, powershell);
      });

      it('continues a PowerShell line after a backtick', () =>
      {
        assertDenied(['git `\n  push origin main', 'git push `\r\n  --force'], /git push is blocked/, powershell);
        assertAllowed(['git `\n  status'], powershell);
      });

      it('reads here-strings as one word, with the closing marker at the start of a line', () =>
      {
        assertAllowed([
          'git commit -m @\'\nit\'s done ; git push --force\n\'@',
          'git commit -m @"\nit\'s done ; git push --force\n"@',
          'git commit -m @\'\r\nline ; git push origin main\r\n\'@\r\ngit status',
          'git commit -m @\'\n\'@',
          'git commit -m @\'\nan inner \'@ marker ; git push -f\n\'@',
        ], { ...powershell, cwd: onMain });
        assertDenied([
          'git commit -m @\'\ntext\n\'@\ngit push origin main',
          'git commit -m @"\nbump $(git push origin main)\n"@',
        ], /git push is blocked/, powershell);
      });
    });

    describe('substitutions in double quotes', () =>
    {
      it('reads only the substitution, not the rest of the string', () =>
      {
        assertAllowed([
          'git commit -m "bump $(date) ; git push --force ok"',
          'git commit -m "bump `date` ; git push origin main"',
          'git commit -m "bump $(date +%F) and $(whoami); git push -f"',
          'echo "$(echo "a ; b") ; git push --force"',
          'echo "$(echo \\"a\\") ; git push --force"',
          'echo "$(printf \'%s)\' x) ; git push --force"',
          'git commit -m "no substitution ; git push origin main"',
        ], { cwd: onMain });
        assertAllowed(['git commit -m "bump $(date) ; git push --force ok"', 'git commit -m "bump $(Get-Date -f yyyy) ; git push origin main"'], { cwd: onMain, tool: 'PowerShell' });
      });

      it('still checks what is inside the substitution, nested ones included', () =>
      {
        assertDenied([
          'git commit -m "x $(git push origin main) y"',
          'git commit -m "x `git push --force` y"',
          'echo "$(echo $(git push -f))"',
          'echo "a $(echo "b $(git push origin main)")"',
          'echo "$(git push origin :feat/x) ; ok"',
          'echo "$(cat .env)"',
          'echo "a ; b $(git push -f"',
        ], /git push is blocked|\.env/);
        assertDenied(['git commit -m "x $(git push origin main) y"', 'echo "$(echo "$(git push -f)")"'], /git push is blocked/, { tool: 'PowerShell' });
      });

      it('reads a backtick in PowerShell as an escape, and an escaped $ as text', () =>
      {
        assertAllowed(['Write-Output "`$(git push --force)"', 'echo "a `` `$(git push origin main)"'], { cwd: onMain, tool: 'PowerShell' });
        assertAllowed(['echo "\\$(git push --force)"', 'echo "\\`git push --force\\`"'], { cwd: onMain });
      });
    });

    describe('shell wrappers', () =>
    {
      it('reads the command of bash -c in Bash syntax, also from PowerShell', () =>
      {
        const wrapped = 'wsl -e bash -lc \'git commit -m "a; git push --force" && git push origin main\'';

        assertDenied([wrapped], /default branch/, { tool: 'PowerShell' });
        assertAllowed(['wsl -e bash -lc \'git commit -m "a; git push --force"\'', 'wsl bash -c "git status"'], { tool: 'PowerShell' });
        assertDenied([wrapped], /default branch/, { tool: 'Bash' });
      });

      it('reads the command of pwsh and powershell in PowerShell syntax, also from Bash', () =>
      {
        assertDenied([
          'pwsh -NoProfile -Command \'Test-Path "C:\\proj\\" ; git push --force\'',
          'powershell.exe -Command \'Join-Path "a\\" "b"; git push origin main\'',
          'pwsh -c \'Write-Output "say ""x"" "; git push -f\'',
        ], /git push is blocked/, { tool: 'Bash' });
        assertAllowed(['pwsh -Command \'Write-Output "say ""hi""; git push --force"\''], { tool: 'Bash' });
      });

      it('takes every abbreviation of -Command, in any case', () =>
      {
        for (const flag of ['-c', '-co', '-com', '-comm', '-comma', '-comman', '-command', '-Command', '-COMMAND', '-CoMmAnD'])
        {
          assertDenied([`pwsh -NoProfile ${flag} "git push origin main"`, `powershell ${flag} 'git push --force'`], /git push is blocked/);
        }
      });

      it('does not take a flag that is not an abbreviation of -Command for it', () =>
      {
        assertAllowed([
          'pwsh -NoProfile -File build.ps1',
          'pwsh -ExecutionPolicy Bypass -commandx "git push origin main"',
          'pwsh -ConfigurationName x "git push origin main"',
        ]);
      });

      it('unwraps iex and Invoke-Expression like eval', () =>
      {
        assertDenied([
          'iex "git push -f"',
          'iex \'git push origin main\'',
          'Invoke-Expression "git push --delete origin feat/x"',
          'invoke-expression \'git push origin main\'',
          'iex "iex \'git push -f\'"',
          'Write-Output hi; iex "git push -f"',
        ], /git push is blocked/, { tool: 'PowerShell' });
        assertDenied(['eval "git push -f"', 'iex "git push -f"'], /git push is blocked/);
        assertAllowed(['iex "git status"', 'Invoke-Expression \'git commit -m "a; git push -f"\''], { tool: 'PowerShell' });
      });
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
        'echo hi | tee out.txt && cat .env',
        'bash -c "cat .env"',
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
      ], /\.env/, { tool: 'PowerShell' });
    });

    it('denies .envrc', () =>
    {
      assertDenied(['cat .envrc', 'cat apps/web/.envrc', 'head -n 1 ./.envrc'], /\.env/);
      assertDenied(['gc apps\\web\\.envrc'], /\.env/, { tool: 'PowerShell' });
    });

    it('does not count a name that only ends in .env: code that mentions process.env is no env file', () =>
    {
      assertAllowed([
        'grep process.env src',
        'grep -rn import.meta.env .',
        'grep -rn "process.env" apps',
        'cat prod.env',
        'cat *.env',
        'head -n 1 ./local.env',
      ]);
      assertAllowed(['Get-Content prod.env', 'Select-String process.env src\\app.ts'], { tool: 'PowerShell' });
    });

    it('denies globs that can match an env file', () =>
    {
      assertDenied([
        'cat .en*',
        'cat .en?',
        'cat .e[n]v',
        'cat .??v',
        'cat .e[!x]v',
        'cat .env.*',
        'cat apps/*/.en*',
        'cat "./.en*"',
      ], /\.env/);
    });

    it('allows globs that cannot match one', () =>
    {
      assertAllowed([
        'cat *',
        'cat *.json',
        'cat src/*.ts',
        'cat .git*',
        'cat .e[a-m]v',
        'cat .envx',
        'cat .environment',
        'cat environment.ts',
      ]);
    });

    it('denies the commands that print a file, also through git', () =>
    {
      assertDenied([
        'git diff .env',
        'git diff HEAD -- .env',
        'git show HEAD:.env',
        'git show HEAD:apps/web/.env.local',
        'git log -p .env',
        'git blame .env',
        'git -C apps/web diff .env',
        'git commit -m x .env',
        'sudo cat .env',
        'cp .env .env.bak && cat .env',
        'ls .env; cat .env',
        'echo $(cat .env)',
        'echo "$(cat .env)"',
        'tee .env < other',
      ], /\.env/);
    });

    it('counts no command as safe inside a substitution, whose output another command reads', () =>
    {
      assertDenied([
        'cat $(echo .env)',
        'cat `echo .env`',
        'cat "$(echo .env)"',
        'cat "`echo .env`"',
        'cat $(ls .env)',
        'cat $(cp .env .env.bak)',
        'cat $(git ls-files .env)',
        'cat $(git status .env)',
        'echo $(echo $(cp .env x))',
        'cat $(bash -c "echo .env")',
        'x=$(echo .env); cat $x',
        'echo hi && cat $(echo .env)',
      ], /\.env/);
      assertDenied(['Get-Content $(Get-ChildItem .env)', 'Get-Content "$(Test-Path .env)"', 'gc $(echo .env)'], /\.env/, { tool: 'PowerShell' });
      assertAllowed(['echo $(date)', 'cp .env x && echo $(git status)', '(cp .env .env.bak)', 'echo "$(date)" && cp .env x', 'ls `pwd`']);
    });

    it('allows the commands that only copy, move, remove, create or list the file', () =>
    {
      assertAllowed([
        'cp .env.example .env',
        'cp .env .env.bak',
        'cp apps/web/.env.local ../.env.local',
        'mv .env .env.old',
        'rm .env',
        'rm -f apps/web/.env.local',
        'touch .env',
        'touch prod.env',
        'ls -la .env',
        'ls .env*',
        'echo .env',
        'FOO=1 cp .env .env.bak',
        'bash -c "cp .env .env.bak"',
        'cp .env.example .env && git status',
      ]);
    });

    it('allows the PowerShell ones, aliases included', () =>
    {
      assertAllowed([
        'Copy-Item .env.example .env',
        'copy .env .env.bak',
        'cpi .env x',
        'Move-Item .env .env.old',
        'move .env x',
        'Remove-Item .env',
        'Remove-Item -Force apps\\web\\.env',
        'del .env',
        'ri .env',
        'New-Item .env',
        'ni .env -ItemType File',
        'Get-ChildItem -Force .env*',
        'gci .env',
        'dir .env',
        'ls .env',
        'Test-Path .env',
        'Test-Path apps\\web\\.env.local',
        'Write-Output .env',
        'echo .env',
      ], { tool: 'PowerShell' });
    });

    it('allows the git subcommands that do not print file contents', () =>
    {
      assertAllowed([
        'git status .env',
        'git add .env',
        'git add -f apps/web/.env',
        'git rm --cached .env',
        'git mv .env .env.old',
        'git check-ignore -v .env',
        'git ls-files .env',
        'git ls-files -- \'*.env\'',
        'git -C apps/web add .env',
        'git --no-pager status .env',
      ]);
    });

    it('allows --env-file, which loads the file into a program, and dotenv', () =>
    {
      assertAllowed([
        'node --env-file=.env server.js',
        'node --env-file .env server.js',
        'node --env-file=.env --env-file=.env.local server.js',
        'docker run --env-file .env image',
        'docker compose --env-file=.env.production up',
        'dotenv -e .env -- node server.js',
        'dotenv -e .env.local -e prod.env -- nuxt dev',
        'pnpm dotenv -e .env -- nuxt dev',
        'pnpm exec dotenv -e .env -- nuxt dev',
        'npx dotenv -e .env.local -- vitest',
      ]);
    });

    it('still denies other flags and commands that carry the file', () =>
    {
      assertDenied([
        'node --dotenv=.env server.js',
        'node --env-file=.env server.js && cat .env',
        'node --env-file .env --print .env',
        'pnpm run build .env',
        'docker run -v .env:/app/.env image',
      ], /\.env/);
    });

    it('allows .env.example and other files', () =>
    {
      assertAllowed([
        'cat .env.example',
        'cat apps/web/.env.example',
        'Get-Content .env.example',
        'cat README.md',
        'ls -la',
        'git commit -m "document the .env variables"',
        'git commit -m "update the .env"',
        'echo FOO=1 > .env',
        'echo FOO=1 >> apps/web/.env.local',
        'echo "see .env"',
      ]);
      assertAllowed(['Get-Content apps\\web\\.env.example', 'type .\\.env.example'], { tool: 'PowerShell' });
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
