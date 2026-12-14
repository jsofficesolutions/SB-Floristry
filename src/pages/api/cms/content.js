export const prerender = false;

import { cmsErrorResponse, cmsJsonResponse, requireStudioApiAuth } from '../../../utils/cmsApi';
import { getPublicDocsMeta } from '../../../utils/cmsRegistry';
import { loadAllContent } from '../../../utils/cmsStorage';

export async function GET({ request, locals }) {
  const { errorResponse } = await requireStudioApiAuth(request, locals);
  if (errorResponse) return errorResponse;

  try {
    const content = await loadAllContent(locals);
    return cmsJsonResponse({
      docs: getPublicDocsMeta(),
      ...content,
    });
  } catch (err) {
    return cmsErrorResponse(err);
  }
}
