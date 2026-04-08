export function createDefaultProducts() {
  return [
    {
      id: createId(),
      name: "Arabica Coffee Beans 500g",
      barcode: "8901000000011",
      price: 449,
      stock: 24,
      category: "Beverages",
      description: "Premium roast blend with quick scan packaging.",
    },
    {
      id: createId(),
      name: "Basmati Rice 5kg",
      barcode: "8901000000028",
      price: 699,
      stock: 18,
      category: "Grocery",
      description: "Fast-moving family staple for supermarkets and kirana stores.",
    },
    {
      id: createId(),
      name: "Organic Jaggery Powder 1kg",
      barcode: "8901000000035",
      price: 185,
      stock: 32,
      category: "Grocery",
      description: "Healthy sweetener with strong repeat demand.",
    },
    {
      id: createId(),
      name: "Cold Pressed Sunflower Oil 1L",
      barcode: "8901000000042",
      price: 220,
      stock: 21,
      category: "Essentials",
      description: "Daily use cooking oil with barcode-ready packaging.",
    },
    {
      id: createId(),
      name: "Herbal Face Wash",
      barcode: "8901000000059",
      price: 175,
      stock: 28,
      category: "Personal Care",
      description: "Popular personal care SKU for mixed retail counters.",
    },
    {
      id: createId(),
      name: "Protein Energy Bar",
      barcode: "8901000000066",
      price: 65,
      stock: 40,
      category: "Snacks",
      description: "Impulse counter sale item with high margin.",
    },
    {
      id: createId(),
      name: "Sparkling Water Can",
      barcode: "8901000000073",
      price: 45,
      stock: 55,
      category: "Beverages",
      description: "Fast scan beverage item for premium stores.",
    },
    {
      id: createId(),
      name: "A4 Premium Notebook",
      barcode: "8901000000080",
      price: 120,
      stock: 36,
      category: "Stationery",
      description: "Useful for gift shops, bookstores, and office supply retail.",
    },
  ];
}

function createId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `rf-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}
