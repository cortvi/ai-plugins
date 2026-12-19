// TEMPORARY (test-effect: runtime): the values of the params: defaults, validation, comparison.
import { isRecord } from './guards';
import type { EffectParam, EffectParams, NumberParam, ParamValue, Values } from './types';


/**
 * Tells whether a param is a number.
 * @param param Any param.
 * @returns Whether its value is a number.
 */
export const isNumberParam = (param: EffectParam): param is NumberParam =>
  typeof param.value === 'number';

const isValidValue = (param: EffectParam, value: unknown): value is ParamValue =>
{
  if (typeof value !== typeof param.value) return false;
  if ('options' in param) return param.options.includes(String(value));
  if (typeof value === 'number') return Number.isFinite(value);

  return true;
};

/**
 * Gets the values the code has, from the params' `value`.
 * @param params The effect's params.
 * @returns The defaults.
 */
export const getDefaults = (params: EffectParams): Values =>
  Object.fromEntries(Object.entries(params).map(([key, param]) => [key, param.value]));

/**
 * Makes values from untrusted data: drops unknown keys and takes the code's value for each
 * missing or invalid one. Presets outlive the params they were saved with, so this runs on
 * everything that is read.
 * @param input Parsed JSON that should be values.
 * @param params The effect's params.
 * @returns Values with exactly the params' keys.
 */
export const sanitizeValues = (input: unknown, params: EffectParams): Values =>
{
  const source = isRecord(input) ? input : {};

  return Object.fromEntries(Object.entries(params).map(([key, param]) =>
  {
    const value = source[key];

    return [key, isValidValue(param, value) ? value : param.value];
  }));
};

/**
 * Compares two sets of values.
 * @param a The first values.
 * @param b The second values.
 * @returns Whether every key holds the same value.
 */
export const isSameValues = (a: Values, b: Values): boolean =>
  Object.keys(a).every((key) => a[key] === b[key]);
