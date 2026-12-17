import { Router } from 'express';
import type { RoomService } from '../rooms/roomService.js';

/**
 * Creates Express routes for room lifecycle management (`POST`, `GET`, `DELETE /api/rooms`).
 *
 * @param roomService - Application service handling room operations.
 */
export function createRoomRouter(roomService: RoomService): Router {
  const router = Router();

  /**
   * @openapi
   * /api/rooms:
   *   post:
   *     summary: Create a new game room
   *     tags:
   *       - Rooms
   *     requestBody:
   *       required: false
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               playerName:
   *                 type: string
   *                 example: Suraj
   *     responses:
   *       201:
   *         description: Room created and creator assigned to seat X
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 roomId:
   *                   type: string
   *                   example: K7M-4P9
   *                 playerToken:
   *                   type: string
   *                 symbol:
   *                   type: string
   *                   example: X
   */
  router.post('/rooms', (req, res) => {
    const body = req.body as { playerName?: unknown } | undefined;
    const playerName = typeof body?.playerName === 'string' ? body.playerName : undefined;
    const result = roomService.createRoom(playerName);
    res.status(201).json(result);
  });

  /**
   * @openapi
   * /api/rooms/{roomId}:
   *   get:
   *     summary: Get room summary by ID
   *     tags:
   *       - Rooms
   *     parameters:
   *       - in: path
   *         name: roomId
   *         required: true
   *         schema:
   *           type: string
   *         example: K7M-4P9
   *     responses:
   *       200:
   *         description: Room summary
   *       404:
   *         description: Room not found
   */
  router.get('/rooms/:roomId', (req, res) => {
    const summary = roomService.getRoomSummary(req.params.roomId);
    res.json(summary);
  });

  /**
   * @openapi
   * /api/rooms/{roomId}:
   *   delete:
   *     summary: Delete a room by ID
   *     tags:
   *       - Rooms
   *     parameters:
   *       - in: path
   *         name: roomId
   *         required: true
   *         schema:
   *           type: string
   *         example: K7M-4P9
   *     responses:
   *       204:
   *         description: Room deleted
   *       404:
   *         description: Room not found
   */
  router.delete('/rooms/:roomId', (req, res) => {
    roomService.deleteRoom(req.params.roomId);
    res.status(204).end();
  });

  return router;
}
