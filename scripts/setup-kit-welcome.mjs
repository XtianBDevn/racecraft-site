// One-time setup: creates the Kit welcome sequence whose first email is newsletter issue 01,
// sent within ~15 minutes of sign-up. Then set KIT_SEQUENCE_ID in Vercel to the printed id.
//
//   KIT_API_KEY=xxxx node scripts/setup-kit-welcome.mjs
//
// Running it again creates a second sequence, so run it once.
import { readFile } from 'node:fs/promises';

const key = process.env.KIT_API_KEY;
if (!key) { console.error('Set KIT_API_KEY first.'); process.exit(1); }

const api = async (method, path, body) => {
  const res = await fetch(`https://api.kit.com/v4${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Kit-Api-Key': key },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${JSON.stringify(json)}`);
  return json;
};

const html = await readFile(new URL('../emails/issue-01.html', import.meta.url), 'utf8');
// Kit wraps sequence emails in its own template, so send the email body only.
const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? html;

const { sequence } = await api('POST', '/sequences', {
  name: 'Racecraft welcome: issue 01',
  active: true,
  repeat: false,
  hold: false,
});
console.log(`Created sequence ${sequence.id}`);

await api('POST', `/sequences/${sequence.id}/emails`, {
  subject: "What's in Racecraft at launch (and what's coming to your wrist)",
  preview_text: 'Free vs Premium, your waitlist discount, and a first look at Apple Watch and AR.',
  content: body,
  position: 0,
  delay_value: 0,
  delay_unit: 'hours', // hour-based delays ignore the send schedule, so it goes out right away
  published: true,
});
console.log('Added issue 01 as email 1 (sends within ~15 minutes of sign-up).');
console.log(`\nNext: in Vercel, set KIT_SEQUENCE_ID=${sequence.id} and redeploy.`);
