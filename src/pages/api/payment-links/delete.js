export const prerender = false;

import { cmsJsonResponse, requireStudioApiAuth } from '../../../utils/cmsApi';
import { getRuntimeEnv, getStudioPasscode, timingSafeEqualStrings } from '../../../utils/paymentToken.js';
import { deleteShopifyDraftOrder } from '../../../utils/shopifyAdmin.js';

function jsonResponse(data, status = 200) {
  return cmsJsonResponse(data, status);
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

  const numericId = String(body?.numericId || '').trim();
  if (!/^\d+$/.test(numericId)) {
    return jsonResponse({ error: 'Invalid Draft Order ID.' }, 400);
  }

  const env = getRuntimeEnv(locals);
  const adminToken = env.SHOPIFY_ADMIN_TOKEN || env.SHOPIFY_ADMIN_ACCESS_TOKEN;
  const domain = env.SHOPIFY_STORE_DOMAIN || env.PUBLIC_SHOPIFY_DOMAIN || 'sb-floristry.myshopify.com';
  const apiVersion = env.SHOPIFY_ADMIN_API_VERSION || '2025-01';

  if (!adminToken) {
    return jsonResponse({ error: 'SHOPIFY_ADMIN_TOKEN is not configured.' }, 400);
  }

  try {
    const result = await deleteShopifyDraftOrder({
      domain,
      adminToken,
      apiVersion,
      numericId,
    });
    return jsonResponse({ success: true, deletedId: result.deletedId });
  } catch (err) {
    return jsonResponse({ error: `Unable to delete Draft Order: ${err.message}` }, 502);
  }
}
