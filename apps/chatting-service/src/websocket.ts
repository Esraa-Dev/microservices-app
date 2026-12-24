import { Server as HttpServer } from "http";
import { kafka } from "@ecommerce/utils";
import { WebSocketServer, WebSocket } from "ws";
import redis from "@ecommerce/redis";

const producer = kafka.producer();
const connectedUsers = new Map<string, WebSocket>();
const unSeenCount = new Map<string, number>();

export async function createWebSocketServer(server: HttpServer) {
  const wss = new WebSocketServer({ server });

  await producer.connect();
  console.log("kafka producer connected");

  wss.on("connection", (socket) => {
    console.log("new web socket connection");
    let registeredUserId: string | null = null;

    socket.on("message", async (message) => {
      try {
        const rawText = message.toString().trim();

        if (!registeredUserId && !rawText.startsWith("{")) {
          registeredUserId = rawText;
          connectedUsers.set(registeredUserId, socket);

          const isSeller = registeredUserId.startsWith("seller_");
          const redisKey = isSeller
            ? `online_seller_${registeredUserId.replace("seller_", "")}`
            : `online_user_${registeredUserId}`;

          await redis.set(redisKey, "1");
          await redis.expire(redisKey, 300);

          console.log(
            `registered ${isSeller ? "seller" : "user"}: ${registeredUserId}`
          );
          return;
        }

        const data = JSON.parse(rawText);
        console.log("parsed message:", data);

        if (
          data &&
          (data.type === "MARK_AS_SEEN" || data.type === "mark_as_seen") &&
          registeredUserId
        ) {
          const seenKey = `${registeredUserId}:${data.conversationId ?? ""}`;
          unSeenCount.set(seenKey, 0);
          console.log("marked as seen:", seenKey);
          return;
        }

        const attachments: string[] = Array.isArray(data?.attachments)
          ? data.attachments
          : [];
          
        const hasContent =
          typeof data?.messageBody === "string" &&
          data.messageBody.trim().length > 0;

        if (
          !data ||
          !data.fromUserId ||
          !data.toUserId ||
          !data.conversationId ||
          (!hasContent && attachments.length === 0)
        ) {
          console.log("invalid message format", data);
          return;
        }

        const { fromUserId, toUserId, messageBody, conversationId, senderType } =
          data;

        const messagePayload = {
          conversationId,
          senderId: fromUserId,
          senderType,
          content: messageBody ?? "",
          attachments,
          createdAt: new Date().toISOString(),
        };

        const messageEvent = JSON.stringify({
          type: "new_message",
          payload: messagePayload,
        });

        const receiverKey =
          senderType === "user" ? `seller_${toUserId}` : `user_${toUserId}`;

        const unseenKey = `${receiverKey}:${conversationId}`;
        const prevCount = unSeenCount.get(unseenKey) ?? 0;
        const nextCount = prevCount + 1;
        unSeenCount.set(unseenKey, nextCount);

        const receiverSocket = connectedUsers.get(receiverKey);
        if (receiverSocket && receiverSocket.readyState === WebSocket.OPEN) {
          receiverSocket.send(messageEvent);
          receiverSocket.send(
            JSON.stringify({
              type: "unseen_count_update",
              payload: {
                conversationId,
                count: nextCount,
              },
            })
          );
          console.log(`unseen count to ${receiverKey}: ${nextCount}`);
        } else {
          console.log(`user ${receiverKey} is offline, message queued`);
        }

        await producer.send({
          topic: "chat-new-message",
          messages: [
            {
              key: conversationId,
              value: JSON.stringify({
                ...messagePayload,
                toUserId,
              }),
            },
          ],
        });

        console.log(`Message queued to Kafka: ${conversationId}`);
      } catch (error) {
        console.error("Error processing WebSocket message:", error);
      }
    });

    socket.on("close", async () => {
      if (registeredUserId) {
        if (connectedUsers.get(registeredUserId) === socket) {
          connectedUsers.delete(registeredUserId);
        }
        console.log(`Disconnected user: ${registeredUserId}`);

        const isSeller = registeredUserId.startsWith("seller_");
        const redisKey = isSeller
          ? `online_seller_${registeredUserId.replace("seller_", "")}`
          : `online_user_${registeredUserId}`;

        await redis.del(redisKey);
      }
    });

    socket.on("error", (error) => {
      console.error("WebSocket error:", error);
    });
  });

  console.log("WebSocket server ready");
  return wss;
}