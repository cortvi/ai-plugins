import { describe, it } from 'node:test';
import { assertAllowed, assertDenied, bare, onDetached, onDev, onDevelop, onFeature, onMain, onMaster, toSlashes } from './fixtures.mjs';


describe('shell-guard git push', () =>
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
      'git push -o main origin HEAD',
      'git push --push-option main origin HEAD',
      'git push --repo origin HEAD',
      'git push --repo=origin feat/contact-form',
      'git push origin -- HEAD',
      'git push origin mainline',
      'git push origin refs/tags/main',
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
      'git push --force-with-lease=feat/x:abc123 origin feat/x',
      'git push --force-if-includes origin feat/x',
      'git push -fu origin feat/x',
      'git push origin +feat/x',
      'git push --forc origin feat/x',
    ], /force pushes are never allowed/);
  });

  it('denies deletions', () =>
  {
    assertDenied([
      'git push --delete origin feat/x',
      'git push -d origin feat/x',
      'git push -ud origin feat/x',
      'git push --del origin feat/x',
      'git push origin :feat/x',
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
      'git push origin HEAD:refs/heads/main',
      'git push origin HEAD:heads/main',
      'git push origin feat/x:main',
      'git push -u origin main',
      'git push origin feat/y main',
      'git push --repo origin main',
      'git push origin HEAD:HEAD',
      'git push origin refs/heads/*:refs/heads/*',
      'git push -o x origin main',
      'git push -ox origin main',
    ], /main, dev and the default branch are never pushed to/);
  });

  it('denies --all and --mirror, and their prefixes', () =>
  {
    assertDenied([
      'git push --all',
      'git push --mirror',
      'git push --branches origin',
      'git push --al origin',
    ], /main, dev and the default branch are never pushed to/);
  });

  it('denies a bare push while on main, dev or the default branch', () =>
  {
    assertDenied([
      'git push',
      'git push origin',
      'git push --tags',
      'git push origin HEAD',
    ], /main, dev and the default branch are never pushed to/, { cwd: onMain });
    assertDenied(['git push'], /default branch/, { cwd: onDev });
    assertDenied(['git push'], /default branch/, { cwd: onMaster });
  });

  it('also protects the branch origin/HEAD points to, next to main and dev', () =>
  {
    assertDenied(['git push', 'git push origin develop'], /default branch/, { cwd: onDevelop });
    assertDenied(['git push origin main'], /default branch/, { cwd: onDevelop });
    assertAllowed(['git push origin feat/x'], { cwd: onDevelop });
  });

  it('protects master only when origin/HEAD points to it', () =>
  {
    assertDenied(['git push origin master'], /default branch/, { cwd: onMaster });
    assertAllowed(['git push origin master'], { cwd: onFeature });
  });

  it('treats @, git\'s alias for HEAD, like HEAD', () =>
  {
    assertDenied(['git push origin @', 'git push origin @:main', 'git push origin feat/x:@'], /default branch/, { cwd: onMain });
    assertDenied(['git push origin @'], /cannot tell which branch/, { cwd: onDetached });
    assertAllowed(['git push origin @', 'git push origin @:feat/x'], { cwd: onFeature });
  });

  it('follows git -C, --git-dir and --work-tree to the repo they name', () =>
  {
    assertDenied([`git -C ${toSlashes(onMain)} push`, `git --git-dir=${toSlashes(onMain)}/.git push`], /default branch/, { cwd: onFeature });
    assertDenied([`git --git-dir ${toSlashes(onMain)}/.git --work-tree ${toSlashes(onMain)} push`], /default branch/, { cwd: onFeature });
    assertAllowed([`git -C ${toSlashes(onFeature)} push`], { cwd: onMain });
  });

  it('denies a bare push when git cannot tell the branch', () =>
  {
    assertDenied(['git push', 'git push origin HEAD'], /cannot tell which branch/, { cwd: onDetached });
    assertDenied(['git push'], /cannot tell which branch/, { cwd: bare });
    assertDenied(['cd ../other && git push', 'pushd sub; git push origin HEAD', 'Set-Location x; git push', 'FOO=1 cd sub && git push'], /cannot tell which branch/, { cwd: onFeature });
    assertDenied(['sl x; git push', 'chdir x; git push', 'cd x; git push'], /cannot tell which branch/, { cwd: onFeature, tool: 'PowerShell' });
  });

  it('denies a refspec with a variable, a substitution or a brace expansion: the branch is unknown', () =>
  {
    assertDenied([
      'git push origin $(git branch --show-current)',
      'git push origin "$(git branch --show-current)"',
      'git push origin `git branch --show-current`',
      'git push origin "`git branch --show-current`"',
      'git push origin HEAD:`whoami`',
      'git push -u origin `git branch --show-current` 2>&1',
      'git push origin $BRANCH',
      'git push origin "${BRANCH}"',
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
      'git push $(echo origin) --force',
      'git push "$(echo origin)" --force',
      'git push $(echo origin; echo x) --force',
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
    assertAllowed(['git push origin feat/x', 'cd sub && git push origin feat/x'], { cwd: bare });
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
      'git -C ../x log',
      'git commit -m "a; git push --force"',
      'git commit -m \'one && git push origin main\'',
      'echo "git push -f"',
      'git commit -m "$(cat <<\'EOF\'\nfeat: x\n\ngit push --force is for nobody\nEOF\n)"',
      'cat <<EOF\ngit push -f\nEOF',
    ], { cwd: onMain });
  });

});
