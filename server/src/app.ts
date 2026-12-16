import cors from 'cors';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import path from 'node:path';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import type { ServerConfig } from './config.js';
import { createRoomRouter } from './http/roomRoutes.js';
import { createSystemRouter } from './http/systemRoutes.js';
import type { RoomService } from './rooms/roomService.js';
import { AppError } from './types/errors.js';

/**
 * Builds and configures the Express application with security middleware,
 * rate limiting, REST routes, optional Swagger UI, and centralized error handling.
 */
export function createApp(roomService: RoomService, config: ServerConfig): Express {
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
  app.use('/api', createRoomRouter(roomService));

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

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        code: err.code,
        message: err.message,
      });
      return;
    }

    res.status(500).json({
      code: 'INTERNAL_ERROR',
      message: 'Internal server error',
    });
  });

  return app;
}

