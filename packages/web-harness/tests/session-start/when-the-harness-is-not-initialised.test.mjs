import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { makeFolder, makeRepo } from '../helpers.mjs';
import { STYLE, STYLE_NOTE, UNINITIALISED_MESSAGE, contextOf, setStyle, start } from './fixtures.mjs';


describe('session-start when the harness is not initialised', () =>
{
  it('injects the init message, and the style note, when the repo has no .project/', () =>
  {
    const context = contextOf(start(makeRepo({ hasProject: false })));

    assert.ok(context.startsWith(UNINITIALISED_MESSAGE));
    assert.match(context, STYLE_NOTE);
  });

  it('injects only the init message when the style is set', () =>
  {
    const root = makeRepo({ hasProject: false });
    setStyle(root, 'settings.json', STYLE);

    assert.equal(contextOf(start(root)), UNINITIALISED_MESSAGE);
  });

  it('injects the init message outside a git repo', () =>
  {
    assert.ok(contextOf(start(makeFolder())).startsWith(UNINITIALISED_MESSAGE));
  });
});
