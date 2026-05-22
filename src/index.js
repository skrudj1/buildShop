import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  loadCatalog,
  getProductsByRegion,
  getRegionPrice,
  findCheapestInCategory,
  isCheapestInCategory,
  applyDiscount,
} from "./catalog.js";
import { createPrompt, selectFromList, askYesNo } from "./io.js";
import {
  formatOrderLine,
  buildRetentionOffer,
  saveOrder,
  createOrderPayload,
} from "./order.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = join(__dirname, "..", "orders");

const catalogHelpers = {
  findCheapestInCategory,
  isCheapestInCategory,
  getRegionPrice,
  applyDiscount,
};

function printHeader() {
  console.log("\n╔══════════════════════════════════════════════════╗");
  console.log("║   Заявка на строительные материалы               ║");
  console.log("╚══════════════════════════════════════════════════╝\n");
}

function printMaterialsList(products, region) {
  console.log(`\nКаталог материалов — ${region.name} (${region.code}):\n`);
  products.forEach((p, i) => {
    console.log(`  ${i + 1}. [${p.category}] ${p.name} — ${p.price} руб.`);
  });
}

async function main() {
  printHeader();

  const catalog = loadCatalog();
  const rl = createPrompt();

  try {
    const region = await selectFromList(
      catalog.regions,
      "Выберите регион",
      rl,
      (r) => `${r.name} (${r.code})`
    );

    const productsWithPrices = getProductsByRegion(region.id);
    printMaterialsList(productsWithPrices, region);

    const selected = await selectFromList(
      productsWithPrices,
      "Выберите товар",
      rl,
      (p) => `${p.name} — ${p.price} руб.`,
      { silent: true }
    );

    console.log("\nВаш заказ:\n");
    console.log(formatOrderLine(selected, region, selected.price));

    const confirm = await askYesNo("Оформляем заявку? (y/n): ", rl);

    let finalProduct = selected;
    let finalPrice = selected.price;
    let orderMeta = {};

    if (!confirm) {
      console.log("\nПодбираем выгодное предложение...\n");

      const offer = buildRetentionOffer(selected, region.id, region, catalogHelpers);
      finalProduct = offer.product;
      finalPrice = offer.price;

      orderMeta = {
        retention: {
          type: offer.retentionType,
          originalProductId: selected.id,
          originalPrice: selected.price,
        },
      };

      if (offer.discountPercent) {
        orderMeta.retention.discountPercent = offer.discountPercent;
        orderMeta.retention.originalPriceBeforeDiscount = offer.originalPrice;
      }
      if (offer.isAlternative) {
        orderMeta.retention.isAlternative = true;
      }

      console.log(formatOrderLine(finalProduct, region, finalPrice, {
        discountPercent: offer.discountPercent,
        originalPrice: offer.originalPrice,
        isAlternative: offer.isAlternative,
      }));

      const acceptOffer = await askYesNo("Принимаем предложение? (y/n): ", rl);

      if (!acceptOffer) {
        console.log("\nЗаявка не оформлена. До свидания!\n");
        return;
      }
    }

    const order = createOrderPayload(finalProduct, region, finalPrice, orderMeta);
    const filepath = saveOrder(order, OUTPUT_DIR);

    console.log(`\nЗаявка успешно сохранена: ${filepath}\n`);
  } finally {
    rl.close();
  }
}

main().catch((err) => {
  console.error("Ошибка:", err.message);
  process.exit(1);
});
