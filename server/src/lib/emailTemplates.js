const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function layout({ heading, intro, button, url, note }) {
  const html = `<!doctype html><html><body style="margin:0;background:#f5f7f2;font-family:Arial,Helvetica,sans-serif;color:#161a17">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" style="max-width:520px;background:#ffffff;border:1px solid #d6ddd1;border-radius:12px" cellpadding="0" cellspacing="0">
<tr><td style="height:8px;background:repeating-linear-gradient(90deg,#161a17 0 14px,#ffffff 14px 20px);border-radius:12px 12px 0 0"></td></tr>
<tr><td style="padding:24px">
<p style="margin:0 0 4px;font-size:13px;color:#4a7a2f;font-weight:bold;text-transform:uppercase;letter-spacing:.06em">Tiv Assistant - Wasem</p>
<h1 style="margin:0 0 14px;font-size:22px">${esc(heading)}</h1>
<p style="font-size:16px;line-height:1.5;margin:0 0 20px">${esc(intro)}</p>
<p style="margin:0 0 20px"><a href="${esc(url)}" style="background:#4a7a2f;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:bold;display:inline-block">${esc(button)}</a></p>
<p style="font-size:13px;color:#5a645c;line-height:1.5;margin:0 0 8px">Or copy this link into your browser:<br><span style="word-break:break-all">${esc(url)}</span></p>
<p style="font-size:13px;color:#5a645c;line-height:1.5;margin:0">${esc(note)}</p>
</td></tr></table>
<p style="font-size:12px;color:#5a645c;margin:12px 0 0">FrankieCode Solutions Limited</p>
</td></tr></table></body></html>`;
  const text = `${heading}\n\n${intro}\n\n${button}: ${url}\n\n${note}\n\nTiv Assistant - Wasem, by FrankieCode Solutions Limited`;
  return { html, text };
}

export function verifyEmailMessage(name, url) {
  return {
    subject: 'Confirm your email for Tiv Assistant - Wasem',
    ...layout({
      heading: `Welcome, ${name}`,
      intro: 'Please confirm your email address to finish creating your account. The link works for 24 hours.',
      button: 'Confirm my email',
      url,
      note: 'If you did not create this account, you can ignore this email and nothing will happen.',
    }),
  };
}

export function resetEmailMessage(name, url) {
  return {
    subject: 'Reset your Tiv Assistant - Wasem password',
    ...layout({
      heading: 'Reset your password',
      intro: `Hello ${name}, we received a request to reset your password. Use the button to choose a new one. The link works for 1 hour and can be used once.`,
      button: 'Choose a new password',
      url,
      note: 'If you did not ask for this, ignore this email. Your password will stay the same.',
    }),
  };
}
