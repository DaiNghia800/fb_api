import { Kafka, Producer } from 'kafkajs';
import fs from 'fs';
import path from 'path';
import { config } from '../config';
import { NormalizedEvent } from '../webhook/normalize';

const kafka = new Kafka({
  clientId: 'webhook-service',
  brokers: [config.kafkaBroker]
});

const producer: Producer = kafka.producer();
let isConnected = false;

export async function connectKafka() {
  try {
    await producer.connect();
    isConnected = true;
    console.log('Connected to Kafka successfully');
  } catch (error) {
    console.error('Failed to connect to Kafka:', error);
    process.exit(1); // Exit so Docker can restart the container
  }
}

export async function publishEvent(event: NormalizedEvent) {
  try {
    if (!isConnected) {
      throw new Error('Kafka producer is not connected');
    }
    
    await producer.send({
      topic: 'raw_events',
      acks: 1, // Require leader acknowledgment only
      messages: [
        {
          key: event.event_id,
          value: JSON.stringify(event)
        }
      ]
    });
    console.log(`Event ${event.event_id} published to Kafka`);
  } catch (error) {
    console.error(`Failed to publish event ${event.event_id} to Kafka:`, error);
    // Fallback: write to local file
    const logFilePath = path.join(__dirname, '../../events_fallback.log');
    try {
      fs.appendFileSync(logFilePath, JSON.stringify(event) + '\n');
      console.log(`Event ${event.event_id} written to fallback log file`);
    } catch (fsError) {
      console.error(`Failed to write event ${event.event_id} to fallback log:`, fsError);
    }
  }
}

export async function disconnectKafka() {
  if (isConnected) {
    await producer.disconnect();
    isConnected = false;
  }
}
