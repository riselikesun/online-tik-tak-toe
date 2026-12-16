import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { createServer } from 'node:http';
import path from 'node:path';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { loadConfig } from './config.js';
import { createSystemRouter } from './http/systemRoutes.js';

const config = loadConfig();
const app = express();

if (config.trustProxy) {
  app.set('trust proxy', 1);
}

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: [...config.corsOrigins] }));
app.use(express.json({ limit: config.jsonBodyLimit }));

const apiLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  limit: config.rateLimitMax,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

app.use('/api', apiLimiter);
app.use('/api', createSystemRouter());

if (config.enableSwagger) {
  const openApiSpec = swaggerJsdoc({
    definition: {
      openapi: '3.0.3',
      info: {
        title: 'Multiplayer Tic-Tac-Toe API',
        version: '1.0.0',
        description:
          'REST endpoints for room management and health checks. Real-time gameplay uses WebSockets at /ws.',
      },
    },
    apis: [path.join(import.meta.dirname, 'http', '*.{ts,js}')],
  });

  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));
}

const httpServer = createServer(app);

httpServer.listen(config.port, () => {
  console.log(`Server listening on http://localhost:${config.port}`);
});

function shutdown(): void {
  httpServer.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
