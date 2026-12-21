/**
 * The node functions the plate tests and the scripts use, declared by hand.
 *
 * The repo carries no `@types/node` on purpose — nothing that ships touches node, and
 * `scripts/dump-points.ts` already declares its own `process` rather than pull the
 * package in for one line. These tests run `scripts/plate.py` as a subprocess, and
 * `draft-table-any.ts` reads the OCR page index off disk, which need a little more
 * than that — so the little more is written out here, exactly as used, and no
 * dependency.
 */

declare module 'node:child_process' {
  export function execFileSync(
    file: string,
    args: readonly string[],
    options: { encoding: 'utf8'; maxBuffer?: number },
  ): string;
}

declare module 'node:fs' {
  export function existsSync(path: string): boolean;
  export function readdirSync(path: string, options?: { recursive: true; encoding: 'utf8' }): string[];
  export function readFileSync(path: string, encoding: 'utf8' | 'base64'): string;
  export function writeFileSync(path: string, data: string | Uint8Array): void;
  export function mkdirSync(path: string, options: { recursive: true }): string | undefined;
  export function mkdtempSync(prefix: string): string;
}

declare module 'node:os' {
  export function tmpdir(): string;
}
