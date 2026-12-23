import { NextResponse, type NextRequest } from 'next/server';
import { errorCodeOf } from '@/lib/errors';
import { csvOf, riyalsOf } from '@/lib/finance/csv';
import { exportedOf } from '@/lib/finance/narrow';
import { createClient } from '@/lib/supabase/server';
import { spanOf } from '@/lib/validation/finance';

/**
 * The ledger between two days as a file (API-SPECIFICATION §5): amounts in riyals, one line for
 * each entry. The database decides who may have it (finance and the owner), limits the span
 * and writes the export in the audit log.
 */
const headers = { 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff' };
const columns = ['created_at', 'txn_id', 'kind', 'account', 'owner_name', 'direction', 'amount_sar', 'campaign_code', 'memo', 'is_simulated'] as const;

export async function GET(request: NextRequest): Promise<NextResponse> {
  const { searchParams } = request.nextUrl;
  const from = searchParams.get('from');
  const to = searchParams.get('to');
  // Back to the page the form is on, which says what to choose instead.
  // The address is relative: `request.url` may name another host, where this person is not signed in.
  const refused = () => new NextResponse(null, { status: 303, headers: { ...headers, location: `${searchParams.get('l') === 'en' ? '/en' : ''}/admin/ledger?export=refused#export` } });
  const span = spanOf(from, to);
  if (!span) return refused();
  const person = await createClient();
  const { data, error } = await person.rpc('cmd_ledger_export', { p_from: span.from, p_to: span.to });
  if (error) {
    const code = errorCodeOf(error.message);
    if (code === 'VALIDATION_FAILED') return refused();
    // Whoever may not have the ledger is not told that there is one.
    if (code === 'UNAUTHENTICATED' || code === 'NOT_FOUND' || code === 'FORBIDDEN' || error.code === '42501') return new NextResponse(null, { status: 404, headers });
    console.error('ledger not exported', error.message);
    return new NextResponse(null, { status: 500, headers });
  }
  const rows = (Array.isArray(data) ? data : []).map(exportedOf);
  // Never a file that looks whole and is not.
  if (!Array.isArray(data) || rows.some((row) => row === null)) {
    console.error('ledger not exported', 'an entry could not be read');
    return new NextResponse(null, { status: 500, headers });
  }
  const lines = rows.flatMap((row) => (row === null ? [] : [{ ...row, amount_sar: riyalsOf(row.amount) }]));
  return new NextResponse(csvOf(columns, lines), {
    headers: { ...headers, 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="ledger-${from}-${to}.csv"` },
  });
}
