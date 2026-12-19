// TEMPORARY (test-effect: runtime): the type guards for data that comes from storage and files.

/**
 * Tells whether a value is a plain object.
 * @param value Anything, such as parsed JSON.
 * @returns Whether it is an object that is not an array or null.
 */
export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
