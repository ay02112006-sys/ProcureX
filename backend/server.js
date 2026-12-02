import express from 'express';
import cors from 'cors';
import { pathToFileURL } from 'node:url';
import { connectDatabase } from './config/db.js';
import router from './routes/api.js';

export function createApp() {
  if ((process.env.JWT_SECRET || '').length < 32)
    throw new Error('Set JWT_SECRET to at least 32 random characters.');
  const app = express();
  const origin = new URL(process.env.FRONTEND_URL || 'http://localhost:1234').origin;
  app.disable('x-powered-by');
  app.use(cors({ origin, credentials: true }));
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store').set('X-Content-Type-Options', 'nosniff');
    if (
      !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
      req.headers.origin &&
      req.headers.origin !== origin
    ) {
      return res.status(403).json({ error: 'Request origin is not allowed.' });
    }
    next();
  });
  app.use(express.json({ limit: '32kb' }));
  app.use((req, res, next) => {
    req.body ??= {};
    next();
  });
  app.use('/api', router);
  app.use((req, res) => res.status(404).json({ error: 'Route not found.' }));
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.code === 11000)
      return res.status(409).json({ error: 'This email or supplier phone is already in use.' });
    const status = error.status || 500;
    if (status >= 500) console.error(error);
    const message =
      status >= 500
        ? 'Something went wrong on the server.'
        : error.type === 'entity.parse.failed'
          ? 'Send valid JSON.'
          : error.message;
    res.status(status).json({ error: message });
  });
  return app;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const app = createApp();
    await connectDatabase(process.env.MONGODB_URI);
    app.listen(process.env.PORT || 5000, () =>
      console.log('ProcureX API listening on port ' + (process.env.PORT || 5000))
    );
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
