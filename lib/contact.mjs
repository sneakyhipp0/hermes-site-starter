// Contact form helpers shared by the browser form and the server route (plain JS so
// node:test can run them directly).

const clean = v => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const FIELDS = ['need', 'name', 'phone', 'email', 'area', 'message'];

/** needs: the choice labels from content.contact.needs */
export function validate(input, needs) {
  const v = {
    need: clean(input?.need),
    name: clean(input?.name).slice(0, 80),
    phone: clean(input?.phone).slice(0, 30),
    email: clean(input?.email).slice(0, 254),
    area: clean(input?.area).slice(0, 60),
    // Keep line breaks in the message, drop other control characters.
    message: String(input?.message ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, ' ').replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').trim().slice(0, 1500),
  };
  const errors = {};
  if (!needs.includes(v.need)) errors.need = 'Choose what you need help with.';
  if (v.name.length < 2) errors.name = 'Please enter your name.';
  const digits = (v.phone.match(/\d/g) || []).length;
  if (digits < 10 || digits > 15 || !/^[+()\d\s.\-]+$/.test(v.phone)) errors.phone = 'Please enter a phone number we can call or text back.';
  if (v.email && !EMAIL.test(v.email)) errors.email = 'That email address does not look right.';
  if (v.area.length < 2) errors.area = 'Please enter your city or ZIP code.';
  return { value: v, errors, ok: Object.keys(errors).length === 0 };
}

export function requestText(v, siteHost) {
  return [
    `${v.need}`,
    `Name: ${v.name}`,
    `Phone: ${v.phone}`,
    v.email ? `Email: ${v.email}` : '',
    `Area: ${v.area}`,
    v.message ? `Details: ${v.message}` : '',
    siteHost ? `(Sent from ${siteHost})` : '',
  ].filter(Boolean).join('\n');
}

export function emailSubject(v) {
  return `Service request: ${v.need} (${v.area})`;
}

export function emailHref(address, v, siteHost) {
  return `mailto:${address}?subject=${encodeURIComponent(emailSubject(v))}&body=${encodeURIComponent(requestText(v, siteHost))}`;
}

export function smsHref(number, v, siteHost) {
  // iOS and Android both accept "?&body=" when the number is present.
  return `sms:${number}?&body=${encodeURIComponent(requestText(v, siteHost))}`;
}
