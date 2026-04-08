import { useEffect, useMemo, useState } from "react";
import { createDefaultProducts } from "../data/defaultProducts";
import { loadAppState, saveAppState } from "../storage/storage";
import { clamp, createId, normalizeBarcode } from "../utils/format";

const DEFAULT_SETTINGS = {
  cashierName: "Front Desk",
  customerName: "",
  customerPhone: "",
  discountRate: 0,
  taxRate: 5,
  paymentMethod: "Cash",
  paperSize: "A5",
};

const DEFAULT_VIEW = "billing";

export function usePosStore() {
  const [isHydrated, setIsHydrated] = useState(false);
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [cart, setCart] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [activeView, setActiveView] = useState(DEFAULT_VIEW);

  useEffect(() => {
    let mounted = true;

    async function hydrate() {
      const saved = await loadAppState();
      if (!mounted) {
        return;
      }

      if (saved) {
        setProducts(saved.products || createDefaultProducts());
        setSales(saved.sales || []);
        setSettings({ ...DEFAULT_SETTINGS, ...(saved.settings || {}) });
      } else {
        setProducts(createDefaultProducts());
      }

      setIsHydrated(true);
    }

    hydrate();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    saveAppState({ products, sales, settings });
  }, [isHydrated, products, sales, settings]);

  const categories = useMemo(() => {
    return ["All", ...new Set(products.map((product) => product.category))];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const query = searchQuery.trim().toLowerCase();
      const inCategory = activeCategory === "All" || product.category === activeCategory;
      const haystack = `${product.name} ${product.barcode} ${product.category}`.toLowerCase();
      const matchesQuery = !query || haystack.includes(query);
      return inCategory && matchesQuery;
    });
  }, [products, activeCategory, searchQuery]);

  const totals = useMemo(() => {
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const discountRate = clamp(Number(settings.discountRate), 0, 100);
    const discountValue = subtotal * (discountRate / 100);
    const taxableAmount = subtotal - discountValue;
    const taxRate = clamp(Number(settings.taxRate), 0, 100);
    const taxValue = taxableAmount * (taxRate / 100);
    const grandTotal = taxableAmount + taxValue;
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

    return {
      subtotal,
      discountRate,
      discountValue,
      taxableAmount,
      taxRate,
      taxValue,
      grandTotal,
      totalItems,
    };
  }, [cart, settings.discountRate, settings.taxRate]);

  const dashboard = useMemo(() => {
    const todayKey = new Date().toISOString().slice(0, 10);
    const todaySales = sales.filter((sale) => sale.createdAt.startsWith(todayKey));
    const totalRevenue = todaySales.reduce((sum, sale) => sum + sale.totals.grandTotal, 0);
    const averageBill = todaySales.length ? totalRevenue / todaySales.length : 0;
    const productRanking = new Map();

    sales.forEach((sale) => {
      sale.items.forEach((item) => {
        const current = productRanking.get(item.productId) || {
          name: item.name,
          quantity: 0,
          revenue: 0,
        };

        current.quantity += item.quantity;
        current.revenue += item.quantity * item.price;
        productRanking.set(item.productId, current);
      });
    });

    const topProducts = [...productRanking.values()].sort((left, right) => right.quantity - left.quantity);
    const lowStock = products.filter((product) => product.stock <= 10).sort((left, right) => left.stock - right.stock);

    return {
      todaySales,
      totalRevenue,
      averageBill,
      totalOrders: todaySales.length,
      topProductName: topProducts[0]?.name || "No sales yet",
      topProducts: topProducts.slice(0, 5),
      lowStock,
    };
  }, [sales, products]);

  function setSetting(key, value) {
    setSettings((current) => ({ ...current, [key]: value }));
  }

  function addToCart(productId) {
    const product = products.find((entry) => entry.id === productId);
    if (!product) {
      return { ok: false, message: "Product not found." };
    }

    if (product.stock <= 0) {
      return { ok: false, message: `${product.name} is out of stock.` };
    }

    const existing = cart.find((entry) => entry.productId === productId);
    if (existing) {
      if (existing.quantity >= product.stock) {
        return {
          ok: false,
          message: `Only ${product.stock} unit(s) of ${product.name} are available.`,
        };
      }

      setCart((current) =>
        current.map((entry) =>
          entry.productId === productId ? { ...entry, quantity: entry.quantity + 1 } : entry,
        ),
      );
      return { ok: true, product };
    }

    setCart((current) => [
      ...current,
      {
        id: createId("cart"),
        productId: product.id,
        name: product.name,
        barcode: normalizeBarcode(product.barcode),
        price: product.price,
        quantity: 1,
      },
    ]);

    return { ok: true, product };
  }

  function updateQuantity(productId, delta) {
    setCart((current) =>
      current
        .map((entry) => {
          if (entry.productId !== productId) {
            return entry;
          }

          const product = products.find((item) => item.id === productId);
          const nextQuantity = entry.quantity + delta;

          if (nextQuantity <= 0) {
            return null;
          }

          if (product && nextQuantity > product.stock) {
            return entry;
          }

          return { ...entry, quantity: nextQuantity };
        })
        .filter(Boolean),
    );
  }

  function removeFromCart(productId) {
    setCart((current) => current.filter((entry) => entry.productId !== productId));
  }

  function clearCart() {
    setCart([]);
    setSettings((current) => ({
      ...current,
      customerName: "",
      customerPhone: "",
      discountRate: 0,
      paymentMethod: current.paymentMethod || "Cash",
      paperSize: current.paperSize || "A5",
    }));
  }

  function findProductByBarcode(value) {
    const normalized = normalizeBarcode(value);
    if (!normalized) {
      return null;
    }

    return (
      products.find((product) => normalizeBarcode(product.barcode) === normalized) ||
      products.find((product) => normalizeBarcode(product.barcode).endsWith(normalized)) ||
      null
    );
  }

  function handleBarcode(value) {
    const product = findProductByBarcode(value);
    if (!product) {
      return { ok: false, message: `No product matched barcode ${value}.` };
    }

    setActiveView("billing");
    return addToCart(product.id);
  }

  function saveProduct(payload) {
    const normalizedBarcode = normalizeBarcode(payload.barcode);
    const product = {
      id: payload.id || createId("product"),
      name: payload.name.trim(),
      barcode: normalizedBarcode,
      price: clamp(Number(payload.price), 0),
      stock: clamp(Number(payload.stock), 0),
      category: payload.category.trim(),
      description: (payload.description || "").trim(),
    };

    setProducts((current) => {
      const existingIndex = current.findIndex((entry) => normalizeBarcode(entry.barcode) === normalizedBarcode);
      if (existingIndex >= 0) {
        return current.map((entry, index) => (index === existingIndex ? { ...entry, ...product, id: entry.id } : entry));
      }

      return [product, ...current];
    });
  }

  function buildReceipt() {
    const timestamp = new Date().toISOString();
    return {
      billId: `BILL-${Date.now().toString().slice(-8)}`,
      createdAt: timestamp,
      cashier: settings.cashierName.trim() || "Front Desk",
      customer: {
        name: settings.customerName.trim(),
        phone: settings.customerPhone.trim(),
      },
      paymentMethod: settings.paymentMethod,
      paperSize: settings.paperSize || "A5",
      items: cart.map((item) => ({
        productId: item.productId,
        name: item.name,
        barcode: item.barcode,
        price: item.price,
        quantity: item.quantity,
      })),
      totals,
    };
  }

  function completeSale() {
    if (!cart.length) {
      return { ok: false, message: "Add at least one product to complete a sale." };
    }

    const receipt = buildReceipt();

    setProducts((current) =>
      current.map((product) => {
        const line = cart.find((item) => item.productId === product.id);
        if (!line) {
          return product;
        }

        return {
          ...product,
          stock: Math.max(product.stock - line.quantity, 0),
        };
      }),
    );

    setSales((current) => [receipt, ...current]);
    clearCart();
    setActiveView("history");

    return {
      ok: true,
      receipt,
    };
  }

  function resetDemoData() {
    setProducts(createDefaultProducts());
    setSales([]);
    clearCart();
    setSettings({ ...DEFAULT_SETTINGS });
    setActiveView(DEFAULT_VIEW);
  }

  return {
    isHydrated,
    products,
    sales,
    cart,
    categories,
    filteredProducts,
    totals,
    settings,
    dashboard,
    searchQuery,
    activeCategory,
    activeView,
    setActiveView,
    setSearchQuery,
    setActiveCategory,
    setSetting,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    handleBarcode,
    findProductByBarcode,
    saveProduct,
    buildReceipt,
    completeSale,
    resetDemoData,
  };
}
