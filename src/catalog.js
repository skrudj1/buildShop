import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));

/** @typedef {{ id: string, name: string, code: string }} Region */
/** @typedef {{ id: number, name: string, category: string, prices: Record<string, number> }} Product */
/** @typedef {{ regions: Region[], products: Product[] }} Catalog */

let catalogCache = null;

export function loadCatalog() {
  if (catalogCache) return catalogCache;
  const path = join(__dirname, "..", "data", "catalog.json");
  catalogCache = JSON.parse(readFileSync(path, "utf-8"));
  return catalogCache;
}

export function getRegionPrice(product, regionId) {
  return product.prices[regionId];
}

export function getProductsByRegion(regionId) {
  const { products } = loadCatalog();
  return products.map((p) => ({
    ...p,
    price: getRegionPrice(p, regionId),
  }));
}

export function findCheapestInCategory(category, regionId) {
  const products = loadCatalog().products.filter((p) => p.category === category);
  if (products.length === 0) return null;

  return products.reduce((cheapest, current) => {
    const currentPrice = getRegionPrice(current, regionId);
    const cheapestPrice = getRegionPrice(cheapest, regionId);
    return currentPrice < cheapestPrice ? current : cheapest;
  });
}

export function isCheapestInCategory(product, regionId) {
  const cheapest = findCheapestInCategory(product.category, regionId);
  return cheapest?.id === product.id;
}

export function applyDiscount(price, percent = 5) {
  return Math.round(price * (1 - percent / 100));
}
