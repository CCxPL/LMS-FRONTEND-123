// Bounded session memory. Historical inbox items are not replayed as toasts.
export function createEventDeduper(limit = 500) {
  const seen = new Set<string>();
  return (key: string) => {
    if (!key || seen.has(key)) return false;
    seen.add(key);
    if (seen.size > limit) { const first=seen.values().next().value; if(first!==undefined)seen.delete(first); }
    return true;
  };
}
