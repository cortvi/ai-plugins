import { RuleTester } from 'eslint';
import { describe, it } from 'node:test';
import { braces } from '../../plugin/skills/init-harness/files/eslint/braces.mjs';


RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({
  languageOptions: {
    ecmaVersion: 'latest',
    sourceType: 'commonjs',
  },
});

const code = (...lines) => lines.join('\n');


ruleTester.run('braces', braces, {
  valid: [
    // Multi-line body: brace on its own line:
    code('if (x)', '{', '  a();', '  b();', '}'),
    code('if (a)', '{', '  b();', '  c();', '}', 'else', '{', '  d();', '  e();', '}'),
    code('for (const a of b)', '{', '  c(a);', '  d(a);', '}'),
    code('while (a)', '{', '  b();', '  c();', '}'),
    code('try', '{', '  a();', '  b();', '}', 'catch', '{', '  c();', '  d();', '}'),
    code('const f = () =>', '{', '  a();', '  b();', '};'),
    code('function f()', '{', '  a();', '  b();', '}'),
    code('class A', '{', '  m()', '  {', '    a();', '    b();', '  }', '}'),
    // A single statement that spans several lines still counts as a multi-line body:
    code('for (const a of b)', '{', '  c.push({', '    a,', '  });', '}'),
    // Comments count as lines of the body:
    code('if (x)', '{', '  a();', '  // Then:', '  b();', '}'),
    // The condition spans lines, the brace goes after its last line:
    code('if (a &&', '  b)', '{', '  c();', '  d();', '}'),
    code('const f = (', '  a,', '  b', ') =>', '{', '  c();', '  d();', '};'),

    // One-line body: brace stays on the statement line:
    code('if (x) {', '  a();', '}'),
    code('if (a) {', '  b();', '}', 'else {', '  c();', '}'),
    code('watch(s, () => {', '  a();', '});'),
    code('function f() {', '  return 1;', '}'),
    code('try {', '  a();', '} catch (e) {', '  b(e);', '}'),
    code('if (a &&', '  b) {', '  c();', '}'),
    code('if (x) { a(); }'),
    code('if (x) {', '  // Only a comment', '}'),

    // Empty blocks and standalone blocks are left alone:
    'if (x) {}',
    'try {} catch {}',
    code('{', '  a();', '  b();', '}'),
    code('switch (x) {', '  case 1: {', '    a();', '    break;', '  }', '}'),

    // A single statement without braces starts on the line of its condition:
    'if (!navbar) return;',
    code('if (a) b();', 'else c();'),
    code('if (a) b();', 'else if (c) d();', 'else e();'),
    code('if (a) foo(', '  1', ');'),
    code('if (a) b = {', '  c: 1,', '};'),
    code('if (a) b(() =>', '{', '  c();', '  d();', '});'),
    'for (const a of b) c(a);',
    'while (a) b();',
    'do a(); while (b);',
    'for (;;);',
  ],
  invalid: [
    {
      name: 'multi-line body, brace on the statement line',
      code: code('if (x) {', '  a();', '  b();', '}'),
      output: code('if (x)', '{', '  a();', '  b();', '}'),
      errors: [{ messageId: 'ownLine' }],
    },
    {
      name: 'nested blocks keep the indentation of their statement',
      code: code('function f() {', '  if (x) {', '    a();', '    b();', '  }', '}'),
      output: code('function f()', '{', '  if (x)', '  {', '    a();', '    b();', '  }', '}'),
      errors: [{ messageId: 'ownLine' }, { messageId: 'ownLine' }],
    },
    {
      name: 'else, try, catch and finally',
      code: code(
        'if (a) {', '  b();', '  c();', '} else {', '  d();', '  e();', '}',
        'try {', '  a();', '  b();', '} catch (e) {', '  c(e);', '  d(e);', '} finally {', '  f();', '  g();', '}'
      ),
      output: code(
        'if (a)', '{', '  b();', '  c();', '} else', '{', '  d();', '  e();', '}',
        'try', '{', '  a();', '  b();', '} catch (e)', '{', '  c(e);', '  d(e);', '} finally', '{', '  f();', '  g();', '}'
      ),
      errors: Array(5).fill({ messageId: 'ownLine' }),
    },
    {
      name: 'arrow function and loops',
      code: code(
        'const f = () => {', '  a();', '  b();', '};',
        'for (const a of b) {', '  c(a);', '  d(a);', '}',
        'while (a) {', '  b();', '  c();', '}'
      ),
      output: code(
        'const f = () =>', '{', '  a();', '  b();', '};',
        'for (const a of b)', '{', '  c(a);', '  d(a);', '}',
        'while (a)', '{', '  b();', '  c();', '}'
      ),
      errors: Array(3).fill({ messageId: 'ownLine' }),
    },
    {
      name: 'a multi-line statement is a multi-line body',
      code: code('const f = () => {', '  return a', '    .b()', '    .c();', '};'),
      output: code('const f = () =>', '{', '  return a', '    .b()', '    .c();', '};'),
      errors: [{ messageId: 'ownLine' }],
    },
    {
      name: 'the brace goes after the last line of a multi-line header',
      code: code('const f = (', '  a,', '  b', ') => {', '  c();', '  d();', '};'),
      output: code('const f = (', '  a,', '  b', ') =>', '{', '  c();', '  d();', '};'),
      errors: [{ messageId: 'ownLine' }],
    },
    {
      name: 'one-line body, brace on its own line',
      code: code('if (x)', '{', '  a();', '}'),
      output: code('if (x) {', '  a();', '}'),
      errors: [{ messageId: 'sameLine' }],
    },
    {
      name: 'one-line body in else, try and functions',
      code: code(
        'if (a) {', '  b();', '}', 'else', '{', '  c();', '}',
        'try', '{', '  a();', '}', 'catch (e)', '{', '  b(e);', '}',
        'const f = () =>', '{', '  a();', '};'
      ),
      output: code(
        'if (a) {', '  b();', '}', 'else {', '  c();', '}',
        'try {', '  a();', '}', 'catch (e) {', '  b(e);', '}',
        'const f = () => {', '  a();', '};'
      ),
      errors: Array(4).fill({ messageId: 'sameLine' }),
    },
    {
      name: 'a block that is one line, brace on its own line',
      code: code('if (x)', '{ a(); }'),
      output: 'if (x) { a(); }',
      errors: [{ messageId: 'sameLine' }],
    },
    {
      name: 'a comment between the header and the brace is never moved',
      code: code('if (x) /* c */ {', '  a();', '  b();', '}'),
      output: null,
      errors: [{ messageId: 'ownLine' }],
    },
    {
      name: 'single statement on the next line gets braces, the brace on the statement line',
      code: code('if (x)', '  return;'),
      output: code('if (x) {', '  return;', '}'),
      errors: [{ messageId: 'statement' }],
    },
    {
      name: 'else and loops get braces too',
      code: code('if (a) b();', 'else', '  c();', 'for (const a of b)', '  c(a);', 'while (a)', '  b();'),
      output: code(
        'if (a) b();', 'else {', '  c();', '}',
        'for (const a of b) {', '  c(a);', '}',
        'while (a) {', '  b();', '}'
      ),
      errors: Array(3).fill({ messageId: 'statement' }),
    },
    {
      name: 'multi-line statement on the next line gets braces',
      code: code('if (x)', '  foo(', '    1', '  );'),
      output: code('if (x)', '{', '  foo(', '    1', '  );', '}'),
      errors: [{ messageId: 'statement' }],
    },
    {
      name: 'a comment before the statement is never moved',
      code: code('if (x)', '  // Then:', '  a();'),
      output: null,
      errors: [{ messageId: 'statement' }],
    },
  ],
});
