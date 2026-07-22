// Next.js App Router — POST a JSON string, get back formatted JSON or a rich error.
// Works on the Edge runtime because the package is dependency-free and isomorphic.
import { NextResponse } from 'next/server';
import { format, safeParse, stats } from '@devnexus/json-formatter';

export const runtime = 'edge';

export async function POST(request: Request) {
  const body = await request.text();
  const parsed = safeParse(body);

  if (!parsed.ok) {
    return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    formatted: format(parsed.value, { indent: 2, sortKeys: true }),
    stats: stats(parsed.value),
  });
}
