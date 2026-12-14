export const prerender = false;

import { cmsJsonResponse, requireStudioApiAuth } from '../../../utils/cmsApi';
import {
  buildShortClientUrl,
  getPaymentSecret,
  getRuntimeEnv,
  getStudioPasscode,
  isAllowedCheckoutUrl,
  signDraftOrderLink,
  signPaymentToken,
  timingSafeEqualStrings,
} from '../../../utils/paymentToken.js';
import { createShopifyDraftOrder } from '../../../utils/shopifyAdmin.js';

const VALID_COMMISSION_KEYS = new Set([
  'customUnit',
  'signature',
  'statement',
  'grand',
  'eventDeposit',
  'weddingDeposit',
]);

const VALID_PAYMENT_MODES = new Set(['autoDraft', 'manualUrl', 'storefrontCart']);

function jsonResponse(data, status = 200) {
  return cmsJsonResponse(data, status);
}

function cleanText(value, maxLength) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function generateDefaultRef() {
  const year = new Date().getFullYear();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `SB-${year}-${suffix}`;
}

export async function POST({ request, locals }) {
  const { errorResponse } = await requireStudioApiAuth(request, locals);
  if (errorResponse) return errorResponse;

  const { passcode: studioPasscode, isDevFallback: passcodeIsDev } = getStudioPasscode(locals);
  const { secret: paymentSecret, isDevFallback: secretIsDev } = getPaymentSecret(locals);

  if (!studioPasscode || !paymentSecret) {
    return jsonResponse(
      {
        error:
          'Server configuration missing: set STUDIO_PASSCODE and PAYMENT_LINK_SECRET in Cloudflare Pages environment variables.',
      },
      500
    );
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

  const client = cleanText(body.client, 120);
  const clientEmail = cleanText(body.clientEmail, 160);
  const title = cleanText(body.title, 160);
  const date = cleanText(body.date, 80);
  const customRef = cleanText(body.ref, 60);
  const address1 = cleanText(body.address1, 160);
  const city = cleanText(body.city, 80);
  const postcode = cleanText(body.postcode, 24);
  const location =
    [address1, city, postcode].filter(Boolean).join(', ') || cleanText(body.location, 160);
  const notes = cleanText(body.notes, 600);
  const checkoutUrl = cleanText(body.checkoutUrl, 500);

  if (!client) {
    return jsonResponse({ error: 'Client Full Name is required.' }, 400);
  }
  if (clientEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail)) {
    return jsonResponse({ error: 'Please enter a valid Client Email address.' }, 400);
  }
  if (!title) {
    return jsonResponse({ error: 'Commission / Quote Title is required.' }, 400);
  }

  const paymentMode = VALID_PAYMENT_MODES.has(body.paymentMode)
    ? body.paymentMode
    : checkoutUrl
      ? 'manualUrl'
      : 'autoDraft';

  let ref = customRef || (paymentMode === 'autoDraft' ? '' : generateDefaultRef());

  const VALID_PAYMENT_TYPES = new Set(['full', 'deposit', 'balance']);
  const paymentType = VALID_PAYMENT_TYPES.has(body.paymentType) ? body.paymentType : 'full';
  const rawFullTotal = body.totalQuoteAmount;
  const totalQuoteAmount =
    rawFullTotal !== '' && rawFullTotal !== null && rawFullTotal !== undefined && Number(rawFullTotal) > 0
      ? Math.round(Number(rawFullTotal) * 100) / 100
      : null;
  const balanceDueDate = cleanText(body.balanceDueDate, 80);

  const rawItems = Array.isArray(body.items) ? body.items : [];
  const items = [];
  for (const row of rawItems) {
    const desc = cleanText(row?.desc, 160);
    const hasUnit = row?.unitPrice !== undefined && row?.unitPrice !== null && row?.unitPrice !== '';
    const rawUnit = hasUnit ? row.unitPrice : row?.amount;
    if (!desc && (rawUnit === '' || rawUnit === undefined || rawUnit === null)) {
      continue;
    }
    const qty = Math.max(1, Math.round(Number(row?.qty || 1)));
    const unitPrice = Number(rawUnit);
    if (!desc || !Number.isFinite(unitPrice) || unitPrice < 0) {
      return jsonResponse(
        { error: 'Each line item must include a description, quantity, and valid price (£0 or more).' },
        400
      );
    }
    const itemAmount = Math.round(qty * unitPrice * 100) / 100;
    const itemObj = {
      desc,
      qty,
      unitPrice: Math.round(unitPrice * 100) / 100,
      amount: itemAmount,
    };
    if (
      typeof row?.variantId === 'string' &&
      /^gid:\/\/shopify\/ProductVariant\/\d+$/.test(row.variantId)
    ) {
      itemObj.variantId = row.variantId;
      if (row?.catalogPrice !== undefined && row?.catalogPrice !== null && Number.isFinite(Number(row.catalogPrice))) {
        itemObj.catalogPrice = Math.round(Number(row.catalogPrice) * 100) / 100;
      }
    }
    items.push(itemObj);
  }

  let amount = Number(body.amount);
  if (items.length > 0 && paymentMode === 'autoDraft') {
    amount = items.reduce((sum, item) => sum + item.amount, 0);
  } else if ((!Number.isFinite(amount) || amount <= 0) && items.length > 0) {
    amount = items.reduce((sum, item) => sum + item.amount, 0);
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return jsonResponse({ error: 'Total amount must be greater than £0.' }, 400);
  }
  amount = Math.round(amount * 100) / 100;

  const commissionKey = VALID_COMMISSION_KEYS.has(body.commissionKey)
    ? body.commissionKey
    : 'customUnit';

  let exp = null;
  if (body.expiresInDays !== null && body.expiresInDays !== undefined && body.expiresInDays !== '') {
    const days = Number(body.expiresInDays);
    if (!Number.isFinite(days) || days < 0) {
      return jsonResponse({ error: 'Link expiry days must be 0 or a positive number.' }, 400);
    }
    if (days > 0) {
      exp = Math.floor(Date.now() / 1000) + Math.round(days * 86400);
    }
  }

  let finalCheckoutUrl = '';
  let draftOrder = null;

  if (paymentMode === 'manualUrl') {
    if (!checkoutUrl || !isAllowedCheckoutUrl(checkoutUrl)) {
      return jsonResponse(
        {
          error:
            'Please paste a valid https:// Shopify Draft Order invoice link (myshopify.com, shop.app, or sbfloristry.co.uk).',
        },
        400
      );
    }
    finalCheckoutUrl = checkoutUrl;
  } else if (paymentMode === 'autoDraft') {
    const env = getRuntimeEnv(locals);
    const adminToken = env.SHOPIFY_ADMIN_TOKEN || env.SHOPIFY_ADMIN_ACCESS_TOKEN;
    const domain = env.SHOPIFY_STORE_DOMAIN || env.PUBLIC_SHOPIFY_DOMAIN || 'sb-floristry.myshopify.com';
    const apiVersion = env.SHOPIFY_ADMIN_API_VERSION || '2025-01';

    if (!adminToken) {
      return jsonResponse(
        {
          error:
            'Automatic Shopify Draft Orders require SHOPIFY_ADMIN_TOKEN to be set in your .env file (local) or Cloudflare Pages environment variables (live). You can also switch to "Paste Existing Link" or "Storefront Cart Checkout" below.',
        },
        400
      );
    }

    try {
      const created = await createShopifyDraftOrder({
        domain,
        adminToken,
        apiVersion,
        ref,
        client,
        clientEmail,
        title,
        date,
        location,
        address1,
        city,
        postcode,
        notes,
        items,
        amount,
        exp,
        paymentType,
        totalQuoteAmount,
        balanceDueDate,
      });

      if (!isAllowedCheckoutUrl(created.invoiceUrl)) {
        return jsonResponse(
          { error: 'Shopify returned an unexpected invoice URL host.' },
          502
        );
      }

      finalCheckoutUrl = created.invoiceUrl;
      if (!ref && created.name) {
        ref = created.name;
      }
      const numericId = created.id?.split('/').pop() || '';
      draftOrder = {
        id: created.id,
        numericId,
        name: created.name,
        invoiceUrl: created.invoiceUrl,
        adminUrl: numericId ? `https://${domain}/admin/draft_orders/${numericId}` : '',
      };
    } catch (err) {
      return jsonResponse(
        { error: `Shopify Draft Order creation failed: ${err.message}` },
        502
      );
    }
  }

  const payload = {
    v: 1,
    ref,
    client,
    title,
    date,
    location,
    items,
    amount,
    notes,
    paymentType,
    totalQuoteAmount,
    balanceDueDate,
    checkoutUrl: finalCheckoutUrl,
    commissionKey,
    exp,
  };

  const origin = new URL(request.url).origin;
  let url = '';
  let token = null;

  if (paymentMode === 'autoDraft' && draftOrder?.numericId) {
    const sig = await signDraftOrderLink(draftOrder.numericId, paymentSecret, exp);
    url = buildShortClientUrl(origin, draftOrder.numericId, sig, exp);
  } else {
    token = await signPaymentToken(payload, paymentSecret);
    url = `${origin}/client-payment/?q=${encodeURIComponent(token)}`;
  }

  return jsonResponse({
    url,
    token,
    payload,
    isDevFallback: passcodeIsDev || secretIsDev,
    draftOrder,
  });
}
