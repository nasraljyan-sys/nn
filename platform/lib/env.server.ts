import 'server-only';
import { z } from 'zod';

/**
 * Server-side configuration. Read lazily, so a missing variable fails the request that
 * needs it with a clear message instead of failing the build.
 *
 * None of these may ever get a NEXT_PUBLIC_ prefix. The browser does not talk to Supabase
 * directly: every call goes through this server (SECURITY-PLAN §3.6). The one exception is
 * a campaign file, which the browser sends straight to private storage, to an address this
 * server signed for that one file (lib/campaigns/uploads.ts).
 */
const schema = z.object({
  /** Public address of this application; used in the links sent by email. */
  APP_ORIGIN: z.url(),
  SUPABASE_URL: z.url(),
  /** The publishable (anon) key. It identifies the project; access is decided by RLS. */
  SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
  /** The secret (service) key. Used only by lib/supabase/system.ts. */
  SUPABASE_SECRET_KEY: z.string().min(20),
  /** Who sends notification emails: nobody, a mail server (`smtp`), or the local mail catcher (`mailpit`). */
  MAIL_PROVIDER: z.preprocess((value) => value || 'none', z.enum(['none', 'smtp', 'mailpit'])),
  /** Address of the local mail catcher. Only used with MAIL_PROVIDER=mailpit. */
  MAILPIT_URL: z.preprocess((value) => value || undefined, z.url().optional()),
  /** The mail server and the address the emails come from. Only used with MAIL_PROVIDER=smtp (lib/notices/mail.ts). */
  SMTP_HOST: z.preprocess((value) => value || undefined, z.string().optional()),
  SMTP_PORT: z.preprocess((value) => value || 465, z.coerce.number().int().min(1).max(65535)),
  SMTP_USER: z.preprocess((value) => value || undefined, z.string().optional()),
  SMTP_PASSWORD: z.preprocess((value) => value || undefined, z.string().optional()),
  MAIL_FROM: z.preprocess((value) => value || undefined, z.email().optional()),
  /** What the scheduler shows to be let in (app/api/cron). Empty: there is no scheduler, and the agency's pages do its work. */
  CRON_SECRET: z.preprocess((value) => value || undefined, z.string().min(16).optional()),
  /** `on` or `off`: the nine demo campaigns on the public site. Empty: on everywhere but in production (lib/site/campaigns.ts). */
  DEMO_CAMPAIGNS: z.preprocess((value) => value || undefined, z.enum(['on', 'off']).optional()),
  /** The agency's own YouTube Data API key. Empty until the owner approves connecting it; readings are then by hand. */
  YOUTUBE_API_KEY: z.preprocess((value) => value || undefined, z.string().min(20).optional()),
});

export type ServerEnv = z.infer<typeof schema>;

let cached: ServerEnv | undefined;

export function serverEnv(): ServerEnv {
  if (!cached) {
    const parsed = schema.safeParse(process.env);
    if (!parsed.success) {
      const missing = parsed.error.issues.map((issue) => issue.path.join('.')).join(', ');
      throw new Error(`Server configuration is incomplete: ${missing}. See platform/.env.example.`);
    }
    cached = parsed.data;
  }
  return cached;
}
