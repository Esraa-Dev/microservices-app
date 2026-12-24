import { kafka } from "../kafka/index";

export type LogType = "info" | "error" | "warning" | "success" | "debug";

const producer = kafka.producer();

export async function sendLog(
  type: LogType,
  message: string,
  source: string
) {
  const logPayload = {
    type,
    message,
    timestamp: new Date().toISOString(),
    source,
  };

  try {
    await producer.connect();

    await producer.send({
      topic: "logs",
      messages: [{ value: JSON.stringify(logPayload) }],
    });
  } finally {
    await producer.disconnect();
  }
}