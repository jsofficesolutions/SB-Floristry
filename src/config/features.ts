/**
 * SB Floristry - Feature Flags
 *
 * Central feature configuration for toggling commerce and legacy retail channels.
 * Keep underlying code intact for future premium relaunches (e.g., 'Editions').
 */

const enablePublicShop =
  (typeof process !== 'undefined' && process.env?.ENABLE_PUBLIC_SHOP === 'true') ||
  import.meta.env.ENABLE_PUBLIC_SHOP === 'true';

export const features = {
  // Enables Shopify catalog, product cards, collections, and cart UI
  shop: enablePublicShop,

  // Enables GoCardless recurring subscription plans & checkout
  subscriptions: false,

  // Enables legacy Gift Picker / AI Advisor quiz
  giftPicker: false,

  // Enables delivery postcode checker bar and modal
  deliveryChecker: false,
};
