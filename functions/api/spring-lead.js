const MONTHS = new Set(['March 2027', 'April 2027', 'May 2027', 'Flexible (March to May 2027)']);
const GOLFERS = new Set(['1', '2', '3', '4+']);
const GUESTS = new Set(['1', '2', '3', '4', '5', '6']);
const ATTR_FIELDS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'fbclid'];

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store'
    }
  });
}

function clean(value, max) {
  return String(value || '').trim().slice(0, max || 200);
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function onRequestPost(context) {
  const { request, env } = context;
  let form;
  try {
    form = await request.formData();
  } catch (err) {
    return json({ ok: false, error: 'Please submit the form again.' }, 400);
  }

  if (clean(form.get('company')) || clean(form.get('company_website'))) {
    return json({ ok: true });
  }

  const started = Number(form.get('form_ts') || 0);
  if (started && Date.now() - started < 1200) {
    return json({ ok: false, error: 'Please wait a moment and try again.' }, 400);
  }

  const name = clean(form.get('name'), 120);
  const email = clean(form.get('email'), 180);
  const phone = clean(form.get('phone'), 40);
  const preferredMonth = clean(form.get('preferred_month'), 80);
  const golfers = clean(form.get('golfers'), 8);
  const guests = clean(form.get('guests'), 8);

  if (!name || !isEmail(email) || !MONTHS.has(preferredMonth) || !GOLFERS.has(golfers) || !GUESTS.has(guests)) {
    return json({ ok: false, error: 'Please enter your name, a valid email, preferred month, golfers, and guests.' }, 400);
  }

  const webhook = env.LEAD_WEBHOOK_URL;
  if (!webhook) {
    return json({ ok: false, error: 'The form is not connected yet. Please check availability on this page or try again later.' }, 503);
  }

  const payload = {
    form_name: 'spring_2027_dates',
    site: 'morningsandmulligans.com',
    property: 'Mornings & Mulligans',
    name,
    email,
    phone,
    preferred_month: preferredMonth,
    golfers,
    guests,
    ad_visitor: clean(form.get('ad_visitor'), 4) === '1' ? '1' : '0',
    page_url: clean(form.get('page_url'), 500),
    submitted_at: new Date().toISOString()
  };

  ATTR_FIELDS.forEach(function (key) {
    payload[key] = clean(form.get(key), 200);
  });

  try {
    const upstream = await fetch(webhook, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!upstream.ok) {
      return json({ ok: false, error: 'The form could not be sent. Please try again.' }, 502);
    }
  } catch (err) {
    return json({ ok: false, error: 'The form could not be sent. Please try again.' }, 502);
  }

  return json({ ok: true });
}

export async function onRequestGet() {
  return json({ ok: false, error: 'Method not allowed' }, 405);
}
