import { describe, it } from 'node:test';
import { makeRepo } from '../helpers.mjs';
import { assertAllowed, assertAsks, root } from './fixtures.mjs';


describe('cms-guard where it runs', () =>
{
  it('does nothing without .project/', () =>
  {
    const bare = makeRepo({ hasProject: false });

    assertAllowed(bare, ['sanity datasets delete production', 'datocms maintenance:on']);
  });

  it('reads the command in the syntax of the tool that sends it', () =>
  {
    // A path that ends in a backslash must not swallow the rest of a PowerShell command:
    assertAsks(root, [
      'Test-Path "C:\\proj\\" ; sanity datasets delete production',
      'Join-Path "a\\" "b"; npx datocms environments:promote sandbox-1',
    ], /protected|primary one/, 'PowerShell');
    assertAllowed(root, ['echo "x\\" ; sanity datasets delete production ; "'], 'Bash');
    assertAsks(root, ['echo "x\\" ; sanity datasets delete production ; "'], /protected "production"/, 'PowerShell');
    assertAsks(root, [
      'iex "sanity datasets delete production"',
      'pwsh -co "sanity datasets delete production"',
    ], /protected|without naming/, 'PowerShell');
  });

  it('ignores comments, and a string that only holds a substitution next to the text', () =>
  {
    assertAllowed(root, [
      'ls # sanity datasets delete production',
      '# don\'t run sanity datasets delete production\nls',
      'git commit -m "bump $(date) ; sanity datasets delete production"',
    ]);
    assertAllowed(root, ['git commit -m "bump $(Get-Date) ; sanity datasets delete production"', 'ls <# sanity datasets delete production #>'], 'PowerShell');
    assertAsks(root, ['# note\nsanity datasets delete production', 'git commit -m "x $(sanity datasets delete production)"']);
  });

  it('ignores commands that have nothing to do with a CMS', () =>
  {
    assertAllowed(root, ['pnpm lint']);
  });
});
