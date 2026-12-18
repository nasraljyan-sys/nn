/*
  Unsent form values, kept outside React so they survive moving between pages
  and a hot reload of the hosted preview. Nothing here is stored on disk or sent anywhere.
*/
export type Draft = Record<string, string | boolean>;
export const drafts: Record<string, Draft> = {};

export function loadDrafts(saved: unknown) {
  if (saved && typeof saved === "object") Object.assign(drafts, saved as Record<string, Draft>);
}
