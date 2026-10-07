import { NextRequest } from 'next/server';
import { POST as publishDirectPOST } from '../publish-direct/route';

export const dynamic = 'force-dynamic';

export async function POST(
  req: NextRequest,
  context: { params: { id: string } }
) {
  return publishDirectPOST(req, context);
}
