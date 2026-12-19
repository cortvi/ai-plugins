import { describe, it } from 'node:test';
import { assertAllowed, assertDenied, check } from './fixtures.mjs';


describe('shell-guard env files', () =>
{
  it('denies reading .env and .env.* through the shell', () =>
  {
    assertDenied([
      'cat .env',
      'cat .env.local',
      'cat apps/web/.env',
      'cat "./.env"',
      'cat < .env',
      'cat<.env',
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
      'Get-Content -LiteralPath ".env"',
      'gc apps\\web\\.env',
      'Get-Content C:\\work\\site\\.env',
      '[IO.File]::ReadAllText(\'.env\')',
    ], /\.env/, { tool: 'PowerShell' });
  });

  it('denies .envrc', () =>
  {
    assertDenied(['cat .envrc'], /\.env/);
  });

  it('does not count a name that only ends in .env: code that mentions process.env is no env file', () =>
  {
    assertAllowed([
      'grep process.env src',
      'cat prod.env',
      'cat *.env',
    ]);
    assertAllowed(['Select-String process.env src\\app.ts'], { tool: 'PowerShell' });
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
    ], /\.env/);
  });

  it('allows globs that cannot match one', () =>
  {
    assertAllowed([
      'cat *',
      'cat .git*',
      'cat .e[a-m]v',
      'cat .envx',
    ]);
  });

  it('denies the commands that print a file, also through git', () =>
  {
    assertDenied([
      'git diff .env',
      'git show HEAD:.env',
      'git -C apps/web diff .env',
      'cp .env .env.bak && cat .env',
      'echo $(cat .env)',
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
      'cat $(git status .env)',
      'cat $(bash -c "echo .env")',
      'x=$(echo .env); cat $x',
      'echo hi && cat $(echo .env)',
    ], /\.env/);
    assertDenied(['Get-Content $(Get-ChildItem .env)', 'Get-Content "$(Test-Path .env)"'], /\.env/, { tool: 'PowerShell' });
    assertAllowed(['cp .env x && echo $(git status)', '(cp .env .env.bak)', 'echo "$(date)" && cp .env x']);
  });

  it('allows the commands that only copy, move, remove, create or list the file', () =>
  {
    assertAllowed([
      'cp .env.example .env',
      'mv .env .env.old',
      'rm .env',
      'touch .env',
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
      'mi .env x',
      'Remove-Item .env',
      'del .env',
      'erase .env',
      'ri .env',
      'New-Item .env',
      'ni .env -ItemType File',
      'Get-ChildItem -Force .env*',
      'gci .env',
      'dir .env',
      'Test-Path .env',
      'Write-Output .env',
      'write .env',
    ], { tool: 'PowerShell' });
  });

  it('allows the git subcommands that do not print file contents', () =>
  {
    assertAllowed([
      'git status .env',
      'git add .env',
      'git rm --cached .env',
      'git mv .env .env.old',
      'git check-ignore -v .env',
      'git ls-files .env',
      'git -C apps/web add .env',
      'git --no-pager status .env',
    ]);
  });

  it('allows --env-file, which loads the file into a program, and dotenv', () =>
  {
    assertAllowed([
      'node --env-file=.env server.js',
      'node --env-file .env server.js',
      'dotenv -e .env -- node server.js',
      'pnpm exec dotenv -e .env -- nuxt dev',
      'npx dotenv -e .env.local -- vitest',
      'FOO=1 pnpm exec dotenv -e .env -- nuxt dev',
      './node_modules/.bin/dotenv -e .env -- node server.js',
    ]);
  });

  it('still denies other flags and commands that carry the file', () =>
  {
    assertDenied([
      'node --dotenv=.env server.js',
      'node --env-file=.env server.js && cat .env',
      'node --env-file .env --print .env',
      'docker run -v .env:/app/.env image',
    ], /\.env/);
  });

  it('allows .env.example and other files', () =>
  {
    assertAllowed([
      'cat .env.example',
      'cat README.md',
      'git commit -m "document the .env variables"',
      'echo FOO=1 > .env',
      'echo FOO=1 >> apps/web/.env.local',
    ]);
    assertAllowed(['Get-Content apps\\web\\.env.example'], { tool: 'PowerShell' });
  });

  it('still checks the env rules next to an allowed push', () =>
  {
    assertDenied(['git push origin feat/x && cat .env', 'git push origin feat/x .env'], /\.env/);
  });
});
