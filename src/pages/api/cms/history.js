export const prerender = false;

import { cmsErrorResponse, cmsJsonResponse, requireStudioApiAuth } from '../../../utils/cmsApi';
import { listHistory } from '../../../utils/cmsStorage';

export async function GET({ request, url, locals }) {
  const { errorResponse } = await requireStudioApiAuth(request, locals);
  if (errorResponse) return errorResponse;

  const limitParam = Number(url.searchParams.get('limit') || '25');
  try {
    const data = await listHistory(locals, Number.isFinite(limitParam) ? limitParam : 25);
    return cmsJsonResponse(data);
  } catch (err) {
    return cmsErrorResponse(err);
  }
}
