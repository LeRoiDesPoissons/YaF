import { spawnSync } from 'child_process';

/**
 * Runs a local project tool (`vite` or `vitest`) forwarding any extra CLI arguments.
 */
export function runToolCommand(tool: 'vite' | 'vitest', args: string[] = []): number {
  const isWin = process.platform === 'win32';
  const bin = isWin ? `${tool}.cmd` : tool;
  const result = spawnSync(bin, args, {
    stdio: 'inherit',
    cwd: process.cwd(),
    shell: isWin
  });
  return result.status ?? 1;
}
