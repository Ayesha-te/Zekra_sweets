export type Product = {
  id: string;
  name: string;
  displayName?: string;
  imageUrl: string;
  imageUrls?: string[];
  image?: ProductImageMetadata | null;
  images?: ProductImageMetadata[];
  sizes?: ProductSizeOption[];
  price: number;
  originalPrice?: number | null;
  isComboPack?: boolean;
  isFreeGift?: boolean;
  comboProductIds?: string[];
  comboSize?: number | null;
  comboSelectionItems?: Array<{
    productId: string;
    name: string;
    sizeId?: string;
    sizeLabel?: string;
    unitPrice: number;
  }>;
  preparationHours?: number;
  makingInfo?: string;
  preOrderDays?: number;
  preOrderInfo?: string;
  tag?: string;
  description?: string;
  urlSlug?: string;
  metaTitle?: string;
  metaDescription?: string;
  imageAlt?: string;
  primaryKeyword?: string;
  secondaryKeywords?: string[];
  canonicalUrl?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  robotsIndex?: boolean;
  robotsFollow?: boolean;
  redirectSlugs?: string[];
  isActive?: boolean;
  inStock?: boolean;
  updatedAt?: string;
  category: "Cookies" | "Sweets" | "Rusk" | "Puff" | string;
  mainCategory?: string;
  subcategory?: string;
};

export type ProductImageMetadata = {
  url: string;
  path?: string;
  filename?: string;
  mimeType?: string;
  size?: number;
  isPrimary?: boolean;
};

export type ProductSizeOption = {
  id?: string;
  label: string;
  price: number;
  originalPrice?: number | null;
};

export type DeliveryLocation = {
  id: string;
  name: string;
  charge: number;
  isActive?: boolean;
};
export type PickupLocation = { id: string; name: string; address: string; contact: string; isActive?: boolean };

export type ValidatedCoupon = { code: string; percentageOff: number };

export type CustomerReview = {
  id: string;
  name: string;
  rating: number;
  message: string;
  createdAt: string;
};

export type CreateReviewPayload = {
  name?: string;
  email?: string;
  orderId?: string;
  rating: number;
  message: string;
};

export const API_BASE = import.meta.env.VITE_API_URL || "https://api.zekrasweets.com";

export function assetUrl(path: string) {
  if (!path) return "/favicon.png";
  if (/^(data|blob):/i.test(path)) return path;
  if (/^https?:\/\//i.test(path)) return path;
  if (
    path.startsWith("/assets/") ||
    path.startsWith("/src/") ||
    path.startsWith("/seed-products/")
  ) {
    return path;
  }
  return `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
}

export function productImageError(event: { currentTarget: HTMLImageElement }) {
  const image = event.currentTarget;
  if (!image.src.endsWith("/favicon.png")) image.src = "/favicon.png";
}

export async function apiFetch<T>(path: string, options: RequestInit = {}) {
  const response = await fetch(`${API_BASE}${freshApiPath(path, options)}`, {
    cache: "no-store",
    ...options,
  });
  const contentType = response.headers.get("content-type") || "";
  const body = contentType.includes("application/json") ? await response.json() : null;

  if (!response.ok) {
    throw new Error(body?.message || "Request failed");
  }

  return body as T;
}

function freshApiPath(path: string, options: RequestInit) {
  const method = String(options.method || "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD") return path;
  if (options.cache && options.cache !== "no-store") return path;
  return `${path}${path.includes("?") ? "&" : "?"}_=${Date.now()}`;
}

export type FulfillmentMode = "delivery" | "pickup";

export type CreateOrderPayload = {
  paymentMethod?: "card" | "cash_on_pickup" | "cash_on_delivery" | "no_payment_required";
  customer: {
    name: string;
    phone: string;
    email?: string;
  };
  fulfillment: {
    mode: FulfillmentMode;
    address?: string;
    locationId?: string;
    pickupLocationId?: string;
  };
  notes?: string;
  couponCode?: string;
  loyaltyToken?: string;
  items: Array<{
    productId: string;
    name: string;
    category?: string;
    quantity: number;
    unitPrice: number;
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
  }>;
  totals: {
    currency: "AED";
    subtotal: number;
    delivery: number;
    codCharge?: number;
    serviceFee?: number;
    vat?: number;
    total: number;
  };
  timeline?: {
    preparationHours?: number;
    receivedAt?: string;
    confirmedAt?: string;
    makingStartedAt?: string;
    preparationEndsAt?: string;
    deliveryEndsAt?: string;
    estimatedCompletionAt?: string;
  };
  progressPercent?: number;
  statusHistory?: Array<{ status: string; at: string }>;
  assignedDriver?: { id: string; name: string; contact: string } | null;
};

export const fallbackDeliveryLocations: DeliveryLocation[] = [
  { id: "ajman", name: "Ajman", charge: 10, isActive: true },
  { id: "sharjah", name: "Sharjah", charge: 15, isActive: true },
  { id: "dubai", name: "Dubai", charge: 25, isActive: true },
];

export async function loadDeliveryLocations() {
  try {
    const locations = await apiFetch<DeliveryLocation[]>("/api/delivery-locations");
    return locations
      .filter((location) => location.isActive !== false)
      .map((location) => ({
        ...location,
        charge: Number(location.charge) || 0,
      }));
  } catch {
    return fallbackDeliveryLocations;
  }
}

export function loadPickupLocations() {
  return apiFetch<PickupLocation[]>("/api/pickup-locations");
}

export type CreateOrderResponse = {
  id?: string;
  _id?: string;
  orderId?: string;
  orderNumber?: string;
  number?: string;
  status?: string;
  message?: string;
};

export type CreateStripeCheckoutSessionResponse = {
  url: string;
  orderId?: string;
  paymentStatus?: string;
};

export type StripeCheckoutSessionStatus = {
  orderId?: string;
  orderNumber?: string;
  status?: string | null;
  paymentStatus?: string | null;
  total?: number;
  currency?: string;
  mode?: FulfillmentMode | string;
};

export type CustomerOrderHistoryItem = {
  id: string;
  status: string;
  createdAt: string;
  fulfillment: {
    type: FulfillmentMode | string;
    locationName?: string;
    address?: string;
    pickupLocationId?: string;
    pickupLocation?: PickupLocation | null;
  };
  assignedPickupLocation?: PickupLocation | null;
  payment?: {
    method?: string;
    status?: string;
  };
  items: Array<{
    productId?: string;
    name: string;
    category?: string;
    imageUrl?: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    comboSelections?: string[];
    comboSelectionItems?: Array<{
      productId?: string;
      name: string;
      sizeId?: string;
      sizeLabel?: string;
      unitPrice?: number;
    }>;
  }>;
  totals: {
    currency?: string;
    subtotal: number;
    deliveryFee: number;
    codCharge?: number;
    serviceFee?: number;
    vat?: number;
    total: number;
  };
};

export type CustomerOrderHistoryResponse = {
  count: number;
  orders: CustomerOrderHistoryItem[];
};

export function createOrder(payload: CreateOrderPayload) {
  return apiFetch<CreateOrderResponse>("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function createStripeCheckoutSession(payload: CreateOrderPayload) {
  return apiFetch<CreateStripeCheckoutSessionResponse>("/api/stripe/checkout-session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function validateCoupon(code: string) {
  return apiFetch<ValidatedCoupon>("/api/coupons/validate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });
}

export function verifyLoyaltyOrder(orderId: string, email: string) {
  return apiFetch<{ token: string; endsAt: string }>("/api/loyalty/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderId, email }),
  });
}

export type LoyaltyStatus = {
  enabled: boolean;
  spendTarget: number;
  maxOrders: number;
  rewardAmount: number;
  ordersInRound: number;
  spendInRound: number;
  remainingSpend: number;
  ordersLeft: number;
  rewardsAvailable: number;
  rewardAvailable: boolean;
};

export function fetchLoyaltyStatus(email: string, phone: string) {
  return apiFetch<LoyaltyStatus>("/api/loyalty/status", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, phone }),
  });
}

export function fetchOffersStatus() {
  return apiFetch<{ bogoOpen?: boolean; bogoEndsAt?: string | null; loyaltyOpen: boolean; loyaltyEndsAt: string | null; firstOrderPercent: number; firstOrderMaxDiscount: number }>("/api/offers/status");
}

export function fetchStripeCheckoutSession(sessionId: string) {
  return apiFetch<StripeCheckoutSessionStatus>(
    `/api/stripe/checkout-session/${encodeURIComponent(sessionId)}`,
  );
}

export function fetchOrderHistory(contact: string) {
  return apiFetch<CustomerOrderHistoryResponse>(
    `/api/orders/history?contact=${encodeURIComponent(contact)}`,
  );
}

export function fetchReviews() {
  return apiFetch<CustomerReview[]>("/api/reviews");
}

export function createReview(payload: CreateReviewPayload) {
  return apiFetch<CustomerReview>("/api/reviews", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}
