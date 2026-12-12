import { DEMO_MODE } from '../../../lib/config';
import { json } from '../../../lib/http';
import { getStore } from '../../../lib/store';

export async function GET() {
  const store = getStore();
  return json({
    status: 'ok',
    service: 'aarogya-shakti-api',
    store: store.kind,
    demoMode: DEMO_MODE,
    time: new Date().toISOString(),
  });
}
