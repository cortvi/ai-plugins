import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizePath } from '../../plugin/scripts/shared/project.mjs';


describe('paths', () =>
{
  it('normalizePath uses forward slashes and removes . and .. segments', () =>
  {
    assert.equal(normalizePath('C:\\work\\site\\src\\..\\app\\'), 'C:/work/site/app');
    assert.equal(normalizePath('/a/b/./c//d'), '/a/b/c/d');
  });

  it('normalizePath keeps the UNC prefix', () =>
  {
    assert.equal(normalizePath('\\\\wsl.localhost\\Ubuntu\\home\\vic\\x'), '//wsl.localhost/Ubuntu/home/vic/x');
  });
});
