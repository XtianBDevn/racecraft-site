import type { APIRoute } from 'astro';

export const prerender = false;

const KIT = 'https://api.kit.com/v4';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function reply(request: Request, status: number, body: Record<string, unknown>) {
  const wantsJson = (request.headers.get('accept') || '').includes('application/json');
  if (!wantsJson) {
    // No-JS form post: send the browser to a page instead of raw JSON.
    const to = status < 300 ? '/thanks' : `/signup?error=${encodeURIComponent(String(body.error || 'failed'))}`;
    return new Response(null, { status: 303, headers: { Location: to } });
  }
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

async function kit(path: string, key: string, payload: unknown) {
  const res = await fetch(`${KIT}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Kit-Api-Key': key },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Kit ${path} ${res.status}: ${text.slice(0, 300)}`);
  }
  return res.json().catch(() => ({}));
}

export const POST: APIRoute = async ({ request }) => {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return reply(request, 400, { error: 'Send the form again.' });
  }

  // Honeypot: real people never fill this in. Pretend it worked.
  if (String(form.get('company') || '').trim()) return reply(request, 200, { ok: true });

  const email = String(form.get('email') || '').trim().toLowerCase();
  const firstName = String(form.get('first_name') || '').trim().slice(0, 60);
  const division = String(form.get('division') || '').trim().slice(0, 40);
  const source = String(form.get('source') || 'site').trim().slice(0, 40);

  if (!EMAIL_RE.test(email) || email.length > 254) {
    return reply(request, 400, { error: 'Enter an email address like you@example.com.' });
  }

  const key = import.meta.env.KIT_API_KEY;
  const formId = import.meta.env.KIT_FORM_ID;
  const tagId = import.meta.env.KIT_TAG_ID;
  // Welcome sequence: email 1 is newsletter issue 01, sent to every new sign-up (see scripts/setup-kit-welcome.mjs).
  const sequenceId = import.meta.env.KIT_SEQUENCE_ID;
  if (!key || !formId) {
    console.error('KIT_API_KEY or KIT_FORM_ID is not set');
    return reply(request, 503, { error: "Sign-ups aren't open yet. Try again soon." });
  }

  try {
    const fields: Record<string, string> = { source };
    if (division) fields.division = division;
    await kit('/subscribers', key, {
      email_address: email,
      ...(firstName ? { first_name: firstName } : {}),
      fields,
    });
    // Adding to the form sends Kit's confirmation (double opt-in) email if the form uses it.
    await kit(`/forms/${formId}/subscribers`, key, { email_address: email });
    if (tagId) await kit(`/tags/${tagId}/subscribers`, key, { email_address: email });
    if (sequenceId) {
      // Don't fail the sign-up if only the welcome email enrollment breaks; log it and carry on.
      await kit(`/sequences/${sequenceId}/subscribers`, key, { email_address: email }).catch((e) => console.error(e));
    }
    return reply(request, 200, { ok: true });
  } catch (err) {
    console.error(err);
    return reply(request, 502, { error: 'Something went wrong. Try again in a minute.' });
  }
};

export const GET: APIRoute = () => new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST' } });
