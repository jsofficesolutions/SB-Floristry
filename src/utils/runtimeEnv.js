/**
 * Merge Astro/Cloudflare runtime environment with process/import.meta env.
 */
export function getRuntimeEnv(locals) {
  const runtimeEnv = locals?.runtime?.env || {};
  const procEnv = typeof process !== 'undefined' && process.env ? process.env : {};
  const metaEnv = import.meta.env || {};
  return { ...metaEnv, ...procEnv, ...runtimeEnv };
}
