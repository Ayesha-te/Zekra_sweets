import { useEffect, useSyncExternalStore } from "react";
import type { Product } from "@/lib/api";

export type CartProduct = Pick<
  Product,
  | "id"
  | "name"
  | "imageUrl"
  | "imageAlt"
  | "price"
  | "originalPrice"
  | "tag"
  | "category"
  | "urlSlug"
> & {
  sizeId?: string;
  sizeLabel?: string;
  isFreeGift?: boolean;
  comboSelections?: string[];
  comboSelectionItems?: Array<{
    productId: string;
    name: string;
    sizeId?: string;
    sizeLabel?: string;
    unitPrice: number;
  }>;
};

export type CartItem = {
  product: CartProduct;
  quantity: number;
};

export type CartSnapshot = {
  items: CartItem[];
};

export type CartTotals = {
  count: number;
  subtotal: number;
  deliveryEstimate: number;
  total: number;
};

const STORAGE_KEY = "zekra-sweets-cart-v1";
// Orders at or above this subtotal (AED) get free delivery.
// Keep in sync with FREE_DELIVERY_MINIMUM in the backend (sweets-backend/server.js or its env).
export const FREE_DELIVERY_MINIMUM = 45;
export const VAT_RATE = 0.05;


// Free delivery only applies in these areas; every other location always pays its charge.
// Keep in sync with freeDeliveryAreaPattern in the backend (sweets-backend/server.js).
const FREE_DELIVERY_AREA_PATTERN = /\b(dubai|sharjah|ajman)\b/i;

// Delivery is not offered in these areas. Keep in sync with unavailableDeliveryAreaPattern in the backend.
const UNAVAILABLE_DELIVERY_AREA_PATTERN = /abu[\s-]*dhabi/i;
export const DELIVERY_UNAVAILABLE_MESSAGE =
  "We are currently unavailable in this area for delivery. Please select another location.";

export function isDeliveryUnavailableLocation(location?: { id?: string; name?: string } | null) {
  return Boolean(location) && UNAVAILABLE_DELIVERY_AREA_PATTERN.test(`${location?.id || ""} ${location?.name || ""}`);
}

// Extra charge added to the bill for cash on delivery. Keep in sync with codCharge in the backend.
export const COD_CHARGE = 10;

export function isFreeDeliveryLocation(location?: { id?: string; name?: string } | null) {
  return Boolean(location) && FREE_DELIVERY_AREA_PATTERN.test(`${location?.id || ""} ${location?.name || ""}`);
}
const serverSnapshot: CartSnapshot = { items: [] };

let cartState: CartSnapshot = { items: [] };
let loadedFromStorage = false;
let storageListenerAttached = false;

const listeners = new Set<() => void>();

function isBrowser() {
  return typeof window !== "undefined";
}

function normalizeQuantity(quantity: number) {
  if (!Number.isFinite(quantity)) return 1;
  return Math.max(1, Math.floor(quantity));
}

function normalizeProduct(product: Product): CartProduct {
  const cartProduct = product as Product & { sizeId?: string; sizeLabel?: string };
  const customProduct = product as Product & { isFreeGift?: boolean; comboSelections?: string[] };
  return {
    id: product.id,
    name: product.name,
    imageUrl: product.imageUrl,
    imageAlt: product.imageAlt,
    urlSlug: product.urlSlug,
    price: Number(product.price) || 0,
    originalPrice: product.originalPrice,
    tag: product.tag,
    category: product.category,
    sizeId: cartProduct.sizeId,
    sizeLabel: cartProduct.sizeLabel,
    isFreeGift: customProduct.isFreeGift === true,
    comboSelections: Array.isArray(customProduct.comboSelections)
      ? customProduct.comboSelections.map((selection) => String(selection).trim()).filter(Boolean).slice(0, 3)
      : undefined,
    comboSelectionItems: Array.isArray(customProduct.comboSelectionItems)
      ? customProduct.comboSelectionItems
          .map((selection) => ({
            productId: String(selection.productId || "").trim(),
            name: String(selection.name || "").trim(),
            sizeId: typeof selection.sizeId === "string" ? selection.sizeId : undefined,
            sizeLabel: typeof selection.sizeLabel === "string" ? selection.sizeLabel : undefined,
            unitPrice: Number(selection.unitPrice) || 0,
          }))
          .filter((selection) => selection.productId && selection.name)
          .slice(0, 3)
      : undefined,
  };
}

function normalizeItems(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item): CartItem | null => {
      if (!item || typeof item !== "object") return null;
      const candidate = item as Partial<CartItem>;
      const product = candidate.product;

      if (!product || typeof product !== "object" || !product.id || !product.name) return null;

      return {
        product: {
          id: String(product.id),
          name: String(product.name),
          imageUrl: String(product.imageUrl || ""),
          imageAlt: typeof product.imageAlt === "string" ? product.imageAlt : undefined,
          urlSlug: typeof product.urlSlug === "string" ? product.urlSlug : undefined,
          price: Number(product.price) || 0,
          originalPrice:
            product.originalPrice === null || product.originalPrice === undefined
              ? product.originalPrice
              : Number(product.originalPrice),
          tag: product.tag,
          category: String(product.category || "Sweets"),
          sizeId: typeof product.sizeId === "string" ? product.sizeId : undefined,
          sizeLabel: typeof product.sizeLabel === "string" ? product.sizeLabel : undefined,
          isFreeGift: product.isFreeGift === true,
          comboSelections: Array.isArray(product.comboSelections)
            ? product.comboSelections.map((selection) => String(selection).trim()).filter(Boolean).slice(0, 3)
            : undefined,
          comboSelectionItems: Array.isArray(product.comboSelectionItems)
            ? product.comboSelectionItems
                .map((selection) => ({
                  productId: String(selection.productId || "").trim(),
                  name: String(selection.name || "").trim(),
                  sizeId: typeof selection.sizeId === "string" ? selection.sizeId : undefined,
                  sizeLabel: typeof selection.sizeLabel === "string" ? selection.sizeLabel : undefined,
                  unitPrice: Number(selection.unitPrice) || 0,
                }))
                .filter((selection) => selection.productId && selection.name)
                .slice(0, 3)
            : undefined,
        },
        quantity: normalizeQuantity(Number(candidate.quantity)),
      };
    })
    .filter((item): item is CartItem => Boolean(item));
}

function readCookie(name: string): string | null {
  if (!isBrowser()) return null;
  try {
    const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

function writeCookie(name: string, value: string, days = 30) {
  if (!isBrowser()) return;
  try {
    const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toUTCString();
    document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
  } catch {
    // Cookies unavailable too - nothing more we can do.
  }
}

function clearCookie(name: string) {
  if (!isBrowser()) return;
  try {
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  } catch {
    // ignore
  }
}

// Some in-app browsers (Instagram/WhatsApp/Facebook webviews) clear or partition
// localStorage between page loads, which made the cart appear empty after items
// were added. A first-party cookie backs the cart up so it survives that.
// ---------------------------------------------------------------------------
// New Year offer (formerly the Christmas offer; code names kept): Buy 1, Get 1 Free for EVERY customer (no sign-in, no previous order needed).
// While the offer is open, every paid line gets a matching free line with the same product, size and
// quantity. Free lines are always rebuilt from the paid lines, so they can never be raised, kept after
// the paid item is removed, or edited by hand. The server re-checks the offer window and the free
// quantities on every order, so editing local storage cannot unlock anything.
// Keep CHRISTMAS_OFFER_DEFAULT_ENDS_AT in sync with CHRISTMAS_BOGO_DEFAULT_ENDS_AT in the backend
// (sweets-backend/server.js). The live end date comes from the backend (/api/offers/status).
// ---------------------------------------------------------------------------
export const CHRISTMAS_OFFER_DEFAULT_ENDS_AT = "2027-01-07T23:59:59+04:00";
const FREE_ITEM_SUFFIX = "-combo-gift";
// Retired offer: old carts may still hold this line, it is dropped.
const RETIRED_COOKIE_COMBO_ID = "cookie-combo";

export type ChristmasOfferState = { open: boolean; endsAt: number };

let christmasOffer: ChristmasOfferState = {
  open: Date.now() <= Date.parse(CHRISTMAS_OFFER_DEFAULT_ENDS_AT),
  endsAt: Date.parse(CHRISTMAS_OFFER_DEFAULT_ENDS_AT),
};
const offerListeners = new Set<() => void>();

export function isChristmasOfferOpen() {
  return christmasOffer.open;
}

// Called with the backend's /api/offers/status answer. If the backend does not report the Christmas
// offer (older backend, or the request failed) the built-in end date above is used.
export function syncChristmasOffer(status?: { bogoOpen?: boolean; bogoEndsAt?: string | null } | null) {
  if (!status || typeof status.bogoOpen !== "boolean") return;
  const parsedEnd = status.bogoEndsAt ? Date.parse(status.bogoEndsAt) : NaN;
  const next: ChristmasOfferState = {
    open: status.bogoOpen,
    endsAt: Number.isFinite(parsedEnd) ? parsedEnd : christmasOffer.endsAt,
  };
  if (next.open === christmasOffer.open && next.endsAt === christmasOffer.endsAt) return;
  christmasOffer = next;
  offerListeners.forEach((listener) => listener());
  if (isBrowser()) {
    initializeCart();
    commit(cartState.items);
  }
}

function subscribeOffer(listener: () => void) {
  offerListeners.add(listener);
  return () => {
    offerListeners.delete(listener);
  };
}

export function useChristmasOffer() {
  return useSyncExternalStore(subscribeOffer, () => christmasOffer, () => christmasOffer);
}

export function formatOfferEnd(endsAt: number) {
  try {
    return new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", day: "numeric", month: "long" }).format(new Date(endsAt));
  } catch {
    return "";
  }
}

export function freeItemId(productId: string) {
  return `${productId}${FREE_ITEM_SUFFIX}`;
}

function applyOfferRules(items: CartItem[]): CartItem[] {
  const paidItems = items.filter(
    (item) =>
      !item.product.isFreeGift &&
      item.product.id !== RETIRED_COOKIE_COMBO_ID &&
      !item.product.comboSelectionItems?.length,
  );
  if (!christmasOffer.open) return paidItems;

  // Each paid line is followed by its free twin: same product and size, same quantity, price 0.
  return paidItems.flatMap((item): CartItem[] => [
    item,
    {
      quantity: item.quantity,
      product: {
        ...item.product,
        id: freeItemId(item.product.id),
        price: 0,
        originalPrice: item.product.price,
        tag: "Free",
        isFreeGift: true,
        comboSelections: undefined,
        comboSelectionItems: undefined,
      },
    },
  ]);
}

function readStorage(): CartSnapshot {
  if (!isBrowser()) return { items: [] };

  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    raw = null;
  }
  if (!raw) raw = readCookie(STORAGE_KEY);
  if (!raw) return { items: [] };

  try {
    const parsed = JSON.parse(raw) as Partial<CartSnapshot>;
    return { items: applyOfferRules(normalizeItems(parsed.items)) };
  } catch {
    return { items: [] };
  }
}

function writeStorage(snapshot: CartSnapshot) {
  if (!isBrowser()) return;
  const payload = JSON.stringify(snapshot);

  try {
    if (snapshot.items.length === 0) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, payload);
    }
  } catch {
    // Cart actions should keep working even when localStorage is unavailable.
  }

  if (snapshot.items.length === 0) {
    clearCookie(STORAGE_KEY);
  } else {
    writeCookie(STORAGE_KEY, payload);
  }
}

function emit() {
  listeners.forEach((listener) => listener());
}

function attachStorageListener() {
  if (!isBrowser() || storageListenerAttached) return;

  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    cartState = readStorage();
    emit();
  });
  storageListenerAttached = true;
}

export function initializeCart() {
  if (!isBrowser()) return;
  attachStorageListener();
  if (loadedFromStorage) return;

  cartState = readStorage();
  loadedFromStorage = true;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return cartState;
}

function getServerSnapshot() {
  return serverSnapshot;
}

function commit(items: CartItem[]) {
  cartState = { items: applyOfferRules(items.filter((item) => item.quantity > 0)) };
  loadedFromStorage = true;
  writeStorage(cartState);
  emit();
}

// Sends a standard event to the Meta Pixel (loaded in __root.tsx). Safe on the server and if the pixel is blocked.
export function trackMetaEvent(event: string, params?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  const fbq = (window as typeof window & { fbq?: (...args: unknown[]) => void }).fbq;
  if (!fbq) return;
  try {
    fbq("track", event, params);
  } catch {
    // never let tracking break the cart
  }
}

export function addCartItem(product: Product, quantity = 1) {
  initializeCart();

  const amount = normalizeQuantity(quantity);
  const normalized = normalizeProduct(product);
  trackMetaEvent("AddToCart", {
    content_ids: [normalized.id],
    content_name: normalized.name,
    content_type: "product",
    value: Number((normalized.price * amount).toFixed(2)),
    currency: "AED",
    num_items: amount,
  });
  const existing = cartState.items.find((item) => cartItemKey(item.product) === cartItemKey(normalized));

  if (existing) {
    commit(
      cartState.items.map((item) =>
        cartItemKey(item.product) === cartItemKey(normalized)
          ? { ...item, quantity: item.quantity + amount, product: normalizeProduct(product) }
          : item,
      ),
    );
    return;
  }

  commit([...cartState.items, { product: normalizeProduct(product), quantity: amount }]);
}

// The cart key a product (with its chosen size) would get.
export function cartKeyForProduct(product: Product) {
  return cartItemKey(normalizeProduct(product));
}

// Sets (not adds) the paid quantity of one product/size. Used by the Welcome Back offer page "Save" button.
export function setCartItemQuantity(product: Product, quantity: number) {
  initializeCart();

  const normalized = normalizeProduct(product);
  const key = cartItemKey(normalized);
  if (quantity <= 0) {
    removeCartItem(key);
    return;
  }

  const amount = normalizeQuantity(quantity);
  const exists = cartState.items.some((item) => !item.product.isFreeGift && cartItemKey(item.product) === key);
  if (exists) {
    commit(
      cartState.items.map((item) =>
        !item.product.isFreeGift && cartItemKey(item.product) === key
          ? { ...item, quantity: amount, product: normalized }
          : item,
      ),
    );
    return;
  }

  commit([...cartState.items, { product: normalized, quantity: amount }]);
}

export function updateCartQuantity(productId: string, quantity: number) {
  initializeCart();

  if (quantity <= 0) {
    removeCartItem(productId);
    return;
  }

  commit(
    cartState.items.map((item) =>
      cartItemKey(item.product) === productId ? { ...item, quantity: normalizeQuantity(quantity) } : item,
    ),
  );
}

export function removeCartItem(productId: string) {
  initializeCart();
  commit(cartState.items.filter((item) => cartItemKey(item.product) !== productId));
}

export function cartItemKey(product: CartProduct) {
  if (product.comboSelectionItems?.length) {
    const comboKey = product.comboSelectionItems
      .map((selection) => `${selection.productId}:${selection.sizeId || selection.sizeLabel || ""}`)
      .join("|");
    return `${product.id}::${product.sizeId || "combo"}::${comboKey}`;
  }
  const size = product.sizeId || product.sizeLabel;
  return size ? `${product.id}::${size}` : product.id;
}

export function clearCart() {
  initializeCart();
  commit([]);
}

export function getCartTotals(
  items: CartItem[],
  deliveryCharge = 0,
  freeDeliveryEligible = true,
): CartTotals {
  const count = items.reduce((sum, item) => sum + (item.product.isFreeGift ? 0 : item.quantity), 0);
  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const deliveryEstimate =
    count > 0 && (subtotal < FREE_DELIVERY_MINIMUM || !freeDeliveryEligible)
      ? Math.max(0, deliveryCharge)
      : 0;
  return {
    count,
    subtotal,
    deliveryEstimate,
    total: Number((subtotal + deliveryEstimate).toFixed(2)),
  };
}

export function getFreeDeliveryProgress(subtotal: number) {
  const remaining = Math.max(0, Number((FREE_DELIVERY_MINIMUM - subtotal).toFixed(2)));
  const percent = Math.min(100, Math.max(0, (subtotal / FREE_DELIVERY_MINIMUM) * 100));
  return { remaining, percent, qualifies: remaining <= 0 };
}

export function formatMoney(value: number) {
  return `AED ${value.toFixed(2)}`;
}

export function useCart() {
  const cart = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    initializeCart();
  }, []);

  const totals = getCartTotals(cart.items);

  return {
    ...cart,
    ...totals,
    addItem: addCartItem,
    setItemQuantity: setCartItemQuantity,
    updateQuantity: updateCartQuantity,
    removeItem: removeCartItem,
    clear: clearCart,
    getItemQuantity: (productId: string) =>
      cart.items.filter((item) => item.product.id === productId).reduce((sum, item) => sum + item.quantity, 0),
  };
}
