export const prerender = false;

import { cmsErrorResponse, cmsJsonResponse, requireStudioApiAuth } from '../../../utils/cmsApi';
import { getMediaBlob } from '../../../utils/cmsStorage';

export async function GET({ request, url, locals }) {
  const { errorResponse } = await requireStudioApiAuth(request, locals);
  if (errorResponse) return errorResponse;

  const targetPath = url.searchParams.get('path') || '';
  if (!targetPath) {
    return cmsJsonResponse({ error: 'Missing path query parameter.' }, 400);
  }

  try {
    const { bytes, contentType } = await getMediaBlob(locals, targetPath);
    return new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(bytes.length),
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    });
  } catch (err) {
    return cmsErrorResponse(err);
  }
}
