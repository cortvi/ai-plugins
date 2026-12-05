// What the other modules ask of the tokens of the lexer.

export const isPunct = (token, value) => token?.type === 'punct' && token.value === value;

export const isOpening = (token) => token.type === 'punct' && '([{'.includes(token.value);
export const isClosing = (token) => token.type === 'punct' && ')]}'.includes(token.value);

// The index after the group of brackets that starts at `start`:
export const skipGroup = (tokens, start) =>
{
  let depth = 0;
  for (let index = start; index < tokens.length; index++)
  {
    if (isOpening(tokens[index])) depth++;
    if (isClosing(tokens[index])) depth--;
    if (depth === 0) return index + 1;
  }

  return tokens.length;
};
