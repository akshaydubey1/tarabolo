// Sends sign-in codes. Email through Resend (free: 3,000 a month, 100 a day). SMS is not wired yet:
// in India it needs DLT-registered templates; add an SMS sender here when you are ready.
import type { OtpSender } from './app';
import type { Http } from './payments';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

/** The sign-in email: short, bilingual, no links (codes only), so it is hard to imitate and quick to read. */
export function codeEmail(code: string, siteUrl: string) {
  const subject = `${code} is your Tara Bolo code`;
  const text = `Your Tara Bolo sign-in code is ${code}\nआपका तारा बोलो साइन-इन कोड ${code} है\n\nIt expires in 10 minutes. If you did not ask for it, ignore this email.\n${siteUrl}`;
  const html = `<!doctype html><html><body style="margin:0;background:#041236;font-family:Arial,Helvetica,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#041236;padding:32px 16px"><tr><td align="center">
<table width="440" cellpadding="0" cellspacing="0" style="max-width:440px;background:#0b1a46;border-radius:14px;padding:32px">
<tr><td style="color:#f2e3bc;font-family:Georgia,serif;font-size:24px">Tara Bolo</td></tr>
<tr><td style="color:#efe9dc;font-size:16px;padding-top:18px">Your sign-in code / आपका साइन-इन कोड</td></tr>
<tr><td style="color:#d8b26a;font-size:38px;letter-spacing:8px;font-weight:bold;padding:14px 0">${esc(code)}</td></tr>
<tr><td style="color:#8f98b8;font-size:14px;line-height:1.5">It expires in 10 minutes. If you did not ask for it, you can ignore this email.<br>कोड 10 मिनट में समाप्त हो जाएगा।</td></tr>
<tr><td style="color:#8f98b8;font-size:12px;padding-top:22px">${esc(siteUrl.replace(/^https?:\/\//, ''))} · Sitaron Ki Suno, Apni Raah Chuno</td></tr>
</table></td></tr></table></body></html>`;
  return { subject, text, html };
}

export function resendSender(opts: { apiKey: string; from: string; siteUrl: string; http?: Http }): OtpSender {
  const http = opts.http ?? (fetch as unknown as Http);
  return {
    channels: ['email'],
    async send(channel, to, code) {
      if (channel !== 'email') throw new Error('sms_not_configured');
      const m = codeEmail(code, opts.siteUrl);
      const res = await http('https://api.resend.com/emails', {
        method: 'POST',
        headers: { authorization: `Bearer ${opts.apiKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({ from: opts.from, to: [to], subject: m.subject, text: m.text, html: m.html }),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { message?: string; name?: string };
        throw new Error(`email_failed: ${res.status} ${j.name ?? ''} ${j.message ?? ''}`.trim());
      }
    },
  };
}
