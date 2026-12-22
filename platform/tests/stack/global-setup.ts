import { execFileSync } from 'node:child_process';
import path from 'node:path';

/**
 * The real-stack tests start from an empty database with every migration applied by the
 * Supabase CLI itself — the same way a hosted project receives them. No demo seed.
 */
export default function setup(): void {
  const root = path.join(import.meta.dirname, '..', '..');
  try {
    execFileSync('npx', ['supabase', 'db', 'reset', '--no-seed'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, DO_NOT_TRACK: '1' } });
  } catch (error) {
    const detail = (error as { stderr?: Buffer }).stderr?.toString().split('\n').filter(Boolean).slice(-5).join('\n');
    throw new Error(`Could not reset the local Supabase stack. Is it running (npx supabase start)?\n${detail ?? ''}`);
  }
}
