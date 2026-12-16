import { createHash, randomBytes } from 'node:crypto';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { config } from './config';
import { query } from './db';

export const SESSION_COOKIE = 'td_session';

const hash = (token: string) => createHash('sha256').update(token).digest('hex');

export async function createSession(reply: FastifyReply, userId: string) {
  const token = randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + config.sessionTtlDays * 86_400_000);
  await query('INSERT INTO sessions(user_id, token_hash, expires_at) VALUES ($1, $2, $3)', [userId, hash(token), expires]);
  reply.setCookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProduction,
    path: '/',
    expires,
  });
}

export async function destroySession(request: FastifyRequest, reply: FastifyReply) {
  const token = request.cookies[SESSION_COOKIE];
  if (token) await query('DELETE FROM sessions WHERE token_hash = $1', [hash(token)]);
  reply.clearCookie(SESSION_COOKIE, { path: '/' });
}

/** Resolves the signed-in user id, or null for guests. */
export async function getUserId(request: FastifyRequest): Promise<string | null> {
  const token = request.cookies[SESSION_COOKIE];
  if (!token) return null;
  const { rows } = await query<{ user_id: string }>(
    'SELECT user_id FROM sessions WHERE token_hash = $1 AND expires_at > now()',
    [hash(token)],
  );
  return rows[0]?.user_id ?? null;
}

export async function requireUserId(request: FastifyRequest, reply: FastifyReply): Promise<string | null> {
  const id = await getUserId(request);
  if (!id) {
    reply.code(401).send({ error: 'unauthenticated', message: 'Sign in to use this feature.' });
    return null;
  }
  return id;
}
