export type StoredPushSubscription = {
  id: number;
  userId: string;
  endpoint: string;
  p256dh: string;
  authSecret: string;
};

export type PushPayload = {
  title: string;
  body: string;
  url: string;
  tag: string;
};

export type PushBatchResult = {
  sent: number;
  failed: number;
  expiredIds: number[];
};
