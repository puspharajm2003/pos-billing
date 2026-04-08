const STORAGE_KEYS = {
  products: "retailflow-products",
  sales: "retailflow-sales",
  settings: "retailflow-settings",
};

const defaultProducts = () => [
  {
    id: crypto.randomUUID(),
    name: "Arabica Coffee Beans 500g",
    barcode: "8901000000011",
    price: 449,
    stock: 24,
    category: "Beverages",
    description: "Premium roast blend for quick checkout and repeat customers.",
  },
  {
    id: crypto.randomUUID(),
    name: "Basmati Rice 5kg",
    barcode: "8901000000028",
    price: 699,
    stock: 18,
    category: "Grocery",
    description: "Fast-moving family staple for supermarkets and neighborhood stores.",
  },
  {
    id: crypto.randomUUID(),
    name: "Organic Jaggery Powder 1kg",
    barcode: "8901000000035",
    price: 185,
    stock: 32,
    category: "Grocery",
    description: "Healthy sweetener with strong repeat demand.",
  },
  {
    id: crypto.randomUUID(),
    name: "Cold Pressed Sunflower Oil 1L",
    barcode: "8901000000042",
    price: 220,
    stock: 21,
    category: "Essentials",
    description: "Daily use cooking oil with barcode-ready packaging.",
  },
  {
    id: crypto.randomUUID(),
    name: "Herbal Face Wash",
    barcode: "8901000000059",
    price: 175,
    stock: 28,
    category: "Personal Care",
    description: "Popular personal care SKU for mixed retail counters.",
  },
  {
    id: crypto.randomUUID(),
    name: "Protein Energy Bar",
    barcode: "8901000000066",
    price: 65,
    stock: 40,
    category: "Snacks",
    description: "Impulse counter sale item with high margin.",
  },
  {
    id: crypto.randomUUID(),
    name: "Sparkling Water Can",
    barcode: "8901000000073",
    price: 45,
    stock: 55,
    category: "Beverages",
    description: "Fast scan beverage item for premium stores.",
  },
  {
    id: crypto.randomUUID(),
    name: "A4 Premium Notebook",
    barcode: "8901000000080",
    price: 120,
    stock: 36,
    category: "Stationery",
    description: "Useful for gift shops, bookstores, and office supply retail.",
  },
];

const state = {
  products: loadData(STORAGE_KEYS.products, defaultProducts()),
  sales: loadData(STORAGE_KEYS.sales, []),
  settings: loadData(STORAGE_KEYS.settings, { cashierName: "", taxRate: 5 }),
  cart: [],
  activeCategory: "All",
  searchTerm: "",
};

const elements = {
  navLinks: document.querySelectorAll(".nav-link"),
  views: document.querySelectorAll(".view"),
  barcodeInput: document.getElementById("barcodeInput"),
  productSearchInput: document.getElementById("productSearchInput"),
  productGrid: document.getElementById("productGrid"),
  categoryFilters: document.getElementById("categoryFilters"),
  cartList: document.getElementById("cartList"),
  cartItemCount: document.getElementById("cartItemCount"),
  subtotalValue: document.getElementById("subtotalValue"),
  discountValue: document.getElementById("discountValue"),
  taxValue: document.getElementById("taxValue"),
  grandTotalValue: document.getElementById("grandTotalValue"),
  discountInput: document.getElementById("discountInput"),
  taxInput: document.getElementById("taxInput"),
  paymentMethodInput: document.getElementById("paymentMethodInput"),
  customerNameInput: document.getElementById("customerNameInput"),
  customerPhoneInput: document.getElementById("customerPhoneInput"),
  cashierNameInput: document.getElementById("cashierNameInput"),
  clearCartButton: document.getElementById("clearCartButton"),
  checkoutButton: document.getElementById("checkoutButton"),
  printDraftButton: document.getElementById("printDraftButton"),
  inventoryTableBody: document.getElementById("inventoryTableBody"),
  productForm: document.getElementById("productForm"),
  salesHistoryList: document.getElementById("salesHistoryList"),
  analyticsList: document.getElementById("analyticsList"),
  restockList: document.getElementById("restockList"),
  todaySalesValue: document.getElementById("todaySalesValue"),
  todayOrdersValue: document.getElementById("todayOrdersValue"),
  inventoryCountValue: document.getElementById("inventoryCountValue"),
  heroRevenueValue: document.getElementById("heroRevenueValue"),
  heroAverageBillValue: document.getElementById("heroAverageBillValue"),
  heroTopProductValue: document.getElementById("heroTopProductValue"),
  focusScannerButton: document.getElementById("focusScannerButton"),
  seedProductsButton: document.getElementById("seedProductsButton"),
  receiptTemplate: document.getElementById("receiptTemplate"),
};

bootstrap();

function bootstrap() {
  elements.cashierNameInput.value = state.settings.cashierName || "";
  elements.taxInput.value = state.settings.taxRate ?? 5;
  bindEvents();
  renderAll();
}

function bindEvents() {
  elements.navLinks.forEach((button) => {
    button.addEventListener("click", () => switchView(button.dataset.viewTarget));
  });

  elements.barcodeInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleBarcodeScan(elements.barcodeInput.value.trim());
    }
  });

  elements.productSearchInput.addEventListener("input", (event) => {
    state.searchTerm = event.target.value.trim().toLowerCase();
    renderProducts();
  });

  elements.discountInput.addEventListener("input", renderCart);
  elements.taxInput.addEventListener("input", () => {
    state.settings.taxRate = clampNumber(Number(elements.taxInput.value), 0, 100);
    persistData(STORAGE_KEYS.settings, state.settings);
    renderCart();
  });

  elements.cashierNameInput.addEventListener("input", (event) => {
    state.settings.cashierName = event.target.value;
    persistData(STORAGE_KEYS.settings, state.settings);
  });

  elements.clearCartButton.addEventListener("click", clearCart);
  elements.checkoutButton.addEventListener("click", completeSale);
  elements.printDraftButton.addEventListener("click", () => printReceipt(buildReceiptData(false)));
  elements.focusScannerButton.addEventListener("click", () => elements.barcodeInput.focus());
  elements.seedProductsButton.addEventListener("click", resetDemoData);

  elements.productForm.addEventListener("submit", (event) => {
    event.preventDefault();
    saveProduct(new FormData(event.currentTarget));
    event.currentTarget.reset();
  });

  elements.cartList.addEventListener("click", handleCartActions);
}

function switchView(viewId) {
  elements.navLinks.forEach((button) => {
    button.classList.toggle("active", button.dataset.viewTarget === viewId);
  });

  elements.views.forEach((view) => {
    view.classList.toggle("active", view.id === viewId);
  });
}

function renderAll() {
  renderCategoryFilters();
  renderProducts();
  renderCart();
  renderInventoryTable();
  renderSalesHistory();
  renderInsights();
  renderSnapshot();
}

function renderCategoryFilters() {
  const categories = ["All", ...new Set(state.products.map((product) => product.category))];

  elements.categoryFilters.innerHTML = categories
    .map(
      (category) => `
        <button class="filter-pill ${state.activeCategory === category ? "active" : ""}" data-category="${escapeHtml(category)}">
          ${escapeHtml(category)}
        </button>
      `,
    )
    .join("");

  elements.categoryFilters.querySelectorAll(".filter-pill").forEach((button) => {
    button.addEventListener("click", () => {
      state.activeCategory = button.dataset.category;
      renderProducts();
      renderCategoryFilters();
    });
  });
}

function renderProducts() {
  const filteredProducts = state.products.filter((product) => {
    const matchesCategory = state.activeCategory === "All" || product.category === state.activeCategory;
    const searchBlob = `${product.name} ${product.barcode} ${product.category}`.toLowerCase();
    const matchesSearch = !state.searchTerm || searchBlob.includes(state.searchTerm);
    return matchesCategory && matchesSearch;
  });

  if (!filteredProducts.length) {
    elements.productGrid.innerHTML = `<div class="empty-state">No products match the current search.</div>`;
    return;
  }

  elements.productGrid.innerHTML = filteredProducts
    .map(
      (product) => `
        <article class="product-card">
          <div>
            <p class="eyebrow">${escapeHtml(product.category)}</p>
            <h4>${escapeHtml(product.name)}</h4>
            <p>${escapeHtml(product.description || "Scanner-ready product for quick billing.")}</p>
          </div>
          <div class="product-meta">
            <span class="price-tag">${formatCurrency(product.price)}</span>
            <span class="stock-tag">${product.stock} in stock</span>
          </div>
          <button class="primary-button" data-add-product="${product.id}">Add to Bill</button>
        </article>
      `,
    )
    .join("");

  elements.productGrid.querySelectorAll("[data-add-product]").forEach((button) => {
    button.addEventListener("click", () => addProductToCart(button.dataset.addProduct));
  });
}

function renderCart() {
  if (!state.cart.length) {
    elements.cartList.innerHTML = `<div class="empty-state">Your cart is empty. Scan a barcode or add products from the catalog.</div>`;
  } else {
    elements.cartList.innerHTML = state.cart
      .map(
        (item) => `
          <article class="cart-item">
            <div class="cart-item-head">
              <div>
                <strong>${escapeHtml(item.name)}</strong>
                <small>${escapeHtml(item.barcode)}</small>
              </div>
              <strong>${formatCurrency(item.price * item.quantity)}</strong>
            </div>
            <div class="cart-item-foot">
              <div class="cart-item-qty">
                <button class="qty-button" data-qty-change="${item.id}" data-delta="-1">-</button>
                <span>${item.quantity}</span>
                <button class="qty-button" data-qty-change="${item.id}" data-delta="1">+</button>
              </div>
              <button class="remove-button" data-remove-item="${item.id}">Remove</button>
            </div>
          </article>
        `,
      )
      .join("");
  }

  const totals = calculateTotals();
  elements.cartItemCount.textContent = `${totals.totalItems} items`;
  elements.subtotalValue.textContent = formatCurrency(totals.subtotal);
  elements.discountValue.textContent = formatCurrency(totals.discountValue);
  elements.taxValue.textContent = formatCurrency(totals.taxValue);
  elements.grandTotalValue.textContent = formatCurrency(totals.grandTotal);
}

function renderInventoryTable() {
  if (!state.products.length) {
    elements.inventoryTableBody.innerHTML = `<tr><td colspan="5">No products available.</td></tr>`;
    return;
  }

  elements.inventoryTableBody.innerHTML = state.products
    .slice()
    .sort((left, right) => left.name.localeCompare(right.name))
    .map(
      (product) => `
        <tr>
          <td>
            <strong>${escapeHtml(product.name)}</strong>
            <small>${escapeHtml(product.description || "")}</small>
          </td>
          <td>${escapeHtml(product.barcode)}</td>
          <td>${formatCurrency(product.price)}</td>
          <td>${product.stock}</td>
          <td>${escapeHtml(product.category)}</td>
        </tr>
      `,
    )
    .join("");
}

function renderSalesHistory() {
  if (!state.sales.length) {
    elements.salesHistoryList.innerHTML = `<div class="empty-state">Completed sales will appear here with payment mode and bill amount.</div>`;
    return;
  }

  elements.salesHistoryList.innerHTML = state.sales
    .slice()
    .sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt))
    .map((sale) => {
      const itemCount = sale.items.reduce((sum, item) => sum + item.quantity, 0);
      return `
        <article class="sale-card">
          <div>
            <strong>${escapeHtml(sale.billId)}</strong>
            <small>${formatDateTime(sale.createdAt)}</small>
            <small>${escapeHtml(sale.customer.name || "Walk-in customer")} | ${escapeHtml(sale.paymentMethod)}</small>
          </div>
          <div>
            <small>${itemCount} items | ${escapeHtml(sale.cashier || "Front Desk")}</small>
            <span class="sale-total">${formatCurrency(sale.totals.grandTotal)}</span>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderInsights() {
  const productSales = new Map();

  state.sales.forEach((sale) => {
    sale.items.forEach((item) => {
      const existing = productSales.get(item.productId) || { name: item.name, quantity: 0, revenue: 0 };
      existing.quantity += item.quantity;
      existing.revenue += item.quantity * item.price;
      productSales.set(item.productId, existing);
    });
  });

  const rankedProducts = [...productSales.values()]
    .sort((left, right) => right.quantity - left.quantity)
    .slice(0, 5);

  if (!rankedProducts.length) {
    elements.analyticsList.innerHTML = `<div class="empty-state">Analytics will populate after the first completed sale.</div>`;
  } else {
    const peak = rankedProducts[0].quantity || 1;
    elements.analyticsList.innerHTML = rankedProducts
      .map(
        (product) => `
          <article class="analytics-item">
            <div>
              <strong>${escapeHtml(product.name)}</strong>
              <small>${product.quantity} units sold | ${formatCurrency(product.revenue)}</small>
            </div>
            <div class="analytics-bar"><span style="width:${(product.quantity / peak) * 100}%"></span></div>
          </article>
        `,
      )
      .join("");
  }

  const lowStock = state.products
    .filter((product) => product.stock <= 10)
    .sort((left, right) => left.stock - right.stock);

  if (!lowStock.length) {
    elements.restockList.innerHTML = `<div class="empty-state">All stocked up. No low inventory alerts right now.</div>`;
  } else {
    elements.restockList.innerHTML = lowStock
      .map(
        (product) => `
          <article class="restock-item">
            <div>
              <strong>${escapeHtml(product.name)}</strong>
              <small>${escapeHtml(product.category)} | Barcode ${escapeHtml(product.barcode)}</small>
            </div>
            <strong>${product.stock} left</strong>
          </article>
        `,
      )
      .join("");
  }
}

function renderSnapshot() {
  const todayKey = new Date().toISOString().slice(0, 10);
  const todaySales = state.sales.filter((sale) => sale.createdAt.startsWith(todayKey));
  const totalRevenue = todaySales.reduce((sum, sale) => sum + sale.totals.grandTotal, 0);
  const averageBill = todaySales.length ? totalRevenue / todaySales.length : 0;

  const productSales = new Map();
  todaySales.forEach((sale) => {
    sale.items.forEach((item) => {
      productSales.set(item.name, (productSales.get(item.name) || 0) + item.quantity);
    });
  });

  const topProduct = [...productSales.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "No sales yet";

  elements.todaySalesValue.textContent = formatCurrency(totalRevenue);
  elements.todayOrdersValue.textContent = String(todaySales.length);
  elements.inventoryCountValue.textContent = String(state.products.length);
  elements.heroRevenueValue.textContent = formatCurrency(totalRevenue);
  elements.heroAverageBillValue.textContent = formatCurrency(averageBill);
  elements.heroTopProductValue.textContent = topProduct;
}

function handleBarcodeScan(barcode) {
  if (!barcode) {
    return;
  }

  const product = state.products.find((item) => item.barcode === barcode);
  elements.barcodeInput.value = "";

  if (!product) {
    window.alert(`No product found for barcode ${barcode}. Add it in the product catalog.`);
    switchView("catalogView");
    return;
  }

  addProductToCart(product.id);
}

function addProductToCart(productId) {
  const product = state.products.find((item) => item.id === productId);
  if (!product) {
    return;
  }

  if (product.stock <= 0) {
    window.alert(`${product.name} is out of stock.`);
    return;
  }

  const existing = state.cart.find((item) => item.id === productId);
  if (existing) {
    if (existing.quantity >= product.stock) {
      window.alert(`Only ${product.stock} unit(s) of ${product.name} available.`);
      return;
    }
    existing.quantity += 1;
  } else {
    state.cart.push({
      id: product.id,
      productId: product.id,
      name: product.name,
      barcode: product.barcode,
      price: product.price,
      quantity: 1,
    });
  }

  renderCart();
}

function handleCartActions(event) {
  const qtyButton = event.target.closest("[data-qty-change]");
  const removeButton = event.target.closest("[data-remove-item]");

  if (qtyButton) {
    const item = state.cart.find((entry) => entry.id === qtyButton.dataset.qtyChange);
    if (!item) {
      return;
    }

    const delta = Number(qtyButton.dataset.delta);
    const product = state.products.find((entry) => entry.id === item.productId);
    const nextQuantity = item.quantity + delta;

    if (nextQuantity <= 0) {
      state.cart = state.cart.filter((entry) => entry.id !== item.id);
    } else if (product && nextQuantity <= product.stock) {
      item.quantity = nextQuantity;
    }

    renderCart();
  }

  if (removeButton) {
    state.cart = state.cart.filter((item) => item.id !== removeButton.dataset.removeItem);
    renderCart();
  }
}

function calculateTotals() {
  const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discountRate = clampNumber(Number(elements.discountInput.value), 0, 100);
  const discountValue = subtotal * (discountRate / 100);
  const taxableAmount = subtotal - discountValue;
  const taxRate = clampNumber(Number(elements.taxInput.value), 0, 100);
  const taxValue = taxableAmount * (taxRate / 100);
  const grandTotal = taxableAmount + taxValue;
  const totalItems = state.cart.reduce((sum, item) => sum + item.quantity, 0);
  return { subtotal, discountRate, discountValue, taxRate, taxValue, grandTotal, totalItems };
}

function clearCart() {
  state.cart = [];
  elements.customerNameInput.value = "";
  elements.customerPhoneInput.value = "";
  elements.discountInput.value = "0";
  renderCart();
}

function completeSale() {
  if (!state.cart.length) {
    window.alert("Add at least one product before completing the sale.");
    return;
  }

  const receiptData = buildReceiptData(true);

  state.products = state.products.map((product) => {
    const cartItem = state.cart.find((item) => item.productId === product.id);
    if (!cartItem) {
      return product;
    }

    return {
      ...product,
      stock: Math.max(product.stock - cartItem.quantity, 0),
    };
  });

  state.sales.push(receiptData);
  persistData(STORAGE_KEYS.products, state.products);
  persistData(STORAGE_KEYS.sales, state.sales);
  printReceipt(receiptData);
  clearCart();
  renderAll();
  switchView("historyView");
}

function buildReceiptData(finalizeSale) {
  const totals = calculateTotals();
  const now = new Date();
  const billId = `${finalizeSale ? "BILL" : "DRAFT"}-${now.getTime().toString().slice(-8)}`;

  return {
    billId,
    createdAt: now.toISOString(),
    cashier: elements.cashierNameInput.value.trim() || "Front Desk",
    customer: {
      name: elements.customerNameInput.value.trim(),
      phone: elements.customerPhoneInput.value.trim(),
    },
    paymentMethod: elements.paymentMethodInput.value,
    items: state.cart.map((item) => ({
      productId: item.productId,
      name: item.name,
      barcode: item.barcode,
      price: item.price,
      quantity: item.quantity,
    })),
    totals,
  };
}

function printReceipt(receiptData) {
  const clone = elements.receiptTemplate.content.cloneNode(true);
  const host = document.createElement("div");
  host.className = "print-host";
  host.append(clone);

  host.querySelector('[data-receipt="billId"]').textContent = receiptData.billId;
  host.querySelector('[data-receipt="date"]').textContent = formatDateTime(receiptData.createdAt);
  host.querySelector('[data-receipt="cashier"]').textContent = receiptData.cashier;
  host.querySelector('[data-receipt="customer"]').textContent = receiptData.customer.name || "Walk-in customer";
  host.querySelector('[data-receipt="phone"]').textContent = receiptData.customer.phone || "Not provided";
  host.querySelector('[data-receipt="payment"]').textContent = receiptData.paymentMethod;
  host.querySelector('[data-receipt="subtotal"]').textContent = formatCurrency(receiptData.totals.subtotal);
  host.querySelector('[data-receipt="discount"]').textContent = formatCurrency(receiptData.totals.discountValue);
  host.querySelector('[data-receipt="tax"]').textContent = formatCurrency(receiptData.totals.taxValue);
  host.querySelector('[data-receipt="grandTotal"]').textContent = formatCurrency(receiptData.totals.grandTotal);

  const itemsBody = host.querySelector('[data-receipt="items"]');
  itemsBody.innerHTML = receiptData.items
    .map(
      (item) => `
        <tr>
          <td>${escapeHtml(item.name)}</td>
          <td>${item.quantity}</td>
          <td>${formatCurrency(item.price)}</td>
          <td>${formatCurrency(item.price * item.quantity)}</td>
        </tr>
      `,
    )
    .join("");

  document.body.append(host);
  window.print();
  host.remove();
}

function saveProduct(formData) {
  const barcode = String(formData.get("barcode") || "").trim();
  const name = String(formData.get("name") || "").trim();
  const category = String(formData.get("category") || "").trim();

  if (!barcode || !name || !category) {
    window.alert("Name, barcode, and category are required.");
    return;
  }

  const incomingProduct = {
    id: crypto.randomUUID(),
    name,
    barcode,
    price: clampNumber(Number(formData.get("price")), 0),
    stock: Math.max(Number(formData.get("stock")) || 0, 0),
    category,
    description: String(formData.get("description") || "").trim(),
  };

  const existingIndex = state.products.findIndex((product) => product.barcode === barcode);
  if (existingIndex >= 0) {
    state.products[existingIndex] = { ...state.products[existingIndex], ...incomingProduct, id: state.products[existingIndex].id };
  } else {
    state.products.unshift(incomingProduct);
  }

  persistData(STORAGE_KEYS.products, state.products);
  renderAll();
  switchView("catalogView");
}

function resetDemoData() {
  const confirmed = window.confirm("Reset products and sales to the demo retail dataset?");
  if (!confirmed) {
    return;
  }

  state.products = defaultProducts();
  state.sales = [];
  persistData(STORAGE_KEYS.products, state.products);
  persistData(STORAGE_KEYS.sales, state.sales);
  clearCart();
  renderAll();
  switchView("posView");
}

function loadData(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch (error) {
    return fallback;
  }
}

function persistData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatDateTime(isoString) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(isoString));
}

function clampNumber(value, minimum = 0, maximum = Number.POSITIVE_INFINITY) {
  if (Number.isNaN(value)) {
    return minimum;
  }
  return Math.min(Math.max(value, minimum), maximum);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
