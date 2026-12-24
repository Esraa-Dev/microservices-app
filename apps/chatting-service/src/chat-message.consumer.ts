import { kafka } from "@ecommerce/utils";
import prisma from "@ecommerce/prisma";
import redis from "@ecommerce/redis";

export interface BufferedMessage {
  conversationId: string;
  senderId: string;
  senderType: string;
  content?: string | null;
  attachments?: string[];
  createdAt: string;
}

const topic = "chat-new-message";
const groupId = "ChatMessageDbWriter";
const BATCH_INTERVAL_MS = 3000;

let buffer: BufferedMessage[] = [];
let flusherTimer: NodeJS.Timeout | null = null;

async function incrementUnseenCount(
  receiverType: "seller" | "user",
  conversationId: string
) {
  const key = `unseen:${receiverType}:${conversationId}`;
  await redis.incr(key);
}

async function flushBufferToDatabase() {
  if (flusherTimer) {
    clearTimeout(flusherTimer);
    flusherTimer = null;
  }

  if (buffer.length === 0) return;

  const batch = [...buffer];
  buffer = [];

  try {
    const prismaPayload = batch.map((message) => ({
      conversationId: message.conversationId,
      senderId: message.senderId,
      senderType: message.senderType,
      content: message.content ?? "",
      attachments: message.attachments ?? [],
      createdAt: new Date(message.createdAt),
    }));

    await prisma.message.createMany({
      data: prismaPayload,
    });

    const uniqueConversationIds = Array.from(
      new Set(batch.map((m) => m.conversationId))
    );

    await Promise.all(
      uniqueConversationIds.map((convId) =>
        prisma.conversationGroup.update({
          where: { id: convId },
          data: { updatedAt: new Date() },
        })
      )
    );

    for (const message of batch) {
      const receiverType =
        message.senderType === "user" ? "seller" : "user";
      await incrementUnseenCount(receiverType, message.conversationId);
    }
  } catch (error) {
    console.error("Error flushing chat messages to DB:", error);
  }
}

export async function startConsumer() {
  const consumer = kafka.consumer({ groupId });
  await consumer.connect();
  await consumer.subscribe({ topic, fromBeginning: false });

  await consumer.run({
    eachMessage: async ({ message }) => {
      if (!message.value) return;

      try {
        const parsed: BufferedMessage = JSON.parse(
          message.value.toString()
        );

        buffer.push(parsed);

        if (buffer.length >= 100) {
          await flushBufferToDatabase();
        } else if (buffer.length === 1 && !flusherTimer) {
          flusherTimer = setTimeout(flushBufferToDatabase, BATCH_INTERVAL_MS);
        }
      } catch (error) {
        console.error("Error processing Kafka chat message:", error);
      }
    },
  });
}