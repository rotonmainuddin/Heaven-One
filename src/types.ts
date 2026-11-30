export type GarmentSize = 'S' | 'M' | 'L' | 'XL' | 'XXL';

export type WashCategory =
  | 'Winter Collection'
  | 'Acid Wash'
  | 'Calligraphy Series'
  | 'Heavyweight Solid';

export type PaymentMethod = 'bkash' | 'nagad' | 'upay' | 'bank' | 'cod';

export type OrderStatus =
  | 'Pending Verification'
  | 'Confirmed'
  | 'Dispatched'
  | 'Delivered'
  | 'Cancelled';

export type FitPreference = 'True Boxy' | 'Oversized Drop' | 'Relaxed';

export type BodyBuild = 'Slim' | 'Athletic' | 'Broad';

export interface Product {
  id: string;
  sku: string;
  name: string;
  subtitle: string;
  category: WashCategory;
  priceBdt: number;
  compareAtBdt?: number;
  gsm: number;
  fabric: string;
  colorName: string;
  colorHex: string;
  acidWashIntensity: number; // 0 to 1
  accentHex: string;
  frontPrintText: string;
  backGraphicStyle: 'calligraphy-seal' | 'geometric-crest' | 'minimal-monogram' | 'dhaka-archive';
  image: string;
  lookbookImage?: string;
  facebookPostUrl: string;
  inventory: Record<GarmentSize, number>;
  soldCount: number;
  featured: boolean;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  size: GarmentSize;
  quantity: number;
}

export interface SizeProfile {
  heightCm: number;
  weightKg: number;
  build: BodyBuild;
  fitPreference: FitPreference;
  recommendedSize: GarmentSize;
  confidence: number;
  updatedAt: string;
}

export interface VisitorProfile {
  visitorId: string;
  viewedProductIds: string[];
  preferredCategories: Record<string, number>;
  preferredColors: string[];
  sizeProfile: SizeProfile | null;
}

export interface OrderItem {
  productId: string;
  sku: string;
  name: string;
  size: GarmentSize;
  quantity: number;
  unitPriceBdt: number;
  colorName: string;
}

export interface Order {
  id: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  userId?: string;
  zone: 'dhaka' | 'outside';
  address: string;
  city: string;
  paymentMethod: PaymentMethod;
  paymentSender?: string;
  paymentTrxId?: string;
  bankReference?: string;
  subtotalBdt: number;
  shippingBdt: number;
  totalBdt: number;
  status: OrderStatus;
  items: OrderItem[];
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  createdAt: string;
}

export interface AdminAnalytics {
  totalRevenueBdt: number;
  totalOrders: number;
  averageOrderValueBdt: number;
  totalUnitsSold: number;
  lowStockItems: Array<{
    productId: string;
    name: string;
    size: GarmentSize;
    remaining: number;
  }>;
  paymentBreakdown: Record<PaymentMethod, { count: number; revenueBdt: number }>;
  dailySeries: Array<{ date: string; label: string; revenueBdt: number; orders: number }>;
  topProducts: Array<{ id: string; name: string; soldCount: number; revenueBdt: number }>;
  sizeDemand: Record<GarmentSize, number>;
}
