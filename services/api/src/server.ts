import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import rateLimit from '@fastify/rate-limit';
import { config } from './config';
import { alertRoutes } from './routes/alerts';
import { authRoutes } from './routes/auth';
import { meRoutes } from './routes/me';
import { systemRoutes } from './routes/system';
import { tenderRoutes } from './routes/tenders';

const app = Fastify({
  logger: {
    level: config.isProduction ? 'info' : 'debug',
    // Never log cookies or auth headers.
    redact: ['req.headers.cookie', 'req.headers.authorization'],
  },
});

await app.register(cookie);
await app.register(rateLimit, { global: true, max: 300, timeWindow: '1 minute' });

/** CSRF defence in depth: mutating requests must come from the web origin (cookies are also SameSite=Lax). */
app.addHook('onRequest', async (request, reply) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return;
  const origin = request.headers.origin;
  if (origin && origin !== config.webOrigin) {
    return reply.code(403).send({ error: 'forbidden_origin' });
  }
});

app.setErrorHandler((err: any, request, reply) => {
  request.log.error(err);
  const status = err.statusCode && err.statusCode < 500 ? err.statusCode : 500;
  reply.code(status).send({ error: status === 500 ? 'internal_error' : err.code ?? 'error', message: status === 500 ? 'Something went wrong on our side.' : err.message });
});

await app.register(systemRoutes);
await app.register(authRoutes);
await app.register(meRoutes);
await app.register(tenderRoutes);
await app.register(alertRoutes);

if (config.isProduction && process.env.ALLOW_DEMO_LOGIN === 'true') {
  app.log.warn('ALLOW_DEMO_LOGIN=true is ignored in production.');
}

await app.listen({ port: config.port, host: '0.0.0.0' });
