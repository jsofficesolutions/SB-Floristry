import { verifySameOriginRequest, verifyStudioAuth, type StudioAuthResult } from './studioAuth';
import { StorageError } from './cmsStorage';

const SECURITY_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Content-Type-Options': 'nosniff',
};

export function cmsJsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: SECURITY_HEADERS,
  });
}

export function cmsErrorResponse(err: unknown): Response {
  if (err instanceof StorageError) {
    return cmsJsonResponse({ error: err.message }, err.status);
  }
  const message = err instanceof Error ? err.message : 'Internal server error.';
  return cmsJsonResponse({ error: message }, 500);
}

export async function requireStudioApiAuth(
  request: Request,
  locals: unknown
): Promise<{ auth: StudioAuthResult; errorResponse?: Response }> {
  const originCheck = verifySameOriginRequest(request);
  if (!originCheck.ok) {
    return {
      auth: {
        authenticated: false,
        mode: 'unauthenticated',
        status: 403,
        error: originCheck.error || 'Forbidden cross-origin request.',
      },
      errorResponse: cmsJsonResponse(
        { error: originCheck.error || 'Forbidden cross-origin request.' },
        403
      ),
    };
  }

  const auth = await verifyStudioAuth(request, locals);
  if (!auth.authenticated) {
    return {
      auth,
      errorResponse: cmsJsonResponse(
        {
          error: auth.error || 'Authentication required.',
          authMode: auth.mode,
        },
        auth.status
      ),
    };
  }
  return { auth };
}
