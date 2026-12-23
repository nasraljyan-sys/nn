import { Alert } from '@/components/ui/alert';

/**
 * What an action that led to this page has just done, from `?done=<key>` in the address.
 * Only a key the page itself lists says anything; the address is anybody's to write.
 */
export function DoneAlert({ done, messages }: { done: string | null | undefined; messages: Record<string, string> }) {
  if (!done || !Object.hasOwn(messages, done)) return null;
  return <Alert tone="ok">{messages[done]}</Alert>;
}
