import { PipeTransform } from "./types";

const currencyFormatterCache = new Map<string, Intl.NumberFormat>();

function getCurrencyFormatter(locale: string, currency: string): Intl.NumberFormat {
  const key = `${locale}::${currency}`;
  let formatter = currencyFormatterCache.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, { style: 'currency', currency });
    currencyFormatterCache.set(key, formatter);
  }
  return formatter;
}

const builtinPipes = new Map<string, PipeTransform>([
  ['uppercase', { transform: (v: unknown) => String(v ?? '').toUpperCase() }],
  ['lowercase', { transform: (v: unknown) => String(v ?? '').toLowerCase() }],
  [
    'json',
    {
      transform: (v: unknown) => {
        if (v === undefined) return '';
        try {
          return JSON.stringify(v, null, 2);
        } catch {
          return String(v);
        }
      }
    }
  ],
  [
    'currency',
    {
      transform: (v: unknown, currency = 'USD', locale = 'en-US') => {
        const num = Number(v);
        if (Number.isNaN(num)) return '';
        return getCurrencyFormatter(String(locale), String(currency)).format(num);
      }
    }
  ],
  [
    'date',
    {
      transform: (v: unknown, locale = 'en-US') => {
        if (v === null || v === undefined || v === '') return '';
        const d =
          v instanceof Date
            ? v
            : typeof v === 'number'
            ? new Date(v)
            : new Date(String(v));
        return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(String(locale));
      }
    }
  ]
]);

/**
 * Global registry of built-in (`uppercase`, `lowercase`, `json`, `currency`, `date`) and custom `@Pipe()` transforms.
 */
export const pipeRegistry = {
  register(name: string, pipe: PipeTransform): void {
    builtinPipes.set(name, pipe);
  },
  transform(name: string, value: unknown, ...args: unknown[]): unknown {
    const pipe = builtinPipes.get(name);
    if (!pipe) {
      throw new Error(`[yaf/pipe] Unknown pipe: "${name}"`);
    }
    return pipe.transform(value, ...args);
  }
};
