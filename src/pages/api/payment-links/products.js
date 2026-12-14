export const prerender = false;

import { cmsJsonResponse, requireStudioApiAuth } from '../../../utils/cmsApi';
import { getRuntimeEnv } from '../../../utils/paymentToken.js';

export async function GET({ request, locals }) {
  const { errorResponse } = await requireStudioApiAuth(request, locals);
  if (errorResponse) return errorResponse;

  const env = getRuntimeEnv(locals);
  const domain = env.PUBLIC_SHOPIFY_DOMAIN || 'sb-floristry.myshopify.com';
  const storefrontToken =
    env.PUBLIC_SHOPIFY_STOREFRONT_TOKEN || '35527e42586bf1abcce2dda69206eec9';

  const query = `{
    products(first: 50, sortKey: TITLE) {
      nodes {
        id
        title
        handle
        featuredImage {
          url
        }
        variants(first: 10) {
          nodes {
            id
            title
            price {
              amount
              currencyCode
            }
          }
        }
      }
    }
  }`;

  try {
    const response = await fetch(`https://${domain}/api/2024-01/graphql.json`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Storefront-Access-Token': storefrontToken,
      },
      body: JSON.stringify({ query }),
    });

    if (!response.ok) {
      return cmsJsonResponse(
        { error: `Shopify Storefront API returned HTTP ${response.status}` },
        502
      );
    }

    const json = await response.json();
    const productNodes = json?.data?.products?.nodes || [];
    const products = [];

    for (const product of productNodes) {
      const image = product?.featuredImage?.url || '';
      const variants = product?.variants?.nodes || [];
      for (const variant of variants) {
        const variantTitle = variant?.title || '';
        const hasSpecificVariant =
          variantTitle && variantTitle.toLowerCase() !== 'default title';
        const displayTitle = hasSpecificVariant
          ? `${product.title} — ${variantTitle}`
          : product.title;

        products.push({
          variantId: variant.id,
          title: product.title,
          variantTitle,
          displayTitle,
          price: Math.round(Number(variant?.price?.amount || 0) * 100) / 100,
          image,
        });
      }
    }

    return cmsJsonResponse({ products }, 200);
  } catch (err) {
    return cmsJsonResponse(
      { error: `Unable to fetch Shopify products: ${err.message}` },
      502
    );
  }
}
