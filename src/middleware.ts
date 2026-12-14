import { defineMiddleware } from 'astro:middleware';

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;
  const normalized = pathname.endsWith('/') && pathname.length > 1
    ? pathname.slice(0, -1)
    : pathname;

  const runtimeFlag = context.locals?.runtime?.env?.ENABLE_PUBLIC_SHOP;
  const envFlag =
    runtimeFlag ??
    (typeof process !== 'undefined' ? process.env?.ENABLE_PUBLIC_SHOP : undefined) ??
    import.meta.env.ENABLE_PUBLIC_SHOP;

  const isPublicShopEnabled = envFlag === 'true' || envFlag === true;

  if (!isPublicShopEnabled) {
    if (normalized === '/collections/gothic') {
      return context.redirect('/edits/gothic/', 301);
    }
    if (normalized === '/collections/weddings') {
      return context.redirect('/weddings-events/', 301);
    }
    if (normalized === '/collections/sympathy') {
      return context.redirect('/funerals/', 301);
    }
    if (
      normalized === '/collections' ||
      normalized.startsWith('/collections/') ||
      normalized === '/products' ||
      normalized.startsWith('/products/')
    ) {
      return context.redirect('/bespoke-bouquets/', 301);
    }
  }

  const response = await next();
  const headers = new Headers(response.headers);
  if (!headers.has('X-Content-Type-Options')) {
    headers.set('X-Content-Type-Options', 'nosniff');
  }
  if (!headers.has('Content-Security-Policy')) {
    headers.set('Content-Security-Policy', "frame-ancestors 'self'");
  }
  if (!headers.has('Permissions-Policy')) {
    headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(self)');
  }
  if (!headers.has('Referrer-Policy')) {
    headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
});
