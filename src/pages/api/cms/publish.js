export const prerender = false;

import { cmsErrorResponse, cmsJsonResponse, requireStudioApiAuth } from '../../../utils/cmsApi';
import { publishChanges } from '../../../utils/cmsStorage';

export async function POST({ request, locals }) {
  const { auth, errorResponse } = await requireStudioApiAuth(request, locals);
  if (errorResponse) return errorResponse;

  let body;
  try {
    body = await request.json();
  } catch {
    return cmsJsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  try {
    const result = await publishChanges(locals, {
      changes: body?.changes,
      uploads: body?.uploads,
      deletes: body?.deletes,
      summary: body?.summary,
      authorEmail: auth.email,
    });
    return cmsJsonResponse(result, 200);
  } catch (err) {
    return cmsErrorResponse(err);
  }
}
