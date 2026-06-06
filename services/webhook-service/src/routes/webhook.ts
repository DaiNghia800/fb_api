import { Router, Request, Response } from 'express';
import express from 'express';
import { verifyWebhook } from '../webhook/verify';
import { verifySignature } from '../webhook/hmac';
import { normalizeEvent } from '../webhook/normalize';
import { publishEvent } from '../kafka/producer';

const router = Router();

router.get('/webhook', verifyWebhook);

router.post('/webhook', express.raw({ type: '*/*' }), async (req: Request, res: Response) => {
  // Always return 200 immediately to Facebook
  res.status(200).send('EVENT_RECEIVED');

  try {
    const signature = req.headers['x-hub-signature-256'] as string;
    const rawBody = req.body; // This is a Buffer because of express.raw()

    if (!verifySignature(rawBody, signature)) {
      console.error('Invalid signature received');
      return;
    }
    const payload = JSON.parse(rawBody.toString('utf8'));
    console.log('Signature verified successfully! Payload:', JSON.stringify(payload, null, 2));
    const normalizedEvents = normalizeEvent(payload);

    for (const event of normalizedEvents) {
      console.log('Publishing event to Kafka:', event);
      await publishEvent(event);
    }
    console.log('Successfully published events to Kafka!');
  } catch (error) {
    console.error('Error processing webhook POST:', error);
  }
});

export default router;
