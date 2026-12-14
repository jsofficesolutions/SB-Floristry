export const prerender = false;

import { Resend } from 'resend';
import { cmsJsonResponse, requireStudioApiAuth } from '../../../utils/cmsApi';
import {
  getRuntimeEnv,
  getStudioPasscode,
  isAllowedClientPaymentUrl,
  timingSafeEqualStrings,
} from '../../../utils/paymentToken.js';

function jsonResponse(data, status = 200) {
  return cmsJsonResponse(data, status);
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatGbp(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '£0.00';
  return `£${num.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export async function POST({ request, locals }) {
  const { errorResponse } = await requireStudioApiAuth(request, locals);
  if (errorResponse) return errorResponse;

  const { passcode: studioPasscode } = getStudioPasscode(locals);
  if (!studioPasscode) {
    return jsonResponse({ error: 'Server configuration missing: STUDIO_PASSCODE is not set.' }, 500);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const authHeader = request.headers.get('authorization') || '';
  const bearerPasscode = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const providedPasscode =
    typeof body?.passcode === 'string' && body.passcode.trim()
      ? body.passcode.trim()
      : bearerPasscode;

  if (!(await timingSafeEqualStrings(providedPasscode, studioPasscode))) {
    return jsonResponse({ error: 'Invalid studio passcode.' }, 401);
  }

  const to = String(body?.to || '').trim();
  const client = String(body?.client || '').trim();
  const title = String(body?.title || '').trim();
  const ref = String(body?.ref || '').trim();
  const date = String(body?.date || '').trim();
  const location = String(body?.location || '').trim();
  const notes = String(body?.notes || '').trim();
  const clientUrl = String(body?.clientUrl || '').trim();
  const amount = Number(body?.amount || 0);
  const items = Array.isArray(body?.items) ? body.items : [];

  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return jsonResponse({ error: 'Please enter a valid recipient email address.' }, 400);
  }
  if (!client || !title || !clientUrl) {
    return jsonResponse({ error: 'Missing quote details or client link.' }, 400);
  }

  let requestOrigin = '';
  try {
    requestOrigin = new URL(request.url).origin;
  } catch {
    requestOrigin = '';
  }

  if (!isAllowedClientPaymentUrl(clientUrl, requestOrigin)) {
    return jsonResponse(
      {
        error:
          'Invalid client payment link URL. Only SB Floristry payment portal links may be emailed.',
      },
      400
    );
  }

  const env = getRuntimeEnv(locals);
  const apiKey = env.RESEND_API_KEY;
  if (!apiKey) {
    return jsonResponse(
      { error: 'RESEND_API_KEY is not configured in .env or Cloudflare Pages.' },
      400
    );
  }

  const fromAddress =
    env.RESEND_FROM_EMAIL || 'SB Floristry Studio <studio@mail.sbfloristry.co.uk>';

  const itemsHtml =
    items.length > 0
      ? items
          .map((item) => {
            const qty = Math.max(1, Number(item?.qty || 1));
            const label = qty > 1 ? `${qty} &times; ${escapeHtml(item?.desc)}` : escapeHtml(item?.desc);
            return `
              <tr>
                <td style="padding: 10px 12px; border-bottom: 1px solid #E5E0D8; font-size: 14px; color: #2C2A29;">${label}</td>
                <td style="padding: 10px 12px; border-bottom: 1px solid #E5E0D8; font-size: 14px; color: #1C1C1C; text-align: right; font-weight: bold;">${escapeHtml(formatGbp(item?.amount))}</td>
              </tr>
            `;
          })
          .join('')
      : '';

  const html = `
    <div style="font-family: Georgia, serif; background-color: #FAF8F5; color: #1C1C1C; max-width: 620px; margin: 0 auto; border: 1px solid #C5A059;">
      <div style="background-color: #1C1C1C; color: #FAF8F5; padding: 28px 24px; text-align: center; border-bottom: 2px solid #C5A059;">
        <p style="margin: 0 0 6px 0; font-size: 10px; letter-spacing: 0.25em; text-transform: uppercase; color: #C5A059; font-family: Arial, sans-serif;">
          SB Floristry &bull; Private Client Invoice
        </p>
        <h1 style="margin: 0; font-size: 26px; font-weight: normal; color: #FAF8F5;">
          Prepared for ${escapeHtml(client)}
        </h1>
      </div>

      <div style="padding: 28px 24px;">
        <p style="margin: 0 0 18px 0; font-size: 15px; line-height: 1.6; color: #2C2A29; font-family: Arial, sans-serif;">
          Thank you for confirming your floral commission with Sonja &amp; Biljana. Your private payment page for <strong>${escapeHtml(title)}</strong> is ready below.
        </p>

        <div style="background-color: #FFFFFF; border: 1px solid #E5E0D8; padding: 16px; margin-bottom: 20px; font-family: Arial, sans-serif; font-size: 13px; color: #2C2A29;">
          ${ref ? `<p style="margin: 0 0 6px 0;"><strong>Reference:</strong> ${escapeHtml(ref)}</p>` : ''}
          ${date ? `<p style="margin: 0 0 6px 0;"><strong>Confirmed Date:</strong> ${escapeHtml(date)}</p>` : ''}
          ${location ? `<p style="margin: 0;"><strong>Venue / Delivery:</strong> ${escapeHtml(location)}</p>` : ''}
        </div>

        ${
          itemsHtml
            ? `<table style="width: 100%; border-collapse: collapse; background-color: #FFFFFF; border: 1px solid #E5E0D8; margin-bottom: 20px; font-family: Arial, sans-serif;">
                <tbody>${itemsHtml}</tbody>
              </table>`
            : ''
        }

        <div style="background-color: #FFFFFF; border: 2px solid #C5A059; padding: 16px 20px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center;">
          <span style="font-family: Arial, sans-serif; font-size: 11px; text-transform: uppercase; letter-spacing: 0.15em; color: #8A6B2F; font-weight: bold;">Total Due: </span>
          <span style="font-size: 24px; color: #1C1C1C;">${escapeHtml(formatGbp(amount))}</span>
        </div>

        ${
          notes
            ? `<div style="background-color: #FFFFFF; border-left: 3px solid #C5A059; padding: 14px 16px; margin-bottom: 24px; font-family: Arial, sans-serif; font-size: 14px; line-height: 1.5; color: #2C2A29;">
                <p style="margin: 0 0 6px 0; font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #8A6B2F; font-weight: bold;">Note from Sonja &amp; Biljana</p>
                <p style="margin: 0; white-space: pre-line;">${escapeHtml(notes)}</p>
              </div>`
            : ''
        }

        <div style="text-align: center; margin: 28px 0 18px 0;">
          <a href="${escapeHtml(clientUrl)}" style="display: inline-block; background-color: #C5A059; color: #1A1A1A; text-decoration: none; padding: 14px 28px; font-family: Arial, sans-serif; font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.15em;">
            View Invoice &amp; Pay Securely
          </a>
        </div>

        <p style="margin: 24px 0 0 0; font-family: Arial, sans-serif; font-size: 12px; color: #666; text-align: center; border-top: 1px solid #E5E0D8; padding-top: 16px;">
          Questions? Call Sonja &amp; Biljana on 07712 707 849 or reply to this email.
        </p>
      </div>
    </div>
  `;

  try {
    const resend = new Resend(apiKey);
    const { data: resendData, error: resendError } = await resend.emails.send({
      from: fromAddress,
      to: [to],
      replyTo: 'SB Floristry <info@sbfloristry.co.uk>',
      subject: `Your SB Floristry Quote — ${title}${ref ? ` (${ref})` : ''}`,
      html,
    });

    if (resendError) {
      return jsonResponse({ error: resendError.message }, 502);
    }

    return jsonResponse({ success: true, id: resendData?.id || null });
  } catch (err) {
    return jsonResponse({ error: err.message || 'Failed to send email.' }, 500);
  }
}
