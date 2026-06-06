import crypto from 'crypto';
import { config } from '../config';

export function verifySignature(rawBody: Buffer, signatureHeader: string | undefined): boolean {
  if (!signatureHeader || !signatureHeader.startsWith('sha256=')) {
    return false;
  }

  if (!config.appSecret) {
    console.error('APP_SECRET is not configured');
    return false;
  }

  const signature = signatureHeader.split('=')[1];
  const expectedSignature = crypto
    .createHmac('sha256', config.appSecret)
    .update(rawBody)
    .digest('hex');

  try {
    return crypto.timingSafeEqual(
      Buffer.from(signature, 'hex'),
      Buffer.from(expectedSignature, 'hex')
    );
  } catch (error) {
    // Error could be thrown if lengths differ
    return false;
  }
}
