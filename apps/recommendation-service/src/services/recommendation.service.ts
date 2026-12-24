import * as tf from '@tensorflow/tfjs';
import { fetchUserActivity } from './fetchUserActivity';

export type UserActionType =
  | 'product_view'
  | 'add_to_cart'
  | 'add_to_wishlist'
  | 'purchase';

export interface UserAction {
  productId: string;
  actionType: UserActionType;
}

export interface Interaction {
  userId: string;
  productId: string;
  actionType: UserActionType;
}

export interface Recommendation {
  productId: string;
  score: number;
}

const getActionWeight = (actionType: UserActionType): number => {
  switch (actionType) {
    case 'purchase':
      return 1.0;
    case 'add_to_cart':
      return 0.7;
    case 'add_to_wishlist':
      return 0.5;
    case 'product_view':
      return 0.1;
    default:
      return 0;
  }
};

export const fetchActivity = async (userId: string): Promise<UserAction[]> => {
  const rawActions = await fetchUserActivity(userId);
  if (!Array.isArray(rawActions)) {
    return [];
  }

  return rawActions.flatMap((item): UserAction[] => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return [];
    }

    const record = item as Record<string, unknown>;
    if (typeof record.productId !== 'string') {
      return [];
    
    }

    const actionType: UserActionType =
      record.actionType === 'purchase' ||
      record.actionType === 'add_to_cart' ||
      record.actionType === 'add_to_wishlist' ||
      record.actionType === 'product_view'
        ? record.actionType
        : 'product_view';

    return [{ productId: record.productId, actionType }];
  });
};

const preprocessData = (
  userId: string,
  userActions: UserAction[],
): {
  interactions: Interaction[];
  userMap: Record<string, number>;
  productMap: Record<string, number>;
  userCount: number;
  productCount: number;
} => {
  const userMap: Record<string, number> = { [userId]: 0 };
  const productMap: Record<string, number> = {};

  const userCount = 1;
  let productCount = 0;

  const interactions: Interaction[] = userActions.map((item) => {
    if (!(item.productId in productMap)) {
      productMap[item.productId] = productCount++;
    }

    return {
      userId,
      productId: item.productId,
      actionType: item.actionType,
    };
  });

  return {
    interactions,
    userMap,
    productMap,
    userCount,
    productCount,
  };
};

export const recommendProducts = async (
  userId: string,
): Promise<string[]> => {
  const userActions = await fetchActivity(userId);
  if (userActions.length === 0) {
    return [];
  }

  const { interactions, userMap, productMap, userCount, productCount } =
    preprocessData(userId, userActions);

  if (productCount === 0) {
    return [];
  }

  const embeddingDim = 8;

  const userInput = tf.input({ shape: [1], dtype: 'int32', name: 'userInput' });
  const productInput = tf.input({
    shape: [1],
    dtype: 'int32',
    name: 'productInput',
  });

  const userEmbedding = tf.layers
    .embedding({ inputDim: Math.max(userCount, 1), outputDim: embeddingDim })
    .apply(userInput) as tf.SymbolicTensor;

  const productEmbedding = tf.layers
    .embedding({ inputDim: Math.max(productCount, 1), outputDim: embeddingDim })
    .apply(productInput) as tf.SymbolicTensor;

  const userVector = tf.layers.flatten().apply(userEmbedding) as tf.SymbolicTensor;
  const productVector = tf.layers
    .flatten()
    .apply(productEmbedding) as tf.SymbolicTensor;

  const merged = tf.layers
    .concatenate()
    .apply([userVector, productVector]) as tf.SymbolicTensor;

  const output = tf.layers
    .dense({ units: 1, activation: 'sigmoid' })
    .apply(merged) as tf.SymbolicTensor;

  const model = tf.model({
    inputs: [userInput, productInput],
    outputs: output,
  });

  model.compile({
    optimizer: 'adam',
    loss: 'binaryCrossentropy',
    metrics: ['accuracy'],
  });

  const userTensor = tf.tensor2d(
    interactions.map((d) => [userMap[d.userId] ?? 0]),
    [interactions.length, 1],
    'int32',
  );

  const productTensor = tf.tensor2d(
    interactions.map((d) => [productMap[d.productId] ?? 0]),
    [interactions.length, 1],
    'int32',
  );

  const weightLabels = tf.tensor2d(
    interactions.map((d) => [getActionWeight(d.actionType)]),
    [interactions.length, 1],
    'float32',
  );

  await model.fit([userTensor, productTensor], weightLabels, {
    epochs: 5,
    batchSize: Math.min(32, interactions.length),
  });

  const productEntries = Object.entries(productMap);
  const allProductTensor = tf.tensor2d(
    productEntries.map(([, idx]) => [idx]),
    [productEntries.length, 1],
    'int32',
  );

  const userPredictTensor = tf.tensor2d(
    productEntries.map(() => [userMap[userId] ?? 0]),
    [productEntries.length, 1],
    'int32',
  );

  const prediction = model.predict([
    userPredictTensor,
    allProductTensor,
  ]) as tf.Tensor;

  const scores = (await prediction.data()) as Float32Array;

  const recommendations: Recommendation[] = productEntries.map(
    ([productId, idx]) => ({
      productId,
      score: scores[idx] ?? 0,
    }),
  );

  recommendations.sort((a, b) => b.score - a.score);

  userTensor.dispose();
  productTensor.dispose();
  weightLabels.dispose();
  allProductTensor.dispose();
  userPredictTensor.dispose();
  prediction.dispose();
  model.dispose();

  return recommendations.slice(0, 10).map((item) => item.productId);
};