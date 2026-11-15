// A block's opening brace goes on its own line (Allman), unless the block's body is exactly
// one line: then it stays on the statement line. A statement without braces must start on the
// same line as its condition. Auto-fixable.

// Blocks that are not the body of a statement (nested standalone blocks, labels):
const STANDALONE_PARENTS = new Set([
  'Program',
  'BlockStatement',
  'StaticBlock',
  'SwitchCase',
  'LabeledStatement',
]);

/** @type {import('eslint').Rule.RuleModule} */
export const braces = {
  meta: {
    type: 'layout',
    fixable: 'code',
    schema: [],
    messages: {
      ownLine: 'The opening brace goes on its own line.',
      sameLine: 'The body is one line: keep the opening brace on the statement line.',
      statement: 'A statement without braces must start on the line of its condition.',
    },
  },
  create(context)
  {
    const { sourceCode } = context;
    const getIndent = token => /^\s*/.exec(sourceCode.lines[token.loc.end.line - 1])[0];

    const checkBlock = block =>
    {
      if (STANDALONE_PARENTS.has(block.parent.type)) return;

      const open = sourceCode.getFirstToken(block);
      const close = sourceCode.getLastToken(block);
      const first = sourceCode.getTokenAfter(open, { includeComments: true });
      if (first === close) return;

      const last = sourceCode.getTokenBefore(close, { includeComments: true });
      const before = sourceCode.getTokenBefore(open);
      const isOneLine = first.loc.start.line === last.loc.end.line;
      const isOnOwnLine = before.loc.end.line < open.loc.start.line;
      if (isOneLine !== isOnOwnLine) return;

      const gap = [before.range[1], open.range[0]];
      const separator = isOneLine ? ' ' : `\n${getIndent(before)}`;
      context.report({
        loc: open.loc,
        messageId: isOneLine ? 'sameLine' : 'ownLine',
        fix: sourceCode.commentsExistBetween(before, open) ?
          null :
          fixer => fixer.replaceTextRange(gap, separator),
      });
    };

    const checkStatement = statement =>
    {
      if (!statement || statement.type === 'BlockStatement' || statement.type === 'EmptyStatement') return;

      const before = sourceCode.getTokenBefore(statement);
      if (before.loc.end.line === statement.loc.start.line) return;

      const isOneLine = statement.loc.start.line === statement.loc.end.line;
      const gap = [before.range[1], statement.range[0]];
      const gapText = sourceCode.text.slice(...gap);
      const indent = getIndent(before);
      // The new brace follows the same rule as any block:
      const open = isOneLine ? ' {' : `\n${indent}{`;
      const fixes = fixer => [
        fixer.replaceTextRange(gap, open + gapText),
        fixer.insertTextAfter(statement, `\n${indent}}`),
      ];
      context.report({
        node: statement,
        messageId: 'statement',
        fix: sourceCode.commentsExistBetween(before, statement) ? null : fixes,
      });
    };

    return {
      BlockStatement: checkBlock,
      IfStatement: node =>
      {
        checkStatement(node.consequent);
        // `else if` chains are the same statement:
        if (node.alternate?.type !== 'IfStatement') checkStatement(node.alternate);
      },
      'ForStatement, ForInStatement, ForOfStatement, WhileStatement, DoWhileStatement': node =>
        checkStatement(node.body),
    };
  },
};
