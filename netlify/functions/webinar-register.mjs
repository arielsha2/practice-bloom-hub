// Netlify Function: sends a webinar registration (name + email) to Flodesk.
// Lives at /.netlify/functions/webinar-register
//
// Set these in Netlify > Site configuration > Environment variables (never in the page itself):
//   FLODESK_API_KEY     - Flodesk > Account settings > Integrations > API keys
//   FLODESK_SEGMENT_ID  - the ID of the Flodesk segment for this webinar
//                         (its welcome/workflow email sends the Zoom link)

const API = 'https://api.flodesk.com/v1';

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const key = process.env.FLODESK_API_KEY || process.env.flodek_api_key;
  let body;
  try { body = await req.json(); } catch { return json({ error: 'bad_json' }, 400); }

  // Each webinar date has its own Flodesk segment (its workflow sends that date's Zoom link).
  // The page sends its WEBINAR_KEY; an unknown or missing key falls back to the first webinar.
  const SEGMENTS = {
    'clinic-webinar-2026-12-15': process.env.FLODESK_SEGMENT_ID || '6b195fb4202393ee8ec61a12', // "webinar dec 26"
    'clinic-webinar-2026-12-27': process.env.FLODESK_SEGMENT_ID_DEC27 || '6b232d58354ebc5cf3ae31ad',   // "second webinar dec 26"
  };
  const segment = SEGMENTS[String(body.webinar || '')] || SEGMENTS['clinic-webinar-2026-12-15'];
  if (!key || !segment || segment.startsWith('__')) return json({ error: 'not_configured' }, 500);

  const name = String(body.name || '').trim().slice(0, 100);
  const email = String(body.email || '').trim().toLowerCase().slice(0, 200);
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: 'invalid_input' }, 400);
  }
  const [first, ...rest] = name.split(/\s+/);

  const headers = {
    'Authorization': 'Basic ' + Buffer.from(key + ':').toString('base64'),
    'Content-Type': 'application/json',
    'User-Agent': 'TherapyKeys Webinar (https://therapykeys.co.il)',
  };

  // 1) Create or update the subscriber, adding them to the webinar segment in the same call
  //    (joining the segment is what triggers the Flodesk workflow)
  const r1 = await fetch(`${API}/subscribers`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ email, first_name: first, last_name: rest.join(' ') || undefined, segment_ids: [segment] }),
  });
  if (!r1.ok) {
    console.error('flodesk subscriber failed', r1.status, await r1.text());
    return json({ error: 'flodesk_failed' }, 502);
  }
  const sub = await r1.json().catch(() => ({}));
  if ((sub.segments || []).some(s => s && s.id === segment)) return json({ ok: true });

  // 2) Fallback: add them to the segment by subscriber id
  const r2 = await fetch(`${API}/subscribers/${encodeURIComponent(sub.id || email)}/segments`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ segment_ids: [segment] }),
  });
  if (!r2.ok) {
    console.error('flodesk segment failed', r2.status, await r2.text());
    return json({ error: 'flodesk_segment_failed' }, 502);
  }

  return json({ ok: true });
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json' } });
}
