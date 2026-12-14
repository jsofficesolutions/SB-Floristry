export const prerender = false;

import { cmsJsonResponse, requireStudioApiAuth } from '../../../utils/cmsApi';
import { getStorageConfig } from '../../../utils/cmsStorage';

export async function GET({ request, locals }) {
  const { auth, errorResponse } = await requireStudioApiAuth(request, locals);
  if (errorResponse) return errorResponse;

  const storage = getStorageConfig(locals);
  return cmsJsonResponse({
    authenticated: true,
    email: auth.email,
    authMode: auth.mode,
    storageMode: storage.mode,
    owner: storage.owner,
    repo: storage.repo,
    branch: storage.branch,
  });
}
