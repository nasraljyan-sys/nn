/**
 * The calculator's slider. Its marks stand at equal distances although each is several times the
 * one before, so that ten thousand views are as easy to pick as a million; between two marks the
 * scale is even and stops at round figures.
 */
export const viewMarks = [0, 10_000, 50_000, 100_000, 500_000, 1_000_000] as const;
/** Slider steps from one mark to the next. */
const PART = 20;
export const viewSteps = (viewMarks.length - 1) * PART;

export function viewsAt(step: number): number {
  const at = Math.min(viewSteps, Math.max(0, Math.round(step)));
  const part = Math.min(viewMarks.length - 2, Math.floor(at / PART));
  const from = viewMarks[part]!, to = viewMarks[part + 1]!;
  return from + ((to - from) * (at - part * PART)) / PART;
}
/** The nearest step of a number of views. */
export function stepOf(views: number): number {
  const part = Math.max(0, viewMarks.findIndex((mark, i) => i > 0 && views <= mark) - 1);
  if (views >= viewMarks[viewMarks.length - 1]!) return viewSteps;
  const from = viewMarks[part]!, to = viewMarks[part + 1]!;
  return part * PART + Math.round(((views - from) / (to - from)) * PART);
}
