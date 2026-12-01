export const prerender = false;
import { Resend } from 'resend';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export async function POST({ request, locals }) {
  try {
    const contentType = request.headers.get('content-type') || '';
    let data = {};
    const attachments = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const tributeTypes = [];

      for (const [key, value] of formData.entries()) {
        if (value instanceof File) {
          if (value.size > 0 && attachments.length < 3) {
            if (value.size > 5 * 1024 * 1024) {
              return new Response(
                JSON.stringify({ error: `Attachment "${value.name}" exceeds the 5MB per-image limit.` }),
                { status: 400, headers: { 'Content-Type': 'application/json' } }
              );
            }
            const buffer = await value.arrayBuffer();
            attachments.push({
              filename: value.name || `inspiration-${attachments.length + 1}.jpg`,
              content: arrayBufferToBase64(buffer),
            });
          }
        } else if (key === 'tributeTypes') {
          if (String(value).trim()) tributeTypes.push(String(value).trim());
        } else {
          data[key] = String(value).trim();
        }
      }

      if (tributeTypes.length > 0) {
        data.tributeTypes = tributeTypes.join(', ');
      }
    } else {
      data = await request.json();
    }

    const name = String(data.name || '').trim();
    const email = String(data.email || '').trim();
    const phone = String(data.phone || '').trim();
    const role = String(data.role || '').trim();
    const company = String(data.company || '').trim();
    const interest = String(data.interest || data.commissionType || data.enquiryType || 'General Studio Enquiry').trim();
    const date = String(data.date || '').trim();
    const postcode = String(data.postcode || data.venue || '').trim();
    const budget = String(data.budget || '').trim();
    const tributeTypes = Array.isArray(data.tributeTypes)
      ? data.tributeTypes.join(', ')
      : String(data.tributeTypes || '').trim();
    const palette = String(data.palette || '').trim();
    const notes = String(data.message || data.notes || '').trim();
    const sourcePage = String(data.sourcePage || '').trim();

    if (!name || !email) {
      return new Response(
        JSON.stringify({ error: 'Please provide both your name and email address.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const apiKey =
      locals?.runtime?.env?.RESEND_API_KEY ||
      import.meta.env.RESEND_API_KEY ||
      (typeof process !== 'undefined' ? process.env.RESEND_API_KEY : undefined);

    if (!apiKey) {
      console.error('RESEND_API_KEY is not defined.');
      return new Response(
        JSON.stringify({ error: 'Server configuration error: RESEND_API_KEY is missing.' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const resend = new Resend(apiKey);

    const fromAddress =
      locals?.runtime?.env?.RESEND_FROM_EMAIL ||
      import.meta.env.RESEND_FROM_EMAIL ||
      (typeof process !== 'undefined' ? process.env.RESEND_FROM_EMAIL : undefined) ||
      'SB Floristry Studio <studio@mail.sbfloristry.co.uk>';

    const targetRecipient =
      locals?.runtime?.env?.RESEND_TO_EMAIL ||
      import.meta.env.RESEND_TO_EMAIL ||
      (typeof process !== 'undefined' ? process.env.RESEND_TO_EMAIL : undefined) ||
      'studio@sbfloristry.co.uk';

    let formattedDate = 'Flexible / To be confirmed';
    if (date) {
      const parsed = new Date(date);
      formattedDate = Number.isNaN(parsed.getTime())
        ? date
        : parsed.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    }

    const rows = [
      ['Name', name],
      role ? ['Role', role] : null,
      company ? ['Company / Branch / Venue', company] : null,
      ['Email Address', `<a href="mailto:${escapeHtml(email)}" style="color: #8A6A45; text-decoration: none;">${escapeHtml(email)}</a>`, true],
      phone ? ['Telephone', `<a href="tel:${escapeHtml(phone)}" style="color: #1A1A1A; text-decoration: none;">${escapeHtml(phone)}</a>`, true] : null,
      ['Service / Enquiry Type', interest],
      ['Date', formattedDate],
      postcode ? ['Postcode / Venue', postcode] : null,
      budget ? ['Approximate Budget', budget] : null,
      tributeTypes ? ['Tribute Type(s)', tributeTypes] : null,
      sourcePage ? ['Submitted From', sourcePage] : null,
    ].filter(Boolean);

    const rowsHtml = rows
      .map(([label, val, isRawHtml]) => {
        const displayValue = isRawHtml ? val : escapeHtml(val);
        return `
          <tr>
            <td style="padding: 8px 0; color: #736C63; width: 170px; vertical-align: top;">${escapeHtml(label)}:</td>
            <td style="padding: 8px 0; color: #1A1A1A; font-weight: 500;">${displayValue}</td>
          </tr>
        `;
      })
      .join('');

    const studioEmailHtml = `
      <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 620px; margin: 0 auto; color: #1A1A1A; line-height: 1.6; border: 1px solid #EBE7DF; padding: 32px; background-color: #FAF8F5;">
        <h2 style="font-family: Georgia, serif; font-size: 24px; color: #1A1A1A; border-bottom: 2px solid #C5A059; padding-bottom: 12px; margin-top: 0;">
          New Studio Enquiry
        </h2>
        <p style="font-size: 13px; text-transform: uppercase; letter-spacing: 0.15em; color: #8A6A45; font-weight: bold;">
          ${escapeHtml(interest)}
        </p>

        <table style="width: 100%; border-collapse: collapse; margin: 24px 0; font-size: 15px;">
          ${rowsHtml}
        </table>

        ${palette ? `
        <div style="background-color: #FFFFFF; border-left: 3px solid #C5A059; padding: 18px 20px; margin: 16px 0;">
          <h4 style="margin: 0 0 8px 0; font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; color: #736C63;">Colour Palette &amp; Style Direction:</h4>
          <p style="margin: 0; font-size: 15px; white-space: pre-line; color: #2C2A29;">${escapeHtml(palette)}</p>
        </div>` : ''}

        ${notes ? `
        <div style="background-color: #FFFFFF; border-left: 3px solid #1A1A1A; padding: 18px 20px; margin: 16px 0;">
          <h4 style="margin: 0 0 8px 0; font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; color: #736C63;">Brief Details &amp; Notes:</h4>
          <p style="margin: 0; font-size: 15px; white-space: pre-line; color: #2C2A29;">${escapeHtml(notes)}</p>
        </div>` : ''}

        ${attachments.length > 0 ? `
        <p style="font-size: 13px; color: #8A6A45; font-weight: bold; margin-top: 16px;">
          ${attachments.length} inspiration image${attachments.length === 1 ? '' : 's'} attached.
        </p>` : ''}

        <p style="font-size: 12px; color: #8C847A; margin-top: 32px; border-top: 1px solid #E5E0D8; padding-top: 16px;">
          Received via sbfloristry.co.uk. Simply reply to this email to respond directly to ${escapeHtml(name)}.
        </p>
      </div>
    `;

    const emailPayload = {
      from: fromAddress,
      to: [targetRecipient],
      replyTo: `${name} <${email}>`,
      subject: `[Enquiry] ${interest} — ${name}`,
      html: studioEmailHtml,
    };

    if (attachments.length > 0) {
      emailPayload.attachments = attachments;
    }

    const { data: resendData, error: resendError } = await resend.emails.send(emailPayload);

    if (resendError) {
      console.error('Resend delivery error:', resendError);
      return new Response(
        JSON.stringify({ error: resendError.message }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ success: true, id: resendData?.id }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('API endpoint error:', err);
    return new Response(
      JSON.stringify({ error: err.message || 'Internal server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
