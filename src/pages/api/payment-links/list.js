export const prerender = false;

import { cmsJsonResponse, requireStudioApiAuth } from '../../../utils/cmsApi';
import {
  buildShortClientUrl,
  getPaymentSecret,
  getRuntimeEnv,
  getStudioPasscode,
  signDraftOrderLink,
  timingSafeEqualStrings,
} from '../../../utils/paymentToken.js';
import { listShopifyStudioDraftOrders } from '../../../utils/shopifyAdmin.js';

function jsonResponse(data, status = 200) {
  return cmsJsonResponse(data, status);
}

export async function POST({ request, locals }) {
  const { errorResponse } = await requireStudioApiAuth(request, locals);
  if (errorResponse) return errorResponse;

  const { passcode: studioPasscode } = getStudioPasscode(locals);
  const { secret: paymentSecret } = getPaymentSecret(locals);

  if (!studioPasscode || !paymentSecret) {
    return jsonResponse(
      {
        error:
          'Server configuration missing: set STUDIO_PASSCODE and PAYMENT_LINK_SECRET in Cloudflare Pages environment variables.',
      },
      500
    );
  }

  let body = {};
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

  const env = getRuntimeEnv(locals);
  const adminToken = env.SHOPIFY_ADMIN_TOKEN || env.SHOPIFY_ADMIN_ACCESS_TOKEN;
  const domain = env.SHOPIFY_STORE_DOMAIN || env.PUBLIC_SHOPIFY_DOMAIN || 'sb-floristry.myshopify.com';
  const apiVersion = env.SHOPIFY_ADMIN_API_VERSION || '2025-01';

  if (!adminToken) {
    return jsonResponse({ error: 'SHOPIFY_ADMIN_TOKEN is not configured.' }, 400);
  }

  try {
    const rawInvoices = await listShopifyStudioDraftOrders({
      domain,
      adminToken,
      apiVersion,
      limit: 40,
    });

    const origin = new URL(request.url).origin;
    const invoices = [];
    const clientMap = new Map();

    for (const inv of rawInvoices) {
      const sig = await signDraftOrderLink(inv.numericId, paymentSecret, inv.exp);
      const clientUrl = buildShortClientUrl(origin, inv.numericId, sig, inv.exp);
      invoices.push({ ...inv, clientUrl });

      const clientName = (inv.client || '').trim();
      if (clientName && clientName !== 'Valued Client') {
        const key = clientName.toLowerCase();
        const existing = clientMap.get(key);
        if (!existing) {
          clientMap.set(key, {
            client: clientName,
            clientEmail: inv.clientEmail || '',
            location: inv.location || '',
          });
        } else {
          if (!existing.clientEmail && inv.clientEmail) existing.clientEmail = inv.clientEmail;
          if (!existing.location && inv.location) existing.location = inv.location;
        }
      }
    }

    return jsonResponse({
      invoices,
      clients: Array.from(clientMap.values()),
    });
  } catch (err) {
    return jsonResponse(
      { error: `Unable to load Shopify Draft Orders: ${err.message}` },
      502
    );
  }
}
