/**
 * The tldraw offline app's local server, as the tldraw scripts talk to it: the port and
 * the per-launch token from its server.json, and one call.
 */

import { readFileSync } from 'node:fs';

declare const process: { env: Record<string, string | undefined> };

/** POST code to `/api/search` or `/api/doc/<id>/exec` and hand back its result. */
export async function tldraw(path: string, code: string): Promise<unknown> {
  const server = JSON.parse(
    readFileSync(`${process.env['HOME']}/Library/Application Support/tldraw/server.json`, 'utf8'),
  ) as { port: number; token: string };
  const res = await fetch(`http://localhost:${server.port}${path}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${server.token}`, 'content-type': 'application/json' },
    body: JSON.stringify(path === '/api/docs/create' ? JSON.parse(code) : { code }),
  });
  const body = (await res.json()) as { success?: boolean; result?: unknown; error?: string };
  if (body.success === false || body.error !== undefined) throw new Error(body.error ?? 'tldraw call failed');
  return body.result ?? body;
}
