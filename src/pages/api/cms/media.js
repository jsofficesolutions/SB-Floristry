export const prerender = false;

import { cmsErrorResponse, cmsJsonResponse, requireStudioApiAuth } from '../../../utils/cmsApi';
import { listMedia } from '../../../utils/cmsStorage';

export async function GET({ request, locals }) {
  const { errorResponse } = await requireStudioApiAuth(request, locals);
  if (errorResponse) return errorResponse;

  try {
    const data = await listMedia(locals);
    return cmsJsonResponse(data);
  } catch (err) {
    return cmsErrorResponse(err);
  }
}
