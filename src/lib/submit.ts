/*
  Sends one form row to Supabase through its REST API.
  A submission counts as received only when Supabase answers 201 Created.
*/
const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/+$/, "");
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isBackendConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

export type SubmitFailure = "not-configured" | "network" | "rejected";

export class SubmitError extends Error {
  constructor(public kind: SubmitFailure) {
    super(kind);
  }
}

export type Table = "campaign_requests" | "publisher_applications";

export async function submitRow(table: Table, row: Record<string, unknown>): Promise<void> {
  if (!isBackendConfigured) throw new SubmitError("not-configured");

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 15000);
  let response: Response;
  try {
    response = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_KEY!,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        Prefer: "return=minimal",
      },
      body: JSON.stringify(row),
      signal: controller.signal,
    });
  } catch {
    throw new SubmitError("network");
  } finally {
    window.clearTimeout(timer);
  }
  if (response.status !== 201) throw new SubmitError("rejected");
}

export const failureMessage: Record<SubmitFailure, string> = {
  "not-configured":
    "استقبال الطلبات غير مفعّل في هذه النسخة من الموقع، فلم يُحفظ طلبك. بياناتك باقية في النموذج، وتقدر تعيد المحاولة بعد التفعيل.",
  network: "تعذّر الإرسال، ولم يُحفظ طلبك. تأكد من اتصالك بالإنترنت ثم أعد المحاولة. بياناتك باقية في النموذج.",
  rejected: "ما قدرنا نحفظ طلبك الآن. بياناتك باقية في النموذج، جرّب إعادة المحاولة بعد قليل.",
};
