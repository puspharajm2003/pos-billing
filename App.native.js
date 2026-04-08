import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Dimensions,
  FlatList,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { BarcodeScannerSheet } from "./src/components/BarcodeScannerSheet";
import { printReceipt } from "./src/receipt/printReceipt";
import { usePosStore } from "./src/store/usePosStore";
import { formatCurrency, formatDateTime } from "./src/utils/format";

const TABS = [
  { key: "home", label: "Home", icon: "home-outline", activeIcon: "home" },
  { key: "billing", label: "Bill", icon: "document-text-outline", activeIcon: "document-text" },
  { key: "scan", label: "Scan", icon: "scan-circle-outline", activeIcon: "scan-circle" },
  { key: "history", label: "Receipt", icon: "receipt-outline", activeIcon: "receipt" },
  { key: "profile", label: "Profile", icon: "person-outline", activeIcon: "person" },
];

export default function App() {
  const store = usePosStore();
  const [barcodeValue, setBarcodeValue] = useState("");
  const [scannerVisible, setScannerVisible] = useState(false);

  function notify(result) {
    if (!result?.ok && result?.message) {
      Alert.alert("RetailFlow", result.message);
    }
  }

  function onManualBarcodeSubmit() {
    if (!barcodeValue.trim()) {
      return;
    }

    const result = store.handleBarcode(barcodeValue);
    setBarcodeValue("");
    notify(result);
  }

  async function onPrintDraft() {
    if (!store.cart.length) {
      Alert.alert("RetailFlow", "Add at least one product before printing a draft receipt.");
      return;
    }

    await printReceipt(store.buildReceipt());
  }

  async function onCompleteSale() {
    const result = store.completeSale();
    if (!result.ok) {
      Alert.alert("RetailFlow", result.message);
      return;
    }

    await printReceipt(result.receipt);
  }

  function onDetectedBarcode(value) {
    setScannerVisible(false);
    notify(store.handleBarcode(value));
  }

  if (!store.isHydrated) {
    return (
      <SafeAreaView style={styles.loadingRoot}>
        <StatusBar style="dark" />
        <Text style={styles.loadingTitle}>Loading RetailFlow POS...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="dark" />
      <View style={styles.shell}>
        <ScrollView contentContainerStyle={styles.content}>
          <Header store={store} />
          {store.activeView === "home" || store.activeView === "billing" ? <HeroCards store={store} /> : null}
          {store.activeView === "home" ? <HomeScreen store={store} onOpenBilling={() => store.setActiveView("billing")} onOpenScanner={() => setScannerVisible(true)} /> : null}
          {store.activeView === "billing" ? (
            <BillingScreen
              barcodeValue={barcodeValue}
              onBarcodeChange={setBarcodeValue}
              onBarcodeSubmit={onManualBarcodeSubmit}
              onScannerOpen={() => setScannerVisible(true)}
              onDraftPrint={onPrintDraft}
              onCheckout={onCompleteSale}
              store={store}
            />
          ) : null}
          {store.activeView === "history" ? <HistoryScreen store={store} /> : null}
          {store.activeView === "profile" ? <ProfileScreen store={store} /> : null}
        </ScrollView>

        <AnimatedBottomNav
          activeKey={store.activeView}
          onChange={(key) => {
            if (key === "scan") {
              setScannerVisible(true);
              return;
            }

            store.setActiveView(key);
          }}
        />
      </View>

      <BarcodeScannerSheet
        visible={scannerVisible}
        onClose={() => setScannerVisible(false)}
        onDetected={onDetectedBarcode}
      />
    </SafeAreaView>
  );
}

function Header({ store }) {
  return (
    <View style={styles.header}>
      <View>
        <Text style={styles.kicker}>Universal Retail POS</Text>
        <Text style={styles.headerTitle}>Barcode billing for store counters and mobile teams</Text>
      </View>
      <View style={styles.headerActions}>
        <TextInput
          style={styles.headerInput}
          value={store.settings.cashierName}
          onChangeText={(value) => store.setSetting("cashierName", value)}
          placeholder="Cashier"
          placeholderTextColor="#8a93a4"
        />
        <Pressable style={styles.ghostPill} onPress={store.resetDemoData}>
          <Text style={styles.ghostPillText}>Reset demo</Text>
        </Pressable>
      </View>
    </View>
  );
}

function HeroCards({ store }) {
  return (
    <View style={styles.heroGrid}>
      <View style={[styles.heroCard, styles.heroAccent]}>
        <Text style={styles.heroKickerLight}>Today revenue</Text>
        <Text style={styles.heroValueLight}>{formatCurrency(store.dashboard.totalRevenue)}</Text>
        <Text style={styles.heroBodyLight}>Counter-ready metrics with live barcode billing.</Text>
      </View>
      <View style={styles.heroCard}>
        <Text style={styles.heroKicker}>Average bill</Text>
        <Text style={styles.heroValue}>{formatCurrency(store.dashboard.averageBill)}</Text>
        <Text style={styles.heroBody}>Designed for kirana stores, marts, boutiques, and mixed retail.</Text>
      </View>
      <View style={styles.heroCard}>
        <Text style={styles.heroKicker}>Top product</Text>
        <Text style={styles.heroValue}>{store.dashboard.topProductName}</Text>
        <Text style={styles.heroBody}>Low stock alerts and sales insights stay in sync.</Text>
      </View>
    </View>
  );
}

function HomeScreen({ store, onOpenBilling, onOpenScanner }) {
  return (
    <View style={styles.screenBlock}>
      <View style={styles.panel}>
        <Text style={styles.kicker}>Quick actions</Text>
        <Text style={styles.panelTitle}>Fast counter actions for staff</Text>
        <View style={styles.actionRow}>
          <Pressable style={styles.primaryWideButton} onPress={onOpenBilling}>
            <Text style={styles.primaryWideButtonText}>Open bill</Text>
          </Pressable>
          <Pressable style={styles.ghostWideButton} onPress={onOpenScanner}>
            <Text style={styles.ghostWideButtonText}>Scan now</Text>
          </Pressable>
        </View>
      </View>

      <InsightsScreen store={store} compact />
    </View>
  );
}

function BillingScreen({
  barcodeValue,
  onBarcodeChange,
  onBarcodeSubmit,
  onScannerOpen,
  onDraftPrint,
  onCheckout,
  store,
}) {
  const categories = store.categories;

  return (
    <View style={styles.screenBlock}>
      <View style={styles.panel}>
        <View style={styles.panelHeader}>
          <View>
            <Text style={styles.kicker}>Billing desk</Text>
            <Text style={styles.panelTitle}>Scan barcode or add products to the bill</Text>
          </View>
          <Pressable style={styles.primaryPill} onPress={onScannerOpen}>
            <Text style={styles.primaryPillText}>Open scanner</Text>
          </Pressable>
        </View>

        <View style={styles.formGap}>
          <TextInput
            style={styles.input}
            value={barcodeValue}
            onChangeText={onBarcodeChange}
            onSubmitEditing={onBarcodeSubmit}
            placeholder="Scan or type barcode and press enter"
            placeholderTextColor="#8a93a4"
          />
          <TextInput
            style={styles.input}
            value={store.searchQuery}
            onChangeText={store.setSearchQuery}
            placeholder="Search products"
            placeholderTextColor="#8a93a4"
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
          {categories.map((category) => {
            const active = category === store.activeCategory;
            return (
              <Pressable
                key={category}
                style={[styles.categoryChip, active && styles.categoryChipActive]}
                onPress={() => store.setActiveCategory(category)}
              >
                <Text style={[styles.categoryChipText, active && styles.categoryChipTextActive]}>{category}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.productGrid}>
          {store.filteredProducts.map((product) => (
            <Pressable key={product.id} style={styles.productCard} onPress={() => store.addToCart(product.id)}>
              <Text style={styles.productCategory}>{product.category}</Text>
              <Text style={styles.productName}>{product.name}</Text>
              <Text style={styles.productDescription}>{product.description}</Text>
              <View style={styles.productMeta}>
                <Text style={styles.productPrice}>{formatCurrency(product.price)}</Text>
                <Text style={styles.productStock}>{product.stock} in stock</Text>
              </View>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.panel}>
        <Text style={styles.kicker}>Current receipt</Text>
        <Text style={styles.panelTitle}>Cart and customer details</Text>

        <View style={styles.formGap}>
          <TextInput
            style={styles.input}
            value={store.settings.customerName}
            onChangeText={(value) => store.setSetting("customerName", value)}
            placeholder="Customer name"
            placeholderTextColor="#8a93a4"
          />
          <TextInput
            style={styles.input}
            value={store.settings.customerPhone}
            onChangeText={(value) => store.setSetting("customerPhone", value)}
            placeholder="Phone number"
            placeholderTextColor="#8a93a4"
          />
        </View>

        <View style={styles.formGap}>
          <TextInput
            style={styles.input}
            value={String(store.settings.discountRate)}
            onChangeText={(value) => store.setSetting("discountRate", value)}
            placeholder="Discount %"
            placeholderTextColor="#8a93a4"
            keyboardType="numeric"
          />
          <TextInput
            style={styles.input}
            value={String(store.settings.taxRate)}
            onChangeText={(value) => store.setSetting("taxRate", value)}
            placeholder="Tax %"
            placeholderTextColor="#8a93a4"
            keyboardType="numeric"
          />
        </View>

        <View style={styles.paymentRow}>
          {["Cash", "UPI", "Card", "Split"].map((mode) => {
            const active = store.settings.paymentMethod === mode;
            return (
              <Pressable
                key={mode}
                style={[styles.paymentChip, active && styles.paymentChipActive]}
                onPress={() => store.setSetting("paymentMethod", mode)}
              >
                <Text style={[styles.paymentChipText, active && styles.paymentChipTextActive]}>{mode}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.cartList}>
          {store.cart.length ? (
            store.cart.map((item) => (
              <View key={item.id} style={styles.cartCard}>
                <View style={styles.cartHead}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cartName}>{item.name}</Text>
                    <Text style={styles.cartCode}>{item.barcode}</Text>
                  </View>
                  <Text style={styles.cartAmount}>{formatCurrency(item.price * item.quantity)}</Text>
                </View>
                <View style={styles.cartControls}>
                  <View style={styles.qtyWrap}>
                    <Pressable style={styles.qtyButton} onPress={() => store.updateQuantity(item.productId, -1)}>
                      <Text style={styles.qtyButtonText}>-</Text>
                    </Pressable>
                    <Text style={styles.qtyValue}>{item.quantity}</Text>
                    <Pressable style={styles.qtyButton} onPress={() => store.updateQuantity(item.productId, 1)}>
                      <Text style={styles.qtyButtonText}>+</Text>
                    </Pressable>
                  </View>
                  <Pressable onPress={() => store.removeFromCart(item.productId)}>
                    <Text style={styles.removeText}>Remove</Text>
                  </Pressable>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>Your cart is empty. Scan a barcode to start billing.</Text>
            </View>
          )}
        </View>

        <View style={styles.summaryBox}>
          <SummaryLine label="Subtotal" value={formatCurrency(store.totals.subtotal)} />
          <SummaryLine label="Discount" value={formatCurrency(store.totals.discountValue)} />
          <SummaryLine label="Tax" value={formatCurrency(store.totals.taxValue)} />
          <SummaryLine label="Grand Total" value={formatCurrency(store.totals.grandTotal)} total />
        </View>

        <View style={styles.actionRow}>
          <Pressable style={styles.ghostWideButton} onPress={onDraftPrint}>
            <Text style={styles.ghostWideButtonText}>Print draft</Text>
          </Pressable>
          <Pressable style={styles.primaryWideButton} onPress={onCheckout}>
            <Text style={styles.primaryWideButtonText}>Complete sale</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function ProfileScreen({ store }) {
  const [form, setForm] = useState({
    name: "",
    barcode: "",
    price: "",
    stock: "",
    category: "",
    description: "",
  });

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function submit() {
    if (!form.name || !form.barcode || !form.category) {
      Alert.alert("RetailFlow", "Name, barcode, and category are required.");
      return;
    }

    store.saveProduct(form);
    setForm({
      name: "",
      barcode: "",
      price: "",
      stock: "",
      category: "",
      description: "",
    });
    Alert.alert("RetailFlow", "Product saved successfully.");
  }

  return (
    <View style={styles.screenBlock}>
      <View style={styles.panel}>
        <Text style={styles.kicker}>Profile and print</Text>
        <Text style={styles.panelTitle}>Cashier settings, bill layout, and product manager</Text>
        <View style={styles.formGap}>
          <TextInput
            style={styles.input}
            value={store.settings.cashierName}
            onChangeText={(value) => store.setSetting("cashierName", value)}
            placeholder="Cashier name"
            placeholderTextColor="#8a93a4"
          />
        </View>
        <View style={styles.paperSizeRow}>
          {["A5", "A4"].map((paper) => {
            const active = store.settings.paperSize === paper;
            return (
              <Pressable
                key={paper}
                style={[styles.paperSizeChip, active && styles.paperSizeChipActive]}
                onPress={() => store.setSetting("paperSize", paper)}
              >
                <Text style={[styles.paperSizeText, active && styles.paperSizeTextActive]}>{paper} print</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.panel}>
        <Text style={styles.kicker}>Manage products</Text>
        <Text style={styles.panelTitle}>Add or update barcode-linked inventory</Text>
        <View style={styles.formGap}>
          <TextInput style={styles.input} value={form.name} onChangeText={(value) => updateField("name", value)} placeholder="Product name" placeholderTextColor="#8a93a4" />
          <TextInput style={styles.input} value={form.barcode} onChangeText={(value) => updateField("barcode", value)} placeholder="Barcode" placeholderTextColor="#8a93a4" />
          <TextInput style={styles.input} value={form.price} onChangeText={(value) => updateField("price", value)} placeholder="Price" placeholderTextColor="#8a93a4" keyboardType="numeric" />
          <TextInput style={styles.input} value={form.stock} onChangeText={(value) => updateField("stock", value)} placeholder="Stock" placeholderTextColor="#8a93a4" keyboardType="numeric" />
          <TextInput style={styles.input} value={form.category} onChangeText={(value) => updateField("category", value)} placeholder="Category" placeholderTextColor="#8a93a4" />
          <TextInput style={[styles.input, styles.textarea]} value={form.description} onChangeText={(value) => updateField("description", value)} placeholder="Description" placeholderTextColor="#8a93a4" multiline />
        </View>
        <Pressable style={styles.primaryWideButton} onPress={submit}>
          <Text style={styles.primaryWideButtonText}>Save product</Text>
        </Pressable>
      </View>

      <View style={styles.panel}>
        <Text style={styles.kicker}>Inventory list</Text>
        <Text style={styles.panelTitle}>Current product catalog</Text>
        <FlatList
          data={store.products}
          keyExtractor={(item) => item.id}
          scrollEnabled={false}
          contentContainerStyle={styles.inventoryList}
          renderItem={({ item: product }) => (
            <View style={styles.inventoryItem}>
              <View style={{ flex: 1 }}>
                <Text style={styles.inventoryName}>{product.name}</Text>
                <Text style={styles.inventoryMeta}>{product.category} | {product.barcode}</Text>
              </View>
              <View>
                <Text style={styles.inventoryPrice}>{formatCurrency(product.price)}</Text>
                <Text style={styles.inventoryMeta}>{product.stock} in stock</Text>
              </View>
            </View>
          )}
        />
      </View>
    </View>
  );
}

function HistoryScreen({ store }) {
  return (
    <View style={styles.panel}>
      <Text style={styles.kicker}>Sales history</Text>
      <Text style={styles.panelTitle}>Recent receipts</Text>
      <View style={styles.inventoryList}>
        {store.sales.length ? (
          store.sales.map((sale) => (
            <View key={sale.billId} style={styles.inventoryItem}>
              <View style={{ flex: 1 }}>
                <Text style={styles.inventoryName}>{sale.billId}</Text>
                <Text style={styles.inventoryMeta}>
                  {formatDateTime(sale.createdAt)} | {sale.customer.name || "Walk-in customer"}
                </Text>
              </View>
              <View>
                <Text style={styles.inventoryPrice}>{formatCurrency(sale.totals.grandTotal)}</Text>
                <Text style={styles.inventoryMeta}>{sale.paymentMethod}</Text>
              </View>
            </View>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>Completed sales will appear here.</Text>
          </View>
        )}
      </View>
    </View>
  );
}

function InsightsScreen({ store, compact = false }) {
  return (
    <View style={styles.screenBlock}>
      <View style={styles.panel}>
        <Text style={styles.kicker}>Top sellers</Text>
        <Text style={styles.panelTitle}>Most sold products</Text>
        <View style={styles.inventoryList}>
          {store.dashboard.topProducts.length ? (
            store.dashboard.topProducts.map((product) => (
              <View key={product.name} style={styles.inventoryItem}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inventoryName}>{product.name}</Text>
                  <Text style={styles.inventoryMeta}>{product.quantity} units sold</Text>
                </View>
                <Text style={styles.inventoryPrice}>{formatCurrency(product.revenue)}</Text>
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>Analytics will appear after the first sale.</Text>
            </View>
          )}
        </View>
      </View>

      {!compact ? (
        <View style={styles.panel}>
          <Text style={styles.kicker}>Restock alerts</Text>
          <Text style={styles.panelTitle}>Low inventory products</Text>
          <View style={styles.inventoryList}>
            {store.dashboard.lowStock.length ? (
              store.dashboard.lowStock.map((product) => (
                <View key={product.id} style={styles.inventoryItem}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inventoryName}>{product.name}</Text>
                    <Text style={styles.inventoryMeta}>{product.category} | {product.barcode}</Text>
                  </View>
                  <Text style={styles.inventoryPrice}>{product.stock} left</Text>
                </View>
              ))
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>No low-stock items right now.</Text>
              </View>
            )}
          </View>
        </View>
      ) : null}
    </View>
  );
}

function SummaryLine({ label, value, total }) {
  return (
    <View style={[styles.summaryLine, total && styles.summaryLineTotal]}>
      <Text style={[styles.summaryLabel, total && styles.summaryLabelTotal]}>{label}</Text>
      <Text style={[styles.summaryValue, total && styles.summaryValueTotal]}>{value}</Text>
    </View>
  );
}

function AnimatedBottomNav({ activeKey, onChange }) {
  const animated = useRef(new Animated.Value(TABS.findIndex((tab) => tab.key === activeKey))).current;
  const screenWidth = Dimensions.get("window").width;
  const railWidth = Math.max(screenWidth - 24, 280);
  const indicatorWidth = Math.max((railWidth - 16) / TABS.length, 64);

  useEffect(() => {
    Animated.spring(animated, {
      toValue: TABS.findIndex((tab) => tab.key === activeKey),
      useNativeDriver: true,
      speed: 16,
      bounciness: 8,
    }).start();
  }, [activeKey, animated]);

  const indicatorTranslate = animated.interpolate({
    inputRange: TABS.map((_, index) => index),
    outputRange: TABS.map((_, index) => index * indicatorWidth),
  });

  return (
    <View style={styles.navOuter}>
      <View style={styles.navWrap}>
      <Animated.View
        style={[
          styles.navIndicator,
          {
            width: indicatorWidth,
            transform: [{ translateX: indicatorTranslate }],
          },
        ]}
      />
      {TABS.map((tab) => {
        const active = tab.key === activeKey;
        return (
          <Pressable key={tab.key} style={styles.navItem} onPress={() => onChange(tab.key)}>
            <Ionicons
              name={active ? tab.activeIcon : tab.icon}
              size={20}
              color={active ? "#fff" : "#b3c0cf"}
            />
            <Text style={[styles.navLabel, active && styles.navLabelActive]}>{tab.label}</Text>
          </Pressable>
        );
      })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#f6efe5",
  },
  loadingRoot: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f6efe5",
  },
  loadingTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1c2230",
  },
  shell: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 188,
    gap: 16,
  },
  header: {
    gap: 14,
  },
  kicker: {
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 1.6,
    color: "#7b8598",
  },
  headerTitle: {
    marginTop: 6,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "800",
    color: "#1c2230",
  },
  headerActions: {
    flexDirection: "row",
    gap: 10,
  },
  headerInput: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.8)",
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: "#1c2230",
  },
  ghostPill: {
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.82)",
    paddingHorizontal: 16,
    justifyContent: "center",
  },
  ghostPillText: {
    color: "#1c2230",
    fontWeight: "700",
  },
  heroGrid: {
    gap: 12,
  },
  heroCard: {
    padding: 18,
    borderRadius: 28,
    backgroundColor: "rgba(255,255,255,0.72)",
  },
  heroAccent: {
    backgroundColor: "#a95022",
  },
  heroKicker: {
    fontSize: 12,
    fontWeight: "800",
    color: "#7b8598",
    textTransform: "uppercase",
  },
  heroKickerLight: {
    fontSize: 12,
    fontWeight: "800",
    color: "rgba(255,255,255,0.7)",
    textTransform: "uppercase",
  },
  heroValue: {
    marginTop: 8,
    fontSize: 26,
    fontWeight: "800",
    color: "#1c2230",
  },
  heroValueLight: {
    marginTop: 8,
    fontSize: 26,
    fontWeight: "800",
    color: "#fff",
  },
  heroBody: {
    marginTop: 6,
    color: "#667085",
  },
  heroBodyLight: {
    marginTop: 6,
    color: "rgba(255,255,255,0.82)",
  },
  screenBlock: {
    gap: 16,
  },
  panel: {
    gap: 14,
    padding: 18,
    borderRadius: 28,
    backgroundColor: "rgba(255,255,255,0.75)",
  },
  panelHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  panelTitle: {
    marginTop: 6,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "800",
    color: "#1c2230",
  },
  primaryPill: {
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#d76f30",
  },
  primaryPillText: {
    color: "#fff",
    fontWeight: "800",
  },
  input: {
    backgroundColor: "#fffdf8",
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: "#1c2230",
  },
  textarea: {
    minHeight: 96,
    textAlignVertical: "top",
  },
  formGap: {
    gap: 10,
  },
  categoryRow: {
    gap: 10,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: "#fff",
  },
  categoryChipActive: {
    backgroundColor: "#1c2230",
  },
  categoryChipText: {
    color: "#5f6b7b",
    fontWeight: "700",
  },
  categoryChipTextActive: {
    color: "#fff",
  },
  productGrid: {
    gap: 12,
  },
  productCard: {
    padding: 16,
    borderRadius: 24,
    backgroundColor: "#fffdf8",
    gap: 8,
  },
  productCategory: {
    fontSize: 12,
    color: "#7b8598",
    fontWeight: "800",
    textTransform: "uppercase",
  },
  productName: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1c2230",
  },
  productDescription: {
    color: "#667085",
    lineHeight: 20,
  },
  productMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  productPrice: {
    fontWeight: "800",
    color: "#a95022",
  },
  productStock: {
    color: "#0f8b6d",
    fontWeight: "700",
  },
  paymentRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  paperSizeRow: {
    flexDirection: "row",
    gap: 10,
  },
  paperSizeChip: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: "#fff",
    alignItems: "center",
  },
  paperSizeChipActive: {
    backgroundColor: "#1c2230",
  },
  paperSizeText: {
    fontWeight: "700",
    color: "#5f6b7b",
  },
  paperSizeTextActive: {
    color: "#fff",
  },
  paymentChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: "#fff",
  },
  paymentChipActive: {
    backgroundColor: "#d76f30",
  },
  paymentChipText: {
    fontWeight: "700",
    color: "#5f6b7b",
  },
  paymentChipTextActive: {
    color: "#fff",
  },
  cartList: {
    gap: 10,
  },
  cartCard: {
    padding: 14,
    borderRadius: 20,
    backgroundColor: "#fffdf8",
    gap: 10,
  },
  cartHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  cartName: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1c2230",
  },
  cartCode: {
    marginTop: 2,
    color: "#7b8598",
  },
  cartAmount: {
    fontWeight: "800",
    color: "#1c2230",
  },
  cartControls: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  qtyWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  qtyButton: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "#f5d4c0",
    alignItems: "center",
    justifyContent: "center",
  },
  qtyButtonText: {
    fontWeight: "800",
    color: "#9d3f1f",
  },
  qtyValue: {
    fontWeight: "800",
    color: "#1c2230",
  },
  removeText: {
    color: "#b42318",
    fontWeight: "700",
  },
  emptyState: {
    padding: 18,
    borderRadius: 20,
    backgroundColor: "#fffdf8",
  },
  emptyStateText: {
    color: "#667085",
    textAlign: "center",
  },
  summaryBox: {
    gap: 8,
    padding: 16,
    borderRadius: 22,
    backgroundColor: "#fef4ea",
  },
  summaryLine: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  summaryLineTotal: {
    paddingTop: 8,
    marginTop: 6,
    borderTopWidth: 1,
    borderTopColor: "#ecd1ba",
  },
  summaryLabel: {
    color: "#667085",
  },
  summaryLabelTotal: {
    color: "#1c2230",
    fontWeight: "800",
  },
  summaryValue: {
    color: "#1c2230",
    fontWeight: "700",
  },
  summaryValueTotal: {
    fontSize: 18,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
  },
  ghostWideButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 18,
    backgroundColor: "#fff",
    alignItems: "center",
  },
  ghostWideButtonText: {
    color: "#1c2230",
    fontWeight: "800",
  },
  primaryWideButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 18,
    backgroundColor: "#d76f30",
    alignItems: "center",
  },
  primaryWideButtonText: {
    color: "#fff",
    fontWeight: "800",
  },
  inventoryList: {
    gap: 10,
  },
  inventoryItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 14,
    padding: 14,
    borderRadius: 20,
    backgroundColor: "#fffdf8",
  },
  inventoryName: {
    fontSize: 15,
    fontWeight: "800",
    color: "#1c2230",
  },
  inventoryMeta: {
    marginTop: 4,
    color: "#667085",
  },
  inventoryPrice: {
    fontWeight: "800",
    color: "#1c2230",
    textAlign: "right",
  },
  navOuter: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 4,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 18,
    backgroundColor: "transparent",
    zIndex: 40,
    elevation: 20,
  },
  navWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#13202b",
    borderRadius: 28,
    padding: 8,
    shadowColor: "#091018",
    shadowOpacity: 0.2,
    shadowRadius: 18,
    shadowOffset: {
      width: 0,
      height: 10,
    },
    elevation: 12,
    minHeight: 74,
  },
  navIndicator: {
    position: "absolute",
    left: 8,
    top: 8,
    bottom: 8,
    borderRadius: 22,
    backgroundColor: "#d76f30",
  },
  navItem: {
    flex: 1,
    minHeight: 60,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    zIndex: 1,
  },
  navLabel: {
    color: "#b3c0cf",
    fontWeight: "700",
    fontSize: 11,
  },
  navLabelActive: {
    color: "#fff",
  },
});
