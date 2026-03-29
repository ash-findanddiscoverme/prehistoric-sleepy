import { ConcurrencyQueue } from "@/lib/utils/queue";

const renderQueue = new ConcurrencyQueue(1);

export function enqueueRender<T>(renderFn: () => Promise<T>): Promise<T> {
  return renderQueue.enqueue(renderFn);
}

export function getRenderQueueStatus() {
  return {
    active: renderQueue.active,
    pending: renderQueue.pending,
  };
}
