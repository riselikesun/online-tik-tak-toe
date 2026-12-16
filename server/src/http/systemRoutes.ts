import { Router } from 'express';

/**
 * Creates system/diagnostics Express routes.
 */
export function createSystemRouter(): Router {
  const router = Router();

  /**
   * @openapi
   * /api/health:
   *   get:
   *     summary: Health check
   *     tags:
   *       - System
   *     responses:
   *       200:
   *         description: Server is healthy
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 ok:
   *                   type: boolean
   *                   example: true
   */
  router.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  return router;
}
