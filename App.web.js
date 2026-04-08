import { useEffect, useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BarcodeScannerSheet } from "./src/components/BarcodeScannerSheet";
import { printReceipt } from "./src/receipt/printReceipt";
import { usePosStore } from "./src/store/usePosStore";
import { formatCurrency, formatDateTime } from "./src/utils/format";
import "./src/web/styles.css";

gsap.registerPlugin(ScrollTrigger);

const WEB_TABS = [
  { key: "billing", label: "Billing Desk" },
  { key: "products", label: "Products" },
  { key: "history", label: "Sales History" },
  { key: "insights", label: "Insights" },
];

export default function App() {
  const store = usePosStore();
  const shellRef = useRef(null);
  const [barcodeValue, setBarcodeValue] = useState("");
  const [scannerVisible, setScannerVisible] = useState(false);
  const [productForm, setProductForm] = useState({
    name: "",
    barcode: "",
    price: "",
    stock: "",
    category: "",
    description: "",
  });

  useEffect(() => {
    if (!store.isHydrated || !shellRef.current) {
      return undefined;
    }

    const ctx = gsap.context(() => {
      gsap.from(".js-sidebar-item", {
        x: -22,
        opacity: 0,
        stagger: 0.08,
        duration: 0.6,
        ease: "power3.out",
      });

      gsap.from(".js-hero-card", {
        y: 26,
        opacity: 0,
        stagger: 0.12,
        duration: 0.75,
        ease: "power3.out",
      });

      gsap.utils.toArray(".js-reveal").forEach((node) => {
        gsap.from(node, {
          scrollTrigger: {
            trigger: node,
            start: "top 84%",
          },
          y: 28,
          opacity: 0,
          duration: 0.8,
          ease: "power2.out",
        });
      });
    }, shellRef);

    const parallaxNodes = Array.from(document.querySelectorAll("[data-parallax]"));

    function handleMouseMove(event) {
      const offsetX = event.clientX / window.innerWidth - 0.5;
      const offsetY = event.clientY / window.innerHeight - 0.5;

      parallaxNodes.forEach((node) => {
        const strength = Number(node.getAttribute("data-parallax")) || 20;
        gsap.to(node, {
          x: offsetX * strength,
          y: offsetY * strength,
          duration: 0.8,
          ease: "power3.out",
          overwrite: true,
        });
      });
    }

    window.addEventListener("mousemove", handleMouseMove);
    return () => {
      ctx.revert();
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, [store.isHydrated]);

  const topProductBars = useMemo(() => {
    const peak = store.dashboard.topProducts[0]?.quantity || 1;
    return store.dashboard.topProducts.map((item) => ({
      ...item,
      fill: `${(item.quantity / peak) * 100}%`,
    }));
  }, [store.dashboard.topProducts]);

  function notify(result) {
    if (!result?.ok && result?.message) {
      window.alert(result.message);
    }
  }

  function submitBarcode(event) {
    event.preventDefault();
    if (!barcodeValue.trim()) {
      return;
    }

    notify(store.handleBarcode(barcodeValue));
    setBarcodeValue("");
  }

  async function printDraft() {
    if (!store.cart.length) {
      window.alert("Add at least one product before printing a draft receipt.");
      return;
    }

    await printReceipt(store.buildReceipt());
  }

  async function checkout() {
    const result = store.completeSale();
    if (!result.ok) {
      window.alert(result.message);
      return;
    }

    await printReceipt(result.receipt);
  }

  function handleScannerDetected(value) {
    setScannerVisible(false);
    notify(store.handleBarcode(value));
  }

  function updateForm(key, value) {
    setProductForm((current) => ({ ...current, [key]: value }));
  }

  function saveProduct(event) {
    event.preventDefault();

    if (!productForm.name || !productForm.barcode || !productForm.category) {
      window.alert("Name, barcode, and category are required.");
      return;
    }

    store.saveProduct(productForm);
    setProductForm({
      name: "",
      barcode: "",
      price: "",
      stock: "",
      category: "",
      description: "",
    });
  }

  if (!store.isHydrated) {
    return (
      <div className="web-loading">
        <div className="web-loader-card">
          <p className="web-kicker">RetailFlow POS</p>
          <h1>Loading the universal billing workspace...</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="web-root" ref={shellRef}>
      <div className="web-orb orb-a" data-parallax="80" />
      <div className="web-orb orb-b" data-parallax="42" />
      <div className="web-orb orb-c" data-parallax="62" />

      <aside className="web-sidebar">
        <div className="web-brand js-sidebar-item">
          <div className="web-brand-badge">RF</div>
          <div>
            <p className="web-kicker">Premium Retail POS</p>
            <h1>RetailFlow</h1>
          </div>
        </div>

        <nav className="web-nav">
          {WEB_TABS.map((tab) => (
            <button
              key={tab.key}
              className={`web-nav-item js-sidebar-item ${store.activeView === tab.key ? "active" : ""}`}
              onClick={() => store.setActiveView(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <section className="web-side-panel js-sidebar-item">
          <p className="web-panel-title">Business Snapshot</p>
          <div className="web-metric-list">
            <article>
              <span>Today sales</span>
              <strong>{formatCurrency(store.dashboard.totalRevenue)}</strong>
            </article>
            <article>
              <span>Orders</span>
              <strong>{store.dashboard.totalOrders}</strong>
            </article>
            <article>
              <span>Inventory items</span>
              <strong>{store.products.length}</strong>
            </article>
          </div>
        </section>

        <section className="web-side-panel js-sidebar-item">
          <p className="web-panel-title">Counter Tips</p>
          <ul className="web-tip-list">
            <li>Use live camera scan or handheld keyboard scanners.</li>
            <li>Receipt printing now uses a dedicated narrow print layout.</li>
            <li>Billing logic is shared with the iPhone and Android app.</li>
          </ul>
        </section>
      </aside>

      <main className="web-main">
        <header className="web-topbar js-reveal">
          <div>
            <p className="web-kicker">Android + iPhone + Web</p>
            <h2>Real barcode scan, cleaner receipt printing, and a richer retail experience</h2>
          </div>
          <div className="web-topbar-actions">
            <input
              className="web-input"
              value={store.settings.cashierName}
              onChange={(event) => store.setSetting("cashierName", event.target.value)}
              placeholder="Cashier"
            />
            <button className="web-secondary-button" onClick={store.resetDemoData}>
              Reset demo data
            </button>
          </div>
        </header>

        <section className="web-hero-grid">
          <article className="web-hero-card accent js-hero-card">
            <p className="web-kicker light">Realtime Revenue</p>
            <h3>{formatCurrency(store.dashboard.totalRevenue)}</h3>
            <p>Track today's billing, fast-moving items, and counter throughput in one polished dashboard.</p>
          </article>
          <article className="web-hero-card js-hero-card">
            <p className="web-kicker">Average Bill</p>
            <h3>{formatCurrency(store.dashboard.averageBill)}</h3>
            <p>Built for kirana stores, mini marts, bookstores, boutiques, and mixed-format retail.</p>
          </article>
          <article className="web-hero-card js-hero-card">
            <p className="web-kicker">Top Product</p>
            <h3>{store.dashboard.topProductName}</h3>
            <p>Shared business logic means billing behavior stays aligned across web and native mobile.</p>
          </article>
        </section>

        {store.activeView === "billing" ? (
          <BillingSection
            store={store}
            barcodeValue={barcodeValue}
            onBarcodeChange={setBarcodeValue}
            onBarcodeSubmit={submitBarcode}
            onScannerOpen={() => setScannerVisible(true)}
            onPrintDraft={printDraft}
            onCheckout={checkout}
          />
        ) : null}

        {store.activeView === "products" ? (
          <ProductsSection
            store={store}
            form={productForm}
            onUpdateForm={updateForm}
            onSaveProduct={saveProduct}
          />
        ) : null}

        {store.activeView === "history" ? <HistorySection store={store} /> : null}
        {store.activeView === "insights" ? <InsightsSection store={store} topProductBars={topProductBars} /> : null}
      </main>

      <BarcodeScannerSheet
        visible={scannerVisible}
        onClose={() => setScannerVisible(false)}
        onDetected={handleScannerDetected}
      />
    </div>
  );
}

function BillingSection({
  store,
  barcodeValue,
  onBarcodeChange,
  onBarcodeSubmit,
  onScannerOpen,
  onPrintDraft,
  onCheckout,
}) {
  return (
    <section className="web-content-grid js-reveal">
      <div className="web-panel">
        <div className="web-panel-header">
          <div>
            <p className="web-kicker">Billing Desk</p>
            <h3>Live scanner and premium product catalog</h3>
          </div>
          <div className="web-inline-actions">
            <button className="web-secondary-button" onClick={onScannerOpen}>
              Open live scanner
            </button>
          </div>
        </div>

        <form className="web-scan-row" onSubmit={onBarcodeSubmit}>
          <input
            className="web-input"
            value={barcodeValue}
            onChange={(event) => onBarcodeChange(event.target.value)}
            placeholder="Scan or type barcode and press Enter"
          />
          <input
            className="web-input"
            value={store.searchQuery}
            onChange={(event) => store.setSearchQuery(event.target.value)}
            placeholder="Search products"
          />
        </form>

        <div className="web-chip-row">
          {store.categories.map((category) => (
            <button
              key={category}
              className={`web-chip ${store.activeCategory === category ? "active" : ""}`}
              onClick={() => store.setActiveCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="web-product-grid">
          {store.filteredProducts.map((product) => (
            <button key={product.id} className="web-product-card" onClick={() => store.addToCart(product.id)}>
              <p className="web-card-kicker">{product.category}</p>
              <h4>{product.name}</h4>
              <p>{product.description}</p>
              <div className="web-product-meta">
                <strong>{formatCurrency(product.price)}</strong>
                <span>{product.stock} in stock</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="web-panel sticky-panel">
        <div className="web-panel-header">
          <div>
            <p className="web-kicker">Current Receipt</p>
            <h3>{store.totals.totalItems} item(s) in cart</h3>
          </div>
        </div>

        <div className="web-form-grid">
          <input
            className="web-input"
            value={store.settings.customerName}
            onChange={(event) => store.setSetting("customerName", event.target.value)}
            placeholder="Customer name"
          />
          <input
            className="web-input"
            value={store.settings.customerPhone}
            onChange={(event) => store.setSetting("customerPhone", event.target.value)}
            placeholder="Phone number"
          />
          <input
            className="web-input"
            value={store.settings.discountRate}
            onChange={(event) => store.setSetting("discountRate", event.target.value)}
            placeholder="Discount %"
          />
          <input
            className="web-input"
            value={store.settings.taxRate}
            onChange={(event) => store.setSetting("taxRate", event.target.value)}
            placeholder="Tax %"
          />
        </div>

        <div className="web-chip-row">
          {["Cash", "UPI", "Card", "Split"].map((mode) => (
            <button
              key={mode}
              className={`web-chip ${store.settings.paymentMethod === mode ? "active warm" : ""}`}
              onClick={() => store.setSetting("paymentMethod", mode)}
            >
              {mode}
            </button>
          ))}
        </div>

        <div className="web-chip-row">
          {["A5", "A4"].map((paper) => (
            <button
              key={paper}
              className={`web-chip ${store.settings.paperSize === paper ? "active" : ""}`}
              onClick={() => store.setSetting("paperSize", paper)}
            >
              {paper} print
            </button>
          ))}
        </div>

        <div className="web-cart-list">
          {store.cart.length ? (
            store.cart.map((item) => (
              <article key={item.id} className="web-cart-card">
                <div className="web-cart-head">
                  <div>
                    <strong>{item.name}</strong>
                    <small>{item.barcode}</small>
                  </div>
                  <strong>{formatCurrency(item.price * item.quantity)}</strong>
                </div>
                <div className="web-cart-actions">
                  <div className="web-qty">
                    <button onClick={() => store.updateQuantity(item.productId, -1)}>-</button>
                    <span>{item.quantity}</span>
                    <button onClick={() => store.updateQuantity(item.productId, 1)}>+</button>
                  </div>
                  <button className="link-danger" onClick={() => store.removeFromCart(item.productId)}>
                    Remove
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className="web-empty">Scan a barcode to start the bill.</div>
          )}
        </div>

        <div className="web-summary">
          <div><span>Subtotal</span><strong>{formatCurrency(store.totals.subtotal)}</strong></div>
          <div><span>Discount</span><strong>{formatCurrency(store.totals.discountValue)}</strong></div>
          <div><span>Tax</span><strong>{formatCurrency(store.totals.taxValue)}</strong></div>
          <div className="total"><span>Grand Total</span><strong>{formatCurrency(store.totals.grandTotal)}</strong></div>
        </div>

        <div className="web-actions">
          <button className="web-secondary-button" onClick={onPrintDraft}>
            Print draft
          </button>
          <button className="web-primary-button" onClick={onCheckout}>
            Complete sale
          </button>
        </div>
      </div>
    </section>
  );
}

function ProductsSection({ store, form, onUpdateForm, onSaveProduct }) {
  return (
    <section className="web-content-grid js-reveal">
      <div className="web-panel">
        <div className="web-panel-header">
          <div>
            <p className="web-kicker">Manage Products</p>
            <h3>Add or update barcode-linked inventory</h3>
          </div>
        </div>

        <form className="web-form-stack" onSubmit={onSaveProduct}>
          <input className="web-input" value={form.name} onChange={(event) => onUpdateForm("name", event.target.value)} placeholder="Product name" />
          <input className="web-input" value={form.barcode} onChange={(event) => onUpdateForm("barcode", event.target.value)} placeholder="Barcode" />
          <div className="web-form-grid">
            <input className="web-input" value={form.price} onChange={(event) => onUpdateForm("price", event.target.value)} placeholder="Price" />
            <input className="web-input" value={form.stock} onChange={(event) => onUpdateForm("stock", event.target.value)} placeholder="Stock" />
          </div>
          <input className="web-input" value={form.category} onChange={(event) => onUpdateForm("category", event.target.value)} placeholder="Category" />
          <textarea className="web-textarea" value={form.description} onChange={(event) => onUpdateForm("description", event.target.value)} placeholder="Description" />
          <button className="web-primary-button" type="submit">
            Save product
          </button>
        </form>
      </div>

      <div className="web-panel">
        <div className="web-panel-header">
          <div>
            <p className="web-kicker">Inventory</p>
            <h3>Current catalog</h3>
          </div>
        </div>
        <div className="web-table">
          {store.products.map((product) => (
            <article className="web-row-card" key={product.id}>
              <div>
                <strong>{product.name}</strong>
                <small>{product.category} | {product.barcode}</small>
              </div>
              <div>
                <strong>{formatCurrency(product.price)}</strong>
                <small>{product.stock} in stock</small>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function HistorySection({ store }) {
  return (
    <section className="web-single-panel js-reveal">
      <div className="web-panel">
        <div className="web-panel-header">
          <div>
            <p className="web-kicker">Sales History</p>
            <h3>Recently completed receipts</h3>
          </div>
        </div>
        <div className="web-table">
          {store.sales.length ? (
            store.sales.map((sale) => (
              <article className="web-row-card" key={sale.billId}>
                <div>
                  <strong>{sale.billId}</strong>
                  <small>{formatDateTime(sale.createdAt)} | {sale.customer.name || "Walk-in customer"}</small>
                </div>
                <div>
                  <strong>{formatCurrency(sale.totals.grandTotal)}</strong>
                  <small>{sale.paymentMethod}</small>
                </div>
              </article>
            ))
          ) : (
            <div className="web-empty">Completed sales will appear here.</div>
          )}
        </div>
      </div>
    </section>
  );
}

function InsightsSection({ store, topProductBars }) {
  return (
    <section className="web-content-grid js-reveal">
      <div className="web-panel">
        <div className="web-panel-header">
          <div>
            <p className="web-kicker">Top Sellers</p>
            <h3>Most sold products</h3>
          </div>
        </div>
        <div className="web-table">
          {topProductBars.length ? (
            topProductBars.map((product) => (
              <article className="web-row-card metric" key={product.name}>
                <div className="row-grow">
                  <strong>{product.name}</strong>
                  <small>{product.quantity} units sold | {formatCurrency(product.revenue)}</small>
                </div>
                <div className="metric-bar">
                  <span style={{ width: product.fill }} />
                </div>
              </article>
            ))
          ) : (
            <div className="web-empty">Analytics will appear after the first sale.</div>
          )}
        </div>
      </div>

      <div className="web-panel">
        <div className="web-panel-header">
          <div>
            <p className="web-kicker">Restock Alerts</p>
            <h3>Low inventory products</h3>
          </div>
        </div>
        <div className="web-table">
          {store.dashboard.lowStock.length ? (
            store.dashboard.lowStock.map((product) => (
              <article className="web-row-card" key={product.id}>
                <div>
                  <strong>{product.name}</strong>
                  <small>{product.category} | {product.barcode}</small>
                </div>
                <div>
                  <strong>{product.stock} left</strong>
                  <small>{formatCurrency(product.price)}</small>
                </div>
              </article>
            ))
          ) : (
            <div className="web-empty">No low-stock items right now.</div>
          )}
        </div>
      </div>
    </section>
  );
}
