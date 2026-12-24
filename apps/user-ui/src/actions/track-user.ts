"use server";

export interface UserEventData {
  userId: string;
  productId: string;
  shopId?: string;
  action: string;
  device?: string;
  country?: string;
  city?: string;
}

export const sendKafkaEvent = async (eventData: UserEventData) => {
  try {
    const baseUrl = process.env.API_GATEWAY_URL || "http://localhost:8080/api";

    const response = await fetch(`${baseUrl}/events/track`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(eventData),
      cache: "no-store",
    });

    if (!response.ok) {
      console.error("Failed to track user event:", response.status);
    }
  } catch (error) {
    console.error("Error sending user event:", error);
  p}
};