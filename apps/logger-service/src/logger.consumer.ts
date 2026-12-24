import { WebSocket } from 'ws';
import { kafka } from '@ecommerce/utils';
import { clients } from './main';

const consumer = kafka.consumer({ groupId: 'event-group' });

const logQueue: string[] = [];
let inBatch = false;

const processLog = async () => {
  if (logQueue.length === 0 || inBatch) return;

  inBatch = true;
  try {
    const batch = logQueue.splice(0, logQueue.length);
    console.log('Processing logs batch:', batch.length, logQueue.length);

    clients.forEach((client) => {
      if (client.readyState !== WebSocket.OPEN) return;

      batch.forEach((entry) => {
        client.send(entry);
      });
    });
  } finally {
    inBatch = false;
  }
};

setInterval(processLog, 3000);

export const consumeKafkaMessages = async () => {
  try {
    await consumer.connect();
    await consumer.subscribe({ topic: 'logs', fromBeginning: false });

    await consumer.run({
      eachMessage: async ({ message }) => {
        if (!message.value) return;

        try {
          const log = JSON.parse(message.value.toString());
          logQueue.push(JSON.stringify(log));
        } catch {
          logQueue.push(message.value.toString());
        }
      },
    });
  } catch (error) {
    console.error('Kafka consumer error:', error);
  }
};