// Vercel serverless function: receives the "Request an Estimate" form.
// Delivery is set with environment variables in the Vercel project:
//   RESEND_API_KEY + CONTACT_TO_EMAIL (+ optional CONTACT_FROM_EMAIL)  -> emails each lead
//   FORM_WEBHOOK_URL                                                    -> POSTs each lead as JSON (e.g. a GoHighLevel inbound webhook)
// Both can be set. With neither set, leads are only written to the function logs.

const clean = (v, max = 2000) => String(v ?? '').replace(/[<>]/g, '').trim().slice(0, max);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});

  // Honeypot: bots fill the hidden "company" field.
  if (body.company) return res.status(200).json({ ok: true });

  const lead = {
    firstName: clean(body.firstName, 80),
    lastName: clean(body.lastName, 80),
    phone: clean(body.phone, 40),
    startTime: clean(body.startTime, 80),
    referral: clean(body.referral, 40),
    referralOther: clean(body.referralOther, 200),
    description: clean(body.description, 4000),
    source: 'marvin-tile-website',
    submittedAt: new Date().toISOString(),
  };

  if (!lead.firstName || !lead.lastName || lead.phone.replace(/\D/g, '').length < 10 || !lead.startTime || !lead.referral || !lead.description) {
    return res.status(400).json({ error: 'Missing or invalid fields' });
  }

  // Up to 4 photos, already resized to JPEG in the visitor's browser.
  const MAX_PHOTOS = 4, MAX_PHOTO_BYTES = 2.5 * 1024 * 1024;
  const photos = (Array.isArray(body.photos) ? body.photos : []).slice(0, MAX_PHOTOS)
    .filter(p => p && typeof p.data === 'string' && /^[A-Za-z0-9+/=]+$/.test(p.data) && p.data.length * 0.75 <= MAX_PHOTO_BYTES)
    .map((p, i) => ({
      filename: (clean(p.name, 80).replace(/[^\w.\- ]/g, '').replace(/\.[^.]*$/, '') || `photo-${i + 1}`) + '.jpg',
      content: p.data,
    }));
  lead.photoCount = photos.length;

  console.log('New lead', JSON.stringify(lead));

  const tasks = [];

  const toEmail = process.env.CONTACT_TO_EMAIL || 'mayantile.ut@gmail.com';
  if (process.env.RESEND_API_KEY) {
    const text = [
      `Name: ${lead.firstName} ${lead.lastName}`,
      `Phone: ${lead.phone}`,
      `Wants to start: ${lead.startTime}`,
      `Photos attached: ${photos.length}`,
      `Heard about Marvin from: ${lead.referral}${lead.referralOther ? ` (${lead.referralOther})` : ''}`,
      '',
      'Project description:',
      lead.description,
    ].join('\n');
    tasks.push(fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM_EMAIL || 'Aguilar Tile Website <leads@aguilartile.com>',
        to: toEmail.split(',').map(s => s.trim()),
        subject: `New tile estimate request: ${lead.firstName} ${lead.lastName}`,
        text,
        ...(photos.length ? { attachments: photos } : {}),
      }),
    }).then(r => { if (!r.ok) throw new Error(`Resend ${r.status}`); }));
  }

  if (process.env.FORM_WEBHOOK_URL) {
    tasks.push(fetch(process.env.FORM_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(lead),
    }).then(r => { if (!r.ok) throw new Error(`Webhook ${r.status}`); }));
  }

  const results = await Promise.allSettled(tasks);
  const failed = results.filter(r => r.status === 'rejected');
  failed.forEach(f => console.error('Lead delivery failed:', f.reason));

  if (tasks.length && failed.length === tasks.length) {
    return res.status(502).json({ error: 'Could not deliver lead' });
  }
  return res.status(200).json({ ok: true });
}
