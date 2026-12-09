const DRAFT_ORDER_FIELDS = `
  id
  name
  status
  invoiceUrl
  createdAt
  completedAt
  note2
  totalPriceSet {
    shopMoney {
      amount
      currencyCode
    }
  }
  order {
    id
    name
    displayFinancialStatus
  }
  customAttributes {
    key
    value
  }
  lineItems(first: 50) {
    nodes {
      title
      quantity
      originalUnitPriceSet {
        shopMoney {
          amount
          currencyCode
        }
      }
    }
  }
`;

async function shopifyAdminGraphQL({
  domain,
  adminToken,
  apiVersion = '2025-01',
  query,
  variables = {},
}) {
  if (!domain || !adminToken) {
    throw new Error('Missing Shopify domain or Admin API access token.');
  }

  const response = await fetch(`https://${domain}/admin/api/${apiVersion}/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': adminToken,
    },
    body: JSON.stringify({ query, variables }),
  });

  let json;
  try {
    json = await response.json();
  } catch {
    throw new Error(`Shopify Admin API returned HTTP ${response.status}`);
  }

  if (!response.ok) {
    const errMsg =
      typeof json?.errors === 'string'
        ? json.errors
        : Array.isArray(json?.errors)
          ? json.errors.map((e) => e.message).join('; ')
          : `HTTP ${response.status}`;
    throw new Error(errMsg);
  }

  if (Array.isArray(json?.errors) && json.errors.length > 0) {
    throw new Error(json.errors.map((e) => e.message).join('; '));
  }

  return json?.data;
}

function extractFallbackNote(note2) {
  if (!note2 || typeof note2 !== 'string') return '';
  const idx = note2.indexOf('Studio Note:');
  if (idx === -1) return '';
  return note2.slice(idx + 'Studio Note:'.length).trim();
}

function normalizeDraftOrder(node, domain) {
  const attrs = new Map();
  if (Array.isArray(node?.customAttributes)) {
    for (const attr of node.customAttributes) {
      if (attr?.key) attrs.set(attr.key, attr.value || '');
    }
  }

  const numericId = String(node?.id || '').split('/').pop() || '';
  const items = (node?.lineItems?.nodes || []).map((li) => {
    const unitPrice = Number(li?.originalUnitPriceSet?.shopMoney?.amount || 0);
    const qty = Math.max(1, Number(li?.quantity || 1));
    return {
      desc: li?.title || 'Floral Commission',
      qty,
      unitPrice: Math.round(unitPrice * 100) / 100,
      amount: Math.round(unitPrice * qty * 100) / 100,
    };
  });

  const amount = Number(node?.totalPriceSet?.shopMoney?.amount || 0);
  const status = node?.status || 'OPEN';
  const isPaid =
    status === 'COMPLETED' || node?.order?.displayFinancialStatus === 'PAID';
  const rawExp = attrs.get('Valid Until');
  const exp = rawExp && /^\d+$/.test(rawExp) ? Number(rawExp) : null;
  const paymentType = attrs.get('Payment Type') || 'full';
  const rawFullTotal = attrs.get('Full Quote Total');
  const totalQuoteAmount = rawFullTotal && Number.isFinite(Number(rawFullTotal)) ? Number(rawFullTotal) : null;
  const balanceDueDate = attrs.get('Balance Due Date') || '';

  return {
    id: node.id,
    numericId,
    name: node.name || '',
    status,
    isPaid,
    invoiceUrl: node.invoiceUrl || '',
    adminUrl: numericId ? `https://${domain}/admin/draft_orders/${numericId}` : '',
    createdAt: node.createdAt || '',
    completedAt: node.completedAt || null,
    orderName: node.order?.name || '',
    ref: attrs.get('Reference') || node.name || '',
    client: attrs.get('Client Name') || 'Valued Client',
    clientEmail: attrs.get('Client Email') || '',
    title:
      attrs.get('Commission') ||
      items[0]?.desc ||
      'Bespoke Floral Commission',
    date: attrs.get('Confirmed Date') || '',
    location: attrs.get('Venue / Delivery') || '',
    notes: attrs.get('Studio Note') || extractFallbackNote(node?.note2),
    paymentType,
    totalQuoteAmount,
    balanceDueDate,
    amount,
    items,
    exp,
  };
}

/**
 * Create a Shopify Draft Order via the Admin GraphQL API and return its invoice checkout URL.
 */
export async function createShopifyDraftOrder({
  domain,
  adminToken,
  apiVersion = '2025-01',
  ref,
  client,
  clientEmail = '',
  title,
  date = '',
  location = '',
  address1 = '',
  city = '',
  postcode = '',
  notes = '',
  items = [],
  amount,
  exp = null,
  paymentType = 'full',
  totalQuoteAmount = null,
  balanceDueDate = '',
}) {
  const lineItems =
    Array.isArray(items) && items.length > 0
      ? items.map((item) => {
          const quantity = Math.max(1, Math.round(Number(item?.qty) || 1));
          const unit = Number.isFinite(Number(item?.unitPrice))
            ? Number(item.unitPrice)
            : Number(item.amount) / quantity;
          const hasVariant =
            typeof item?.variantId === 'string' &&
            /^gid:\/\/shopify\/ProductVariant\/\d+$/.test(item.variantId);
          const priceMatchesCatalog =
            item?.catalogPrice === undefined ||
            item?.catalogPrice === null ||
            Math.abs(unit - Number(item.catalogPrice)) < 0.005;

          if (hasVariant && priceMatchesCatalog) {
            return {
              variantId: item.variantId,
              quantity,
            };
          }

          return {
            title: item.desc,
            quantity,
            originalUnitPriceWithCurrency: {
              amount: unit.toFixed(2),
              currencyCode: 'GBP',
            },
            requiresShipping: false,
          };
        })
      : [
          {
            title,
            quantity: 1,
            originalUnitPriceWithCurrency: {
              amount: Number(amount).toFixed(2),
              currencyCode: 'GBP',
            },
            requiresShipping: false,
          },
        ];

  const combinedLocation =
    [address1, city, postcode].filter(Boolean).join(', ') || location;

  const customAttributes = [
    { key: 'Reference', value: ref },
    { key: 'Client Name', value: client },
    { key: 'Client Email', value: clientEmail },
    { key: 'Confirmed Date', value: date },
    { key: 'Venue / Delivery', value: combinedLocation },
    { key: 'Commission', value: title },
    { key: 'Studio Note', value: notes },
    { key: 'Valid Until', value: exp ? String(exp) : '' },
    { key: 'Payment Type', value: paymentType || 'full' },
    {
      key: 'Full Quote Total',
      value:
        paymentType === 'deposit' && totalQuoteAmount
          ? Number(totalQuoteAmount).toFixed(2)
          : '',
    },
    { key: 'Balance Due Date', value: balanceDueDate },
  ].filter((attr) => Boolean(attr.value));

  const noteParts = [
    ref ? `Ref: ${ref}` : '',
    client ? `Client: ${client}` : '',
    date ? `Confirmed Date: ${date}` : '',
    combinedLocation ? `Venue / Delivery: ${combinedLocation}` : '',
    notes ? `Studio Note: ${notes}` : '',
  ].filter(Boolean);

  const input = {
    lineItems,
    note: noteParts.join(' | '),
    tags: ['studio-quote', 'private-payment', ref].filter(Boolean),
    customAttributes,
  };

  if (clientEmail) {
    input.email = clientEmail;
  }

  if (address1 || city || postcode || location) {
    const nameParts = String(client || '').trim().split(/\s+/).filter(Boolean);
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ');

    let addrLine = String(address1 || '').trim();
    const addrCity = String(city || '').trim();
    let addrZip = String(postcode || '').trim();

    if (!addrLine && !addrCity && !addrZip && location) {
      const ukPostcodeMatch = String(location).match(
        /\b([A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2})\b/i
      );
      if (ukPostcodeMatch) {
        addrZip = ukPostcodeMatch[1].toUpperCase();
        const remaining = String(location)
          .replace(ukPostcodeMatch[0], '')
          .replace(/^[,\s]+|[,\s]+$/g, '');
        if (remaining) addrLine = remaining;
      } else {
        addrLine = String(location).trim();
      }
    }

    const shippingAddress = { countryCode: 'GB' };
    if (firstName) shippingAddress.firstName = firstName;
    if (lastName) shippingAddress.lastName = lastName;
    if (addrLine) shippingAddress.address1 = addrLine;
    if (addrCity) shippingAddress.city = addrCity;
    if (addrZip) shippingAddress.zip = addrZip;

    input.shippingAddress = shippingAddress;
  }

  const mutation = `
    mutation draftOrderCreate($input: DraftOrderInput!) {
      draftOrderCreate(input: $input) {
        draftOrder {
          id
          name
          invoiceUrl
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  const data = await shopifyAdminGraphQL({
    domain,
    adminToken,
    apiVersion,
    query: mutation,
    variables: { input },
  });

  const result = data?.draftOrderCreate;
  if (Array.isArray(result?.userErrors) && result.userErrors.length > 0) {
    throw new Error(result.userErrors.map((e) => e.message).join('; '));
  }

  const draftOrder = result?.draftOrder;
  if (!draftOrder?.invoiceUrl) {
    throw new Error('Shopify did not return an invoiceUrl for the created Draft Order.');
  }

  return {
    id: draftOrder.id,
    name: draftOrder.name,
    invoiceUrl: draftOrder.invoiceUrl,
  };
}

/**
 * Fetch a single Shopify Draft Order by numeric ID (omitting PII fields blocked on Shopify Basic).
 */
export async function getShopifyDraftOrder({
  domain,
  adminToken,
  apiVersion = '2025-01',
  numericId,
}) {
  const query = `
    query getStudioDraftOrder($id: ID!) {
      draftOrder(id: $id) {
        ${DRAFT_ORDER_FIELDS}
      }
    }
  `;

  const data = await shopifyAdminGraphQL({
    domain,
    adminToken,
    apiVersion,
    query,
    variables: { id: `gid://shopify/DraftOrder/${numericId}` },
  });

  if (!data?.draftOrder) return null;
  return normalizeDraftOrder(data.draftOrder, domain);
}

/**
 * List saved studio quotes from Shopify Draft Orders tagged `studio-quote`.
 */
export async function listShopifyStudioDraftOrders({
  domain,
  adminToken,
  apiVersion = '2025-01',
  limit = 40,
}) {
  const query = `
    query listStudioDraftOrders($first: Int!) {
      draftOrders(first: $first, reverse: true, query: "tag:studio-quote") {
        nodes {
          ${DRAFT_ORDER_FIELDS}
        }
      }
    }
  `;

  const data = await shopifyAdminGraphQL({
    domain,
    adminToken,
    apiVersion,
    query,
    variables: { first: limit },
  });

  const nodes = data?.draftOrders?.nodes || [];
  return nodes.map((node) => normalizeDraftOrder(node, domain));
}

/**
 * Delete an unpaid Shopify Draft Order by numeric ID.
 */
export async function deleteShopifyDraftOrder({
  domain,
  adminToken,
  apiVersion = '2025-01',
  numericId,
}) {
  const mutation = `
    mutation deleteStudioDraftOrder($input: DraftOrderDeleteInput!) {
      draftOrderDelete(input: $input) {
        deletedId
        userErrors {
          field
          message
        }
      }
    }
  `;

  const data = await shopifyAdminGraphQL({
    domain,
    adminToken,
    apiVersion,
    query: mutation,
    variables: { input: { id: `gid://shopify/DraftOrder/${numericId}` } },
  });

  const result = data?.draftOrderDelete;
  if (Array.isArray(result?.userErrors) && result.userErrors.length > 0) {
    throw new Error(result.userErrors.map((e) => e.message).join('; '));
  }

  if (!result?.deletedId) {
    throw new Error('Shopify did not confirm Draft Order deletion.');
  }

  return { deletedId: result.deletedId };
}
