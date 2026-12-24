import redis from '@ecommerce/redis';

export type UserAndSeller = "user" | "seller";

export async function getUnseenCount(
  receivedType: UserAndSeller,
  conversationId: string
): Promise<number> {
  const key = `unseen:${receivedType}:${conversationId}`;
  const count = await redis.get(key);
  return parseInt(String(count ?? "0"), 10) || 0;
}

export const clearUnseenCount = async (
  receivedType: UserAndSeller,
  conversationId: string
) => {
  const key = `unseen:${receivedType}:${conversationId}`;
  await redis.del(key);
};