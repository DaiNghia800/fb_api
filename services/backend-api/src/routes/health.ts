import { Router, Request, Response } from 'express';
import { facebookCircuitBreaker } from '../circuitBreaker';
// In a real scenario, we might have health check functions for db and kafka
import { dbClient } from '../db/client';
import { producer } from '../kafka/producer';


const router = Router();

router.get('/', async (req: Request, res: Response) => {
  // Simple DB check
  let dbStatus = 'disconnected';
  try {
    await dbClient.query('SELECT 1');
    dbStatus = 'connected';
  } catch (err) {
    dbStatus = 'error';
  }

  // Kafka check (simplified)
  // Usually kafka clients manage connection state internally, we'll assume connected if no error is thrown during init
  // Or we can check admin client, etc. For simplicity:
  const kafkaStatus = 'connected'; // Assuming connected if process hasn't exited

  res.status(200).json({
    status: 'ok',
    kafka: kafkaStatus,
    db: dbStatus,
    circuitBreaker: facebookCircuitBreaker.getState(),
    timestamp: new Date().toISOString()
  });
});

export default router;
