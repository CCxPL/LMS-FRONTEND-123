// One refresh in flight per refresh-token identity. No cross-session sharing.
export function createSingleFlight<T>() {
  const pending = new Map<string, Promise<T>>();
  return (key: string, operation: () => Promise<T>): Promise<T> => {
    const existing = pending.get(key);
    if (existing) return existing;
    const task = Promise.resolve().then(operation);
    pending.set(key, task);
    const clear = () => { if (pending.get(key) === task) pending.delete(key); };
    void task.then(clear, clear);
    return task;
  };
}
