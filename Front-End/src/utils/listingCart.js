/**
 * Can this card add straight to the cart, or must the shopper open the product
 * page first (to pick a variant / because it is out of stock)?
 */
export function canQuickAddFromCard(product) {
  if (!product) return false;
  const stock = product.remainingStock ?? product.stockQuantity;
  if (stock != null && Number(stock) <= 0) return false;
  if (product.hasVariants && !product.listingVariantId) return false;
  return true;
}
