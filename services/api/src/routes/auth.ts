import type { FastifyInstance } from 'fastify';
import { OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
import { createSession, destroySession } from '../auth';
import { config } from '../config';
import { query } from '../db';

const googleClient = new OAuth2Client();

export async function authRoutes(app: FastifyInstance) {
  const authRateLimit = { config: { rateLimit: { max: 20, timeWindow: '1 minute' } } };

  /** Web: exchanges a Google Identity Services ID token for a session cookie. */
  app.post('/api/auth/google', authRateLimit, async (request, reply) => {
    if (!config.googleClientId) {
      return reply.code(503).send({ error: 'google_not_configured', message: 'Google sign-in is not configured on this server.' });
    }
    const body = z.object({ credential: z.string().min(10) }).safeParse(request.body);
    if (!body.success) return reply.code(400).send({ error: 'invalid_request', message: 'Missing Google credential.' });

    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({ idToken: body.data.credential, audience: config.googleClientId });
      payload = ticket.getPayload();
    } catch (e) {
      request.log.warn({ err: (e as Error).message }, 'google token verification failed');
      return reply.code(401).send({ error: 'invalid_google_token', message: 'Google sign-in could not be verified. Please try again.' });
    }
    if (!payload?.sub || !payload.email || payload.email_verified === false) {
      return reply.code(401).send({ error: 'invalid_google_token', message: 'Your Google account email is not verified.' });
    }

    const { rows } = await query<{ id: string; onboarding_complete: boolean }>(
      `INSERT INTO users (google_sub, email, full_name)
            VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE SET google_sub = EXCLUDED.google_sub, updated_at = now()
       RETURNING id, onboarding_complete`,
      [payload.sub, payload.email.toLowerCase(), payload.name ?? null],
    );
    const user = rows[0]!;
    await query('INSERT INTO user_preferences (user_id) VALUES ($1) ON CONFLICT DO NOTHING', [user.id]);
    await createSession(reply, user.id);
    return { onboardingComplete: user.onboarding_complete };
  });

  /** Non-production only: demo contractor account. */
  app.post('/api/auth/dev', authRateLimit, async (_request, reply) => {
    if (!config.demoLoginEnabled) return reply.code(404).send({ error: 'not_found' });
    const { rows } = await query<{ id: string; onboarding_complete: boolean }>(
      `INSERT INTO users (email, full_name, is_demo)
            VALUES ('demo.contractor@tenderdekho.local', 'Demo Contractor', true)
       ON CONFLICT (email) DO UPDATE SET updated_at = now()
       RETURNING id, onboarding_complete`,
    );
    const user = rows[0]!;
    await query('INSERT INTO user_preferences (user_id) VALUES ($1) ON CONFLICT DO NOTHING', [user.id]);
    await createSession(reply, user.id);
    return { onboardingComplete: user.onboarding_complete };
  });

  app.post('/api/auth/logout', async (request, reply) => {
    await destroySession(request, reply);
    return { ok: true };
  });
}
