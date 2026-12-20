import { PipeTransform } from "./types";

const builtinPipes = new Map<string, PipeTransform>([
  ['uppercase', { transform: (v: unknown) => String(v ?? '').toUpperCase() }],
  ['lowercase', { transform: (v: unknown) => String(v ?? '').toLowerCase() }],
  ['json', { transform: (v: unknown) => JSON.stringify(v, null, 2) }],
  [
    'currency',
    {
      transform: (v: unknown, currency = 'USD', locale = 'en-US') => {
        const num = Number(v);
        if (Number.isNaN(num)) return '';
        return new Intl.NumberFormat(String(locale), {
          style: 'currency',
          currency: String(currency)
        }).format(num);
      }
    }
  ],
  [
    'date',
    {
      transform: (v: unknown, locale = 'en-US') => {
        if (v === null || v === undefined || v === '') return '';
        const d = v instanceof Date ? v : new Date(String(v));
        return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(String(locale));
      }
    }
  ]
]);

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
