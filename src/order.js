import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export function formatOrderLine(product, region, price, extra = {}) {
  const lines = [
    "────────────────────────────────────────",
    `Регион:     ${region.name} (${region.code})`,
    `Товар:      ${product.name}`,
    `Категория:  ${product.category}`,
    `Цена:       ${price} руб.`,
  ];

  if (extra.discountPercent) {
    lines.push(`Скидка:     ${extra.discountPercent}%`);
    lines.push(`Было:       ${extra.originalPrice} руб.`);
  }
  if (extra.isAlternative) {
    lines.push(`Примечание: предложен более дешёвый аналог в категории «${product.category}»`);
  }

  lines.push("────────────────────────────────────────");
  return lines.join("\n");
}

export function buildRetentionOffer(selectedProduct, regionId, region, helpers) {
  const { findCheapestInCategory, isCheapestInCategory, getRegionPrice, applyDiscount } =
    helpers;

  const currentPrice = getRegionPrice(selectedProduct, regionId);

  if (isCheapestInCategory(selectedProduct, regionId)) {
    const discountedPrice = applyDiscount(currentPrice, 5);
    return {
      product: selectedProduct,
      price: discountedPrice,
      originalPrice: currentPrice,
      discountPercent: 5,
      isAlternative: false,
      retentionType: "discount",
    };
  }

  const cheapest = findCheapestInCategory(selectedProduct.category, regionId);
  const cheapestPrice = getRegionPrice(cheapest, regionId);

  return {
    product: cheapest,
    price: cheapestPrice,
    isAlternative: true,
    retentionType: "cheaper_analog",
  };
}

export function saveOrder(order, outputDir) {
  mkdirSync(outputDir, { recursive: true });

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const filename = `order-${timestamp}.json`;
  const filepath = join(outputDir, filename);

  writeFileSync(filepath, JSON.stringify(order, null, 2), "utf-8");
  return filepath;
}

export function createOrderPayload(product, region, price, meta = {}) {
  return {
    createdAt: new Date().toISOString(),
    region: {
      id: region.id,
      name: region.name,
      code: region.code,
    },
    product: {
      id: product.id,
      name: product.name,
      category: product.category,
    },
    price,
    currency: "RUB",
    ...meta,
  };
}
