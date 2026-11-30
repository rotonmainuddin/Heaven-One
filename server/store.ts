import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AdminAnalytics,
  GarmentSize,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  UserAccount,
  VisitorProfile,
} from '../src/types.ts';
import { INITIAL_PRODUCTS } from '../src/data/defaultCatalog.ts';

interface StoredUser extends UserAccount {
  passwordHash: string;
  passwordSalt: string;
}

interface StoreData {
  products: Product[];
  orders: Order[];
  users: StoredUser[];
  visitors: Record<string, VisitorProfile>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'store.json');

const SIZES: GarmentSize[] = ['S', 'M', 'L', 'XL', 'XXL'];

function createSeedOrders(): Order[] {
  const now = Date.now();
  const day = 86_400_000;
  return [
    {
      id: 'H1-2611-8014',
      createdAt: new Date(now - 5 * day).toISOString(),
      customerName: 'Tahmid Hasan',
      customerPhone: '01715882910',
      zone: 'dhaka',
      address: 'House 18, Road 7, Banani',
      city: 'Dhaka',
      paymentMethod: 'bkash',
      paymentSender: '01715882910',
      paymentTrxId: 'BKA9X42LM8',
      subtotalBdt: 2900,
      shippingBdt: 70,
      totalBdt: 2970,
      status: 'Delivered',
      items: [
        {
          productId: 'h1-obsidian-acid-01',
          sku: 'H1-AO-260',
          name: 'Obsidian Acid-Wash Drop Tee',
          size: 'L',
          quantity: 2,
          unitPriceBdt: 1450,
          colorName: 'Obsidian Charcoal',
        },
      ],
    },
    {
      id: 'H1-2611-8109',
      createdAt: new Date(now - 4 * day).toISOString(),
      customerName: 'Nafis Chowdhury',
      customerPhone: '01819334421',
      zone: 'outside',
      address: 'GEC Circle, Nasirabad',
      city: 'Chattogram',
      paymentMethod: 'nagad',
      paymentSender: '01819334421',
      paymentTrxId: 'NGD7281QP4',
      subtotalBdt: 1590,
      shippingBdt: 130,
      totalBdt: 1720,
      status: 'Dispatched',
      items: [
        {
          productId: 'h1-sand-calligraphy-02',
          sku: 'H1-CS-270',
          name: 'Al-Shaware Calligraphy Oversized Tee',
          size: 'M',
          quantity: 1,
          unitPriceBdt: 1590,
          colorName: 'Dune Sand',
        },
      ],
    },
    {
      id: 'H1-2611-8244',
      createdAt: new Date(now - 3 * day).toISOString(),
      customerName: 'Farhan Ahmed',
      customerPhone: '01911456723',
      zone: 'dhaka',
      address: 'Sector 11, Uttara',
      city: 'Dhaka',
      paymentMethod: 'bank',
      bankReference: 'CITY-NPSB-44912',
      subtotalBdt: 3140,
      shippingBdt: 70,
      totalBdt: 3210,
      status: 'Confirmed',
      items: [
        {
          productId: 'h1-olive-archive-03',
          sku: 'H1-OA-265',
          name: 'Faded Olive Puff-Crest Boxy Tee',
          size: 'L',
          quantity: 1,
          unitPriceBdt: 1490,
          colorName: 'Olive Moss',
        },
        {
          productId: 'h1-dhaka-noir-05',
          sku: 'H1-DN-280',
          name: 'Dhaka Noir 280GSM Atelier Tee',
          size: 'XL',
          quantity: 1,
          unitPriceBdt: 1650,
          colorName: 'Midnight Noir',
        },
      ],
    },
    {
      id: 'H1-2611-8350',
      createdAt: new Date(now - 2 * day).toISOString(),
      customerName: 'Rafiul Islam',
      customerPhone: '01674112298',
      zone: 'dhaka',
      address: 'Dhanmondi 27, Road 15A',
      city: 'Dhaka',
      paymentMethod: 'bkash',
      paymentSender: '01674112298',
      paymentTrxId: 'BKA4R89WZ1',
      subtotalBdt: 1650,
      shippingBdt: 70,
      totalBdt: 1720,
      status: 'Confirmed',
      items: [
        {
          productId: 'h1-dhaka-noir-05',
          sku: 'H1-DN-280',
          name: 'Dhaka Noir 280GSM Atelier Tee',
          size: 'M',
          quantity: 1,
          unitPriceBdt: 1650,
          colorName: 'Midnight Noir',
        },
      ],
    },
    {
      id: 'H1-2611-8418',
      createdAt: new Date(now - 1 * day).toISOString(),
      customerName: 'Zarif Rahman',
      customerPhone: '01755901234',
      zone: 'outside',
      address: 'Zindabazar, Amberkhana',
      city: 'Sylhet',
      paymentMethod: 'cod',
      subtotalBdt: 2640,
      shippingBdt: 130,
      totalBdt: 2770,
      status: 'Pending Verification',
      items: [
        {
          productId: 'h1-crimson-wash-04',
          sku: 'H1-CW-255',
          name: 'Sun-Faded Crimson Studio Tee',
          size: 'M',
          quantity: 1,
          unitPriceBdt: 1350,
          colorName: 'Vintage Crimson',
        },
        {
          productId: 'h1-slate-stone-06',
          sku: 'H1-SS-250',
          name: 'Slate Mineral Heavy Drop Tee',
          size: 'L',
          quantity: 1,
          unitPriceBdt: 1290,
          colorName: 'Slate Stone',
        },
      ],
    },
    {
      id: 'H1-2611-8522',
      createdAt: new Date(now - 4 * 3600_000).toISOString(),
      customerName: 'Samin Yeasar',
      customerPhone: '01833998811',
      zone: 'dhaka',
      address: 'Mirpur DOHS, Avenue 3',
      city: 'Dhaka',
      paymentMethod: 'nagad',
      paymentSender: '01833998811',
      paymentTrxId: 'NGD9902KX7',
      subtotalBdt: 1450,
      shippingBdt: 70,
      totalBdt: 1520,
      status: 'Pending Verification',
      items: [
        {
          productId: 'h1-obsidian-acid-01',
          sku: 'H1-AO-260',
          name: 'Obsidian Acid-Wash Drop Tee',
          size: 'M',
          quantity: 1,
          unitPriceBdt: 1450,
          colorName: 'Obsidian Charcoal',
        },
      ],
    },
  ];
}

class Store {
  private data: StoreData;

  constructor() {
    this.data = this.load();
  }

  private load(): StoreData {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        const parsed = JSON.parse(raw) as Partial<StoreData>;
        const existingProducts =
          Array.isArray(parsed.products) && parsed.products.length > 0
            ? parsed.products
            : INITIAL_PRODUCTS;
        const existingIds = new Set(existingProducts.map((p) => p.id));
        const missingDefaults = INITIAL_PRODUCTS.filter((p) => !existingIds.has(p.id));
        const mergedProducts =
          missingDefaults.length > 0
            ? [...missingDefaults, ...existingProducts]
            : existingProducts;
        return {
          products: mergedProducts,
          orders: Array.isArray(parsed.orders) ? parsed.orders : createSeedOrders(),
          users: Array.isArray(parsed.users) ? parsed.users : [],
          visitors: parsed.visitors && typeof parsed.visitors === 'object' ? parsed.visitors : {},
        };
      }
    } catch {
      // Fallback to fresh seed if corrupted
    }
    const seeded: StoreData = {
      products: INITIAL_PRODUCTS,
      orders: createSeedOrders(),
      users: [],
      visitors: {},
    };
    this.persist(seeded);
    return seeded;
  }

  private persist(target: StoreData = this.data): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const tempFile = `${DATA_FILE}.tmp`;
      fs.writeFileSync(tempFile, JSON.stringify(target, null, 2), 'utf8');
      fs.renameSync(tempFile, DATA_FILE);
    } catch (err) {
      console.error('Failed to persist store:', err);
    }
  }

  getProducts(): Product[] {
    return this.data.products;
  }

  getProductById(id: string): Product | undefined {
    return this.data.products.find((p) => p.id === id);
  }

  addProduct(product: Product): Product {
    this.data.products.unshift(product);
    this.persist();
    return product;
  }

  updateProductInventory(
    id: string,
    inventory: Partial<Record<GarmentSize, number>>,
    priceBdt?: number
  ): Product | null {
    const product = this.data.products.find((p) => p.id === id);
    if (!product) return null;
    for (const size of SIZES) {
      if (typeof inventory[size] === 'number' && Number.isFinite(inventory[size])) {
        product.inventory[size] = Math.max(0, Math.floor(inventory[size]!));
      }
    }
    if (typeof priceBdt === 'number' && Number.isFinite(priceBdt) && priceBdt > 0) {
      product.priceBdt = Math.round(priceBdt);
    }
    this.persist();
    return product;
  }

  hasAdminUser(): boolean {
    return this.data.users.some((u) => u.role === 'admin');
  }

  findUserByEmail(email: string): StoredUser | undefined {
    const normalized = email.trim().toLowerCase();
    return this.data.users.find((u) => u.email.toLowerCase() === normalized);
  }

  findUserById(id: string): StoredUser | undefined {
    return this.data.users.find((u) => u.id === id);
  }

  createUser(params: {
    name: string;
    email: string;
    phone: string;
    password: string;
    role: 'customer' | 'admin';
  }): StoredUser {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(params.password, salt, 64).toString('hex');
    const user: StoredUser = {
      id: `usr_${crypto.randomBytes(8).toString('hex')}`,
      name: params.name.trim(),
      email: params.email.trim().toLowerCase(),
      phone: params.phone.trim(),
      role: params.role,
      passwordHash: hash,
      passwordSalt: salt,
      createdAt: new Date().toISOString(),
    };
    this.data.users.push(user);
    this.persist();
    return user;
  }

  verifyPassword(user: StoredUser, password: string): boolean {
    const derived = crypto.scryptSync(password, user.passwordSalt, 64);
    const stored = Buffer.from(user.passwordHash, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  }

  sanitizeUser(user: StoredUser): UserAccount {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      createdAt: user.createdAt,
    };
  }

  getVisitorProfile(visitorId: string): VisitorProfile {
    if (!this.data.visitors[visitorId]) {
      this.data.visitors[visitorId] = {
        visitorId,
        viewedProductIds: [],
        preferredCategories: {},
        preferredColors: [],
        sizeProfile: null,
      };
    }
    return this.data.visitors[visitorId];
  }

  trackVisitorView(visitorId: string, productId: string): VisitorProfile {
    const profile = this.getVisitorProfile(visitorId);
    const product = this.getProductById(productId);
    profile.viewedProductIds = [
      productId,
      ...profile.viewedProductIds.filter((id) => id !== productId),
    ].slice(0, 10);
    if (product) {
      profile.preferredCategories[product.category] =
        (profile.preferredCategories[product.category] || 0) + 1;
      profile.preferredColors = [
        product.colorName,
        ...profile.preferredColors.filter((c) => c !== product.colorName),
      ].slice(0, 6);
    }
    this.persist();
    return profile;
  }

  saveVisitorSizeProfile(
    visitorId: string,
    sizeProfile: NonNullable<VisitorProfile['sizeProfile']>
  ): VisitorProfile {
    const profile = this.getVisitorProfile(visitorId);
    profile.sizeProfile = sizeProfile;
    this.persist();
    return profile;
  }

  createOrder(orderInput: {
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
    items: Array<{ productId: string; size: GarmentSize; quantity: number }>;
  }): { order?: Order; error?: string } {
    if (!orderInput.items.length) {
      return { error: 'Cart is empty.' };
    }

    // Validate stock first
    const resolvedItems: Order['items'] = [];
    let subtotalBdt = 0;

    for (const reqItem of orderInput.items) {
      const product = this.getProductById(reqItem.productId);
      if (!product) {
        return { error: `Product not found (${reqItem.productId}).` };
      }
      const available = product.inventory[reqItem.size] ?? 0;
      if (available < reqItem.quantity) {
        return {
          error: `Only ${available} left for ${product.name} (Size ${reqItem.size}).`,
        };
      }
      subtotalBdt += product.priceBdt * reqItem.quantity;
      resolvedItems.push({
        productId: product.id,
        sku: product.sku,
        name: product.name,
        size: reqItem.size,
        quantity: reqItem.quantity,
        unitPriceBdt: product.priceBdt,
        colorName: product.colorName,
      });
    }

    // Deduct stock atomically
    for (const item of resolvedItems) {
      const product = this.getProductById(item.productId)!;
      product.inventory[item.size] -= item.quantity;
      product.soldCount += item.quantity;
    }

    const baseShipping = orderInput.zone === 'dhaka' ? 70 : 130;
    const shippingBdt = subtotalBdt >= 3500 ? 0 : baseShipping;
    const totalBdt = subtotalBdt + shippingBdt;

    const order: Order = {
      id: `H1-2611-${crypto.randomInt(1000, 9999)}`,
      createdAt: new Date().toISOString(),
      customerName: orderInput.customerName.trim(),
      customerPhone: orderInput.customerPhone.trim(),
      customerEmail: orderInput.customerEmail?.trim(),
      userId: orderInput.userId,
      zone: orderInput.zone,
      address: orderInput.address.trim(),
      city: orderInput.city.trim(),
      paymentMethod: orderInput.paymentMethod,
      paymentSender: orderInput.paymentSender?.trim(),
      paymentTrxId: orderInput.paymentTrxId?.trim(),
      bankReference: orderInput.bankReference?.trim(),
      subtotalBdt,
      shippingBdt,
      totalBdt,
      status: orderInput.paymentMethod === 'cod' ? 'Confirmed' : 'Pending Verification',
      items: resolvedItems,
    };

    this.data.orders.unshift(order);
    this.persist();
    return { order };
  }

  getOrders(): Order[] {
    return this.data.orders;
  }

  getOrdersForUser(userId: string, email: string): Order[] {
    return this.data.orders.filter(
      (o) => o.userId === userId || (o.customerEmail && o.customerEmail.toLowerCase() === email.toLowerCase())
    );
  }

  updateOrderStatus(orderId: string, nextStatus: OrderStatus): Order | null {
    const order = this.data.orders.find((o) => o.id === orderId);
    if (!order) return null;
    const prevStatus = order.status;
    if (prevStatus !== 'Cancelled' && nextStatus === 'Cancelled') {
      // Restore stock
      for (const item of order.items) {
        const product = this.getProductById(item.productId);
        if (product) {
          product.inventory[item.size] += item.quantity;
          product.soldCount = Math.max(0, product.soldCount - item.quantity);
        }
      }
    }
    order.status = nextStatus;
    this.persist();
    return order;
  }

  getAnalytics(): AdminAnalytics {
    const activeOrders = this.data.orders.filter((o) => o.status !== 'Cancelled');
    const totalRevenueBdt = activeOrders.reduce((acc, o) => acc + o.totalBdt, 0);
    const totalOrders = activeOrders.length;
    const averageOrderValueBdt = totalOrders > 0 ? Math.round(totalRevenueBdt / totalOrders) : 0;
    const totalUnitsSold = activeOrders.reduce(
      (acc, o) => acc + o.items.reduce((sum, i) => sum + i.quantity, 0),
      0
    );

    const lowStockItems: AdminAnalytics['lowStockItems'] = [];
    for (const p of this.data.products) {
      for (const size of SIZES) {
        const qty = p.inventory[size] ?? 0;
        if (qty <= 5) {
          lowStockItems.push({
            productId: p.id,
            name: p.name,
            size,
            remaining: qty,
          });
        }
      }
    }

    const paymentBreakdown: AdminAnalytics['paymentBreakdown'] = {
      bkash: { count: 0, revenueBdt: 0 },
      nagad: { count: 0, revenueBdt: 0 },
      upay: { count: 0, revenueBdt: 0 },
      bank: { count: 0, revenueBdt: 0 },
      cod: { count: 0, revenueBdt: 0 },
    };

    const sizeDemand: Record<GarmentSize, number> = { S: 0, M: 0, L: 0, XL: 0, XXL: 0 };

    for (const order of activeOrders) {
      const pm: PaymentMethod = order.paymentMethod;
      paymentBreakdown[pm].count += 1;
      paymentBreakdown[pm].revenueBdt += order.totalBdt;
      for (const item of order.items) {
        sizeDemand[item.size] = (sizeDemand[item.size] || 0) + item.quantity;
      }
    }

    // 7-day rolling series ending today
    const dailyMap = new Map<string, { label: string; revenueBdt: number; orders: number }>();
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 86_400_000);
      const isoDay = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      dailyMap.set(isoDay, { label, revenueBdt: 0, orders: 0 });
    }
    for (const order of activeOrders) {
      const isoDay = order.createdAt.slice(0, 10);
      const bucket = dailyMap.get(isoDay);
      if (bucket) {
        bucket.revenueBdt += order.totalBdt;
        bucket.orders += 1;
      }
    }
    const dailySeries = Array.from(dailyMap.entries()).map(([date, stats]) => ({
      date,
      ...stats,
    }));

    const topProducts = [...this.data.products]
      .sort((a, b) => b.soldCount - a.soldCount)
      .slice(0, 5)
      .map((p) => ({
        id: p.id,
        name: p.name,
        soldCount: p.soldCount,
        revenueBdt: p.soldCount * p.priceBdt,
      }));

    return {
      totalRevenueBdt,
      totalOrders,
      averageOrderValueBdt,
      totalUnitsSold,
      lowStockItems,
      paymentBreakdown,
      dailySeries,
      topProducts,
      sizeDemand,
    };
  }
}

export const store = new Store();
