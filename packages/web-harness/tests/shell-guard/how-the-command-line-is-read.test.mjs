import { describe, it } from 'node:test';
import { assertAllowed, assertDenied, onFeature, onMain } from './fixtures.mjs';


describe('shell-guard how the command line is read', () =>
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
      assertAllowed(['git push origin 2>&1', 'git push origin feat/x 2>&1'], { cwd: onFeature });
    });

    it('reads a number that does not touch the redirect as an argument', () =>
    {
      assertAllowed(['git push origin 2 >out.txt', 'git push origin 2 2>&1'], { cwd: onMain });
      assertDenied(['git push origin main 2>&1', 'git push origin 2 main >log.txt'], /default branch/, { cwd: onFeature });
    });

    it('does not read a descriptor as the target of an env rule or an argument of another command', () =>
    {
      assertDenied(['cat .env 2>&1', 'cat 0<.env'], /\.env/);
      assertAllowed(['cat README.md 2>&1', 'git status 2>&1']);
    });
  });

  describe('comments', () =>
  {
    it('ends a comment at the line break, so an apostrophe in it opens no quote', () =>
    {
      assertDenied([
        '# don\'t push yet\ngit push origin main',
        'echo hi # it\'s done\ngit push --force',
        'git push origin main #',
      ], /git push is blocked/);
      assertDenied(['# don\'t push yet\ngit push origin main'], /default branch/, { tool: 'PowerShell' });
    });

    it('does not read a command that is only in a comment', () =>
    {
      assertAllowed([
        'ls # git push origin main',
        '# git push -f\nls',
        'cat README.md # not .env',
      ], { cwd: onMain });
      assertAllowed(['ls # git push origin main', '# git push -f\nls'], { cwd: onMain, tool: 'PowerShell' });
    });

    it('reads a # inside a word, after $ or in quotes as it is', () =>
    {
      assertDenied([
        'echo a#b; git push origin main',
        'echo $#; git push origin main',
        'echo "# not a comment"; git push --force',
        'git push origin feat/x#1; git push origin main',
      ], /git push is blocked/);
    });

    it('skips PowerShell block comments, and no longer reads their end as a redirect', () =>
    {
      const powershell = { tool: 'PowerShell' };

      assertAllowed([
        'git status <# git push origin main #> ; ls',
        'git <# one\ngit push origin main\ntwo #> status',
      ], { cwd: onMain, ...powershell });
      assertDenied([
        '<# it\'s a note #> git push origin main',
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
        'Test-Path "C:\\proj\\"\ngit push origin main',
      ], /git push is blocked/, powershell);
    });

    it('reads a backslash outside quotes as an escape in Bash and as a plain character in PowerShell', () =>
    {
      assertDenied(['echo don\\\'t; git push origin main', 'echo a\\ b; git push -f'], /git push is blocked/, bash);
      assertDenied(['cat C:\\proj\\.env'], /\.env/, powershell);
      assertAllowed(['find . -name x -exec echo {} \\;'], bash);
    });

    it('reads a doubled quote in PowerShell strings as a quote, and the backtick as an escape', () =>
    {
      assertAllowed([
        'Write-Output "say ""hi""; git push --force"',
        'Write-Output \'it\'\'s; git push --force\'',
        'Write-Output "a `" ; git push --force ; b"',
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
        'echo "$(echo "a ; b") ; git push --force"',
        'echo "$(echo \\"a\\") ; git push --force"',
        'echo "$(printf \'%s)\' x) ; git push --force"',
        'git commit -m "no substitution ; git push origin main"',
      ], { cwd: onMain });
      assertAllowed(['git commit -m "bump $(date) ; git push --force ok"'], { cwd: onMain, tool: 'PowerShell' });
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
      assertAllowed(['Write-Output "`$(git push --force)"'], { cwd: onMain, tool: 'PowerShell' });
      assertAllowed(['echo "\\$(git push --force)"', 'echo "\\`git push --force\\`"'], { cwd: onMain });
    });
  });

  describe('shell wrappers', () =>
  {
    it('reads the command of bash -c in Bash syntax, also from PowerShell', () =>
    {
      const wrapped = 'wsl -e bash -lc \'git commit -m "a; git push --force" && git push origin main\'';

      assertDenied([wrapped], /default branch/, { tool: 'PowerShell' });
      assertAllowed(['wsl -e bash -lc \'git commit -m "a; git push --force"\''], { tool: 'PowerShell' });
      assertDenied([wrapped], /default branch/, { tool: 'Bash' });
    });

    it('reads the command of pwsh and powershell in PowerShell syntax, also from Bash', () =>
    {
      assertDenied([
        'pwsh -NoProfile -Command \'Test-Path "C:\\proj\\" ; git push --force\'',
        'pwsh -c \'Write-Output "say ""x"" "; git push -f\'',
      ], /git push is blocked/, { tool: 'Bash' });
      assertAllowed(['pwsh -Command \'Write-Output "say ""hi""; git push --force"\''], { tool: 'Bash' });
    });

    it('takes every abbreviation of -Command, in any case', () =>
    {
      for (const flag of ['-c', '-comman', '-command', '-CoMmAnD'])
      {
        assertDenied([`pwsh -NoProfile ${flag} "git push origin main"`, `powershell ${flag} 'git push --force'`], /git push is blocked/);
      }
    });

    it('does not take a flag that is not an abbreviation of -Command for it', () =>
    {
      assertAllowed([
        'pwsh -NoProfile -File build.ps1',
        'pwsh -ExecutionPolicy Bypass -commandx "git push origin main"',
      ]);
    });

    it('unwraps iex and Invoke-Expression like eval', () =>
    {
      assertDenied([
        'iex "git push -f"',
        'Invoke-Expression "git push --delete origin feat/x"',
        'iex "iex \'git push -f\'"',
      ], /git push is blocked/, { tool: 'PowerShell' });
      assertDenied(['iex "git push -f"'], /git push is blocked/);
      assertAllowed(['Invoke-Expression \'git commit -m "a; git push -f"\''], { tool: 'PowerShell' });
    });
  });
});
