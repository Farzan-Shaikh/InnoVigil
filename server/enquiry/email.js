// The notification email sent to InnoVigil for each website enquiry: HTML and plain text.
// Tables and inline styles, because Outlook and Gmail ignore most other layout CSS.

import { company } from '../../src/content/company.js';
import { LOGO } from './logo.js';

export const SUBJECT = 'New Website Enquiry | InnoVigil Technologies';
const REPLY_SUBJECT = `Your enquiry to ${company.displayName}`;
const LOGO_ID = 'innovigil-logo';

// The site's palette (src/styles/tokens.css).
const NAVY = '#06152e';
const GOLD = '#d4a437';
const INK = '#101b2e';
const MUTED = '#55667f';
const LINK = '#10376b';
const LINE = '#e1e6ef';
const TINT = '#f4f6fa';
const GROUND = '#eceff6';
const FONT = "font-family:Manrope,'Segoe UI',Helvetica,Arial,sans-serif;";
const TABLE = 'role="presentation" cellpadding="0" cellspacing="0" border="0"';

const NOT_GIVEN = 'Not provided';

export const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const formatTime = (time) =>
  `${new Intl.DateTimeFormat('en-IN', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(time)} (India time)`;

const link = (href, label) => `<a href="${escapeHtml(href)}" style="color:${LINK};text-decoration:underline;">${escapeHtml(label)}</a>`;

const heading = (title) =>
  `<h2 style="margin:0 0 6px;${FONT}font-size:16px;line-height:24px;font-weight:700;color:${NAVY};">${title}</h2>`;

/** A titled group of label and value rows. A single row needs no label beside the title. */
function groupHtml({ title, rows }) {
  const cell = `border-top:1px solid ${LINE};padding:11px 0;vertical-align:top;${FONT}`;
  const body = rows
    .map(
      ({ label, text, html }) => `<tr>${rows.length > 1 ? `
<td width="36%" style="${cell}padding-right:12px;font-size:13px;line-height:22px;color:${MUTED};">${label}</td>` : ''}
<td style="${cell}font-size:15px;line-height:22px;color:${text ? INK : MUTED};word-break:break-word;">${text ? (html ?? escapeHtml(text)) : NOT_GIVEN}</td>
</tr>`,
    )
    .join('\n');
  return `<tr><td style="padding:0 32px 26px;">
${heading(title)}
<table ${TABLE} width="100%">
${body}
</table>
</td></tr>`;
}

/**
 * @param {object} enquiry cleaned values from validateEnquiry
 * @returns {{ subject: string, html: string, text: string, attachments: object[] }}
 */
export function enquiryEmail(enquiry, { submittedAt }) {
  const { name, organisation, email, phone, sector, interests, message } = enquiry;
  const dial = phone.replace(/[^\d+]/g, '');
  const mailto = `mailto:${encodeURIComponent(email).replace('%40', '@')}`;

  const groups = [
    {
      title: 'Customer',
      rows: [
        { label: 'Full name', text: name },
        { label: 'Email address', text: email, html: link(mailto, email) },
        { label: 'Phone number', text: phone, html: dial.length > 4 ? link(`tel:${dial}`, phone) : undefined },
      ],
    },
    {
      title: 'Company',
      rows: [
        { label: 'Company name', text: organisation },
        { label: 'Industry', text: sector },
      ],
    },
    {
      title: 'Selected solutions',
      rows: [{ label: 'Solutions of interest', text: interests.join(', '), html: interests.map(escapeHtml).join('<br>') }],
    },
  ];
  const submitted = formatTime(submittedAt);

  const text = [
    'New website enquiry',
    company.displayName,
    `Submitted: ${submitted}`,
    ...groups.flatMap(({ title, rows }) => ['', title.toUpperCase(), ...rows.map((row) => `${row.label}: ${row.text || NOT_GIVEN}`)]),
    '',
    'REQUIREMENT',
    message,
    '',
    `Reply to this email to answer ${name} directly.`,
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${SUBJECT}</title>
</head>
<body style="margin:0;padding:0;background-color:${GROUND};">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">Enquiry from ${escapeHtml(name)}</div>
<table ${TABLE} width="100%" bgcolor="${GROUND}" style="background-color:${GROUND};">
<tr><td align="center" style="padding:24px 12px;">
<!--[if mso]><table ${TABLE} width="600"><tr><td><![endif]-->
<table ${TABLE} width="100%" bgcolor="#ffffff" style="max-width:600px;background-color:#ffffff;">
<tr><td bgcolor="${NAVY}" style="background-color:${NAVY};border-bottom:3px solid ${GOLD};padding:24px 32px;">
<img src="cid:${LOGO_ID}" width="${LOGO.width}" height="${LOGO.height}" alt="${escapeHtml(company.displayName)}" style="display:block;border:0;width:${LOGO.width}px;height:${LOGO.height}px;${FONT}font-size:20px;font-weight:700;color:#ffffff;">
</td></tr>
<tr><td style="padding:32px 32px 28px;">
<h1 style="margin:0;${FONT}font-size:24px;line-height:32px;font-weight:700;color:${NAVY};">New website enquiry</h1>
<p style="margin:4px 0 0;${FONT}font-size:14px;line-height:22px;color:${MUTED};">Submitted ${escapeHtml(submitted)}</p>
</td></tr>
${groups.map(groupHtml).join('\n')}
<tr><td style="padding:0 32px 28px;">
${heading('Requirement')}
<table ${TABLE} width="100%"><tr><td bgcolor="${TINT}" style="background-color:${TINT};padding:16px 18px;${FONT}font-size:15px;line-height:24px;color:${INK};word-break:break-word;">${escapeHtml(message).replace(/\n/g, '<br>')}</td></tr></table>
</td></tr>
<tr><td style="padding:0 32px 32px;">
<table ${TABLE}><tr><td align="center" bgcolor="${GOLD}" style="background-color:${GOLD};mso-padding-alt:14px 28px;"><a href="${escapeHtml(`${mailto}?subject=${encodeURIComponent(REPLY_SUBJECT)}`)}" style="display:inline-block;padding:14px 28px;${FONT}font-size:15px;line-height:20px;font-weight:700;color:${NAVY};text-decoration:none;">Reply to enquiry</a></td></tr></table>
</td></tr>
<tr><td style="border-top:1px solid ${LINE};padding:18px 32px;${FONT}font-size:13px;line-height:20px;color:${MUTED};">
You can also reply to this email: the answer goes to ${escapeHtml(name)}. Sent from the enquiry form on the ${escapeHtml(company.displayName)} website.
</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr>
</table>
</body>
</html>`;

  const attachments = [{ filename: 'innovigil-logo.png', content: LOGO.base64, contentType: 'image/png', contentId: LOGO_ID }];
  return { subject: SUBJECT, html, text, attachments };
}
