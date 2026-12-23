/** Spans of time as a person counts them. Pure: "now" is always handed in. */

const MINUTE = 60_000;

/** The span between two moments in its largest whole unit: 47 hours are 1 day. Never less than one minute. */
export function spanOf(from: Date, to: Date): { unit: 'days' | 'hours' | 'minutes'; count: number } {
  const minutes = Math.max(1, Math.floor((to.getTime() - from.getTime()) / MINUTE));
  if (minutes >= 24 * 60) return { unit: 'days', count: Math.floor(minutes / (24 * 60)) };
  if (minutes >= 60) return { unit: 'hours', count: Math.floor(minutes / 60) };
  return { unit: 'minutes', count: minutes };
}

/** Whether a deadline has passed. The moment itself counts as passed, as in the database. */
export function isPast(moment: string | Date, now: Date): boolean {
  return new Date(moment).getTime() <= now.getTime();
}
