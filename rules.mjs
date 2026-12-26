// Which pages open inside the app and which open in another app (WhatsApp, Mail, Maps, the browser).
export const HOME = 'https://tixpassport.com';
const host = (u) => { const m = /^https:\/\/([^/?#:@\\]+)(?::\d+)?(?:[/?#]|$)/i.exec(u || ''); return m ? m[1].toLowerCase() : ''; };
const is = (h, d) => h === d || h.endsWith('.' + d);
export const ours = (u) => is(host(u), 'tixpassport.com');
const pay = (u) => is(host(u), 'korapay.com') || is(host(u), 'korahq.com');
// from: the page we are on now. During a card payment the bank shows its own page, so anything secure may follow a payment page.
export function where(url, from, top = true) {
  if (/^(about:|blob:|data:)/i.test(url)) return 'stay'; if (!top) return /^https:/i.test(url) ? 'stay' : 'block';
  if (ours(url) || pay(url)) return 'stay';
  if (/^https:/i.test(url)) return from && !ours(from) ? 'stay' : 'out';
  return /^(mailto|tel|sms|whatsapp):/i.test(url) ? 'out' : 'block';
}
