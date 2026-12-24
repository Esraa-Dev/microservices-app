import { kafka } from "@ecommerce/utils";
import { updateUserAnalytics } from './services/analytics.service';

const consumer = kafka.consumer({
  groupId: 'user-events-group',
});

const eventQueue: any[] = [];

const validActions = [
  'add_to_wishlist',
  'add_to_cart',
  'product_view',
  'remove_from_wishlist',
  'shop_visit',
];

let isProcessing = false;

const processQueue = async () => {
  if (isProcessing || eventQueue.length === 0) return;
  isProcessing = true;

  const events = eventQueue.splice(0, eventQueue.length);

  try {
    for (const event of events) {
      if (!event?.action || !validActions.includes(event.action)) {
        console.log(`Invalid action: ${event?.action}`);
        continue;
      }

      if (event.action === 'shop_visit') {
        // TODO: استدعي دالة تحديث تحليلات المتجر هنا
        continue;
      }

      try {
        await updateUserAnalytics(event);
      } catch (error) {
        console.error('Error processing the event:', error);
      }
    }
  } finally {
    isProcessing = false;
  }
};

setInterval(processQueue, 3000);

const consumeKafkaMessages = async () => {
  await consumer.connect();

  await consumer.subscribe({
    topic: 'user-events',
    fromBeginning: false,
  });

  await consumer.run({
    eachMessage: async ({ message }) => {
      if (!message.value) return;

      try {
        const event = JSON.parse(message.value.toString());
        eventQueue.push(event);
      } catch (error) {
        console.error('Invalid JSON in Kafka message:', error);
      }
    },
  });
};

consumeKafkaMessages().catch((error) => {
  console.error('Kafka consumer fatal error:', error);
});