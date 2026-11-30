import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { store } from './server/store.ts';
import type {
  BodyBuild,
  FitPreference,
  GarmentSize,
  OrderStatus,
  PaymentMethod,
  Product,
  WashCategory,
} from './src/types.ts';

const PORT = Number(process.env.PORT || 3000);
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const ENV_ADMIN_PASSCODE = (process.env.ADMIN_PASSCODE || '').trim();

const VALID_SIZES: GarmentSize[] = ['S', 'M', 'L', 'XL', 'XXL'];
const VALID_METHODS: PaymentMethod[] = ['bkash', 'nagad', 'upay', 'bank', 'cod'];
const VALID_STATUSES: OrderStatus[] = [
  'Pending Verification',
  'Confirmed',
  'Dispatched',
  'Delivered',
  'Cancelled',
];
const VALID_CATEGORIES: WashCategory[] = [
  'Winter Collection',
  'Acid Wash',
  'Calligraphy Series',
  'Heavyweight Solid',
];

interface TokenPayload {
  sub: string;
  role: 'customer' | 'admin';
  email: string;
  exp: number;
}

function signToken(payload: Omit<TokenPayload, 'exp'>): string {
  const full: TokenPayload = {
    ...payload,
    exp: Date.now() + 7 * 24 * 3600_000,
  };
  const encoded = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  try {
    const [encoded, sig] = token.split('.');
    if (!encoded || !sig) return null;
    const expected = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

interface AuthedRequest extends Request {
  auth?: TokenPayload;
}

function extractAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    const verified = verifyToken(token);
    if (verified) {
      req.auth = verified;
    }
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.auth) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.auth || req.auth.role !== 'admin') {
    res.status(403).json({ error: 'Admin privileges required.' });
    return;
  }
  next();
}

function isValidBdPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s-]/g, '');
  return /^(\+?88)?01[3-9]\d{8}$/.test(cleaned);
}

function isValidFacebookUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      (parsed.hostname === 'facebook.com' ||
        parsed.hostname === 'www.facebook.com' ||
        parsed.hostname === 'm.facebook.com' ||
        parsed.hostname === 'fb.com')
    );
  } catch {
    return false;
  }
}

function computeSizeRecommendation(input: {
  heightCm: number;
  weightKg: number;
  build: BodyBuild;
  fitPreference: FitPreference;
}): { recommendedSize: GarmentSize; confidence: number } {
  const { heightCm, weightKg, build, fitPreference } = input;
  // Streetwear boxy drop-shoulder score based on height & weight
  let score = (heightCm - 155) * 0.45 + (weightKg - 50) * 0.65;
  if (build === 'Athletic') score += 2.5;
  if (build === 'Broad') score += 5.5;
  if (fitPreference === 'Oversized Drop') score += 5.5;
  if (fitPreference === 'True Boxy') score -= 2.5;

  let recommendedSize: GarmentSize = 'M';
  if (score < 13) recommendedSize = 'S';
  else if (score < 24) recommendedSize = 'M';
  else if (score < 35) recommendedSize = 'L';
  else if (score < 46) recommendedSize = 'XL';
  else recommendedSize = 'XXL';

  const thresholds = [13, 24, 35, 46];
  const minDist = Math.min(...thresholds.map((t) => Math.abs(score - t)));
  const confidence = Math.min(98, Math.max(84, Math.round(86 + minDist * 1.4)));
  return { recommendedSize, confidence };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));
  app.use(extractAuth);

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public Catalog
  app.get('/api/products', (_req, res) => {
    res.json({ products: store.getProducts() });
  });

  // Visitor personalization & browsing history
  app.get('/api/personalization', (req: AuthedRequest, res) => {
    const visitorId =
      req.auth?.sub ||
      (typeof req.headers['x-visitor-id'] === 'string' && req.headers['x-visitor-id'].slice(0, 64)) ||
      'anon-guest';
    const profile = store.getVisitorProfile(visitorId);
    const products = store.getProducts();

    // Rank personalized picks by category affinity + featured
    const ranked = [...products]
      .sort((a, b) => {
        const scoreA = (profile.preferredCategories[a.category] || 0) * 10 + (a.featured ? 2 : 0);
        const scoreB = (profile.preferredCategories[b.category] || 0) * 10 + (b.featured ? 2 : 0);
        return scoreB - scoreA;
      })
      .slice(0, 3);

    res.json({ profile, recommendations: ranked });
  });

  app.post('/api/personalization/view', (req: AuthedRequest, res) => {
    const visitorId =
      req.auth?.sub ||
      (typeof req.headers['x-visitor-id'] === 'string' && req.headers['x-visitor-id'].slice(0, 64)) ||
      'anon-guest';
    const productId = typeof req.body?.productId === 'string' ? req.body.productId : '';
    if (!productId || !store.getProductById(productId)) {
      res.status(400).json({ error: 'Valid productId is required.' });
      return;
    }
    const profile = store.trackVisitorView(visitorId, productId);
    res.json({ profile });
  });

  app.post('/api/size-recommend', (req: AuthedRequest, res) => {
    const heightCm = Number(req.body?.heightCm);
    const weightKg = Number(req.body?.weightKg);
    const build: BodyBuild =
      req.body?.build === 'Slim' || req.body?.build === 'Athletic' || req.body?.build === 'Broad'
        ? req.body.build
        : 'Athletic';
    const fitPreference: FitPreference =
      req.body?.fitPreference === 'True Boxy' ||
      req.body?.fitPreference === 'Oversized Drop' ||
      req.body?.fitPreference === 'Relaxed'
        ? req.body.fitPreference
        : 'Oversized Drop';

    if (!Number.isFinite(heightCm) || heightCm < 130 || heightCm > 220) {
      res.status(400).json({ error: 'Height must be between 130 and 220 cm.' });
      return;
    }
    if (!Number.isFinite(weightKg) || weightKg < 35 || weightKg > 160) {
      res.status(400).json({ error: 'Weight must be between 35 and 160 kg.' });
      return;
    }

    const result = computeSizeRecommendation({ heightCm, weightKg, build, fitPreference });
    const visitorId =
      req.auth?.sub ||
      (typeof req.headers['x-visitor-id'] === 'string' && req.headers['x-visitor-id'].slice(0, 64)) ||
      'anon-guest';

    const sizeProfile = {
      heightCm: Math.round(heightCm),
      weightKg: Math.round(weightKg),
      build,
      fitPreference,
      recommendedSize: result.recommendedSize,
      confidence: result.confidence,
      updatedAt: new Date().toISOString(),
    };

    const profile = store.saveVisitorSizeProfile(visitorId, sizeProfile);
    res.json({ sizeProfile, profile });
  });

  // Authentication
  app.get('/api/auth/bootstrap-status', (_req, res) => {
    const hasAdmin = store.hasAdminUser();
    res.json({
      adminClaimRequired: !hasAdmin && !ENV_ADMIN_PASSCODE,
      envPasscodeConfigured: Boolean(ENV_ADMIN_PASSCODE),
    });
  });

  app.post('/api/auth/admin-claim', (req, res) => {
    if (store.hasAdminUser() || ENV_ADMIN_PASSCODE) {
      res.status(403).json({ error: 'Admin access is already configured.' });
      return;
    }
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (name.length < 2 || !email.includes('@') || password.length < 8) {
      res.status(400).json({
        error: 'Provide a valid name, email, and password (at least 8 characters).',
      });
      return;
    }
    if (store.findUserByEmail(email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    const admin = store.createUser({
      name,
      email,
      phone: '01700000000',
      password,
      role: 'admin',
    });
    const token = signToken({ sub: admin.id, role: 'admin', email: admin.email });
    res.status(201).json({ token, user: store.sanitizeUser(admin) });
  });

  app.post('/api/auth/register', (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!email.includes('@') || email.length < 5) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!isValidBdPhone(phone)) {
      res.status(400).json({ error: 'Please enter a valid Bangladeshi mobile number (01XXXXXXXXX).' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }
    if (store.findUserByEmail(email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const user = store.createUser({ name, email, phone, password, role: 'customer' });
    const token = signToken({ sub: user.id, role: user.role, email: user.email });
    res.status(201).json({ token, user: store.sanitizeUser(user) });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';

    // Env admin passcode override
    if (ENV_ADMIN_PASSCODE && passcode) {
      const a = Buffer.from(passcode);
      const b = Buffer.from(ENV_ADMIN_PASSCODE);
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        const token = signToken({
          sub: 'env-admin',
          role: 'admin',
          email: 'admin@heavenone.bd',
        });
        res.json({
          token,
          user: {
            id: 'env-admin',
            name: 'HEAVEN ONE Admin',
            email: 'admin@heavenone.bd',
            phone: '01711000811',
            role: 'admin',
            createdAt: new Date().toISOString(),
          },
        });
        return;
      }
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = store.findUserByEmail(email);
    if (!user || !store.verifyPassword(user, password)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signToken({ sub: user.id, role: user.role, email: user.email });
    res.json({ token, user: store.sanitizeUser(user) });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    if (req.auth!.sub === 'env-admin') {
      res.json({
        user: {
          id: 'env-admin',
          name: 'HEAVEN ONE Admin',
          email: 'admin@heavenone.bd',
          phone: '01711000811',
          role: 'admin',
          createdAt: new Date().toISOString(),
        },
      });
      return;
    }
    const user = store.findUserById(req.auth!.sub);
    if (!user) {
      res.status(401).json({ error: 'Session expired.' });
      return;
    }
    res.json({ user: store.sanitizeUser(user) });
  });

  // Checkout & Orders
  app.post('/api/orders', (req: AuthedRequest, res) => {
    const customerName = typeof req.body?.customerName === 'string' ? req.body.customerName.trim() : '';
    const customerPhone = typeof req.body?.customerPhone === 'string' ? req.body.customerPhone.trim() : '';
    const customerEmail = typeof req.body?.customerEmail === 'string' ? req.body.customerEmail.trim() : undefined;
    const zone = req.body?.zone === 'outside' ? 'outside' : 'dhaka';
    const address = typeof req.body?.address === 'string' ? req.body.address.trim() : '';
    const city = typeof req.body?.city === 'string' ? req.body.city.trim() : '';
    const paymentMethod = req.body?.paymentMethod as PaymentMethod;
    const paymentSender = typeof req.body?.paymentSender === 'string' ? req.body.paymentSender.trim() : undefined;
    const paymentTrxId = typeof req.body?.paymentTrxId === 'string' ? req.body.paymentTrxId.trim() : undefined;
    const bankReference = typeof req.body?.bankReference === 'string' ? req.body.bankReference.trim() : undefined;
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];

    if (customerName.length < 2) {
      res.status(400).json({ error: 'Recipient name is required.' });
      return;
    }
    if (!isValidBdPhone(customerPhone)) {
      res.status(400).json({ error: 'Enter a valid Bangladeshi phone number (01XXXXXXXXX).' });
      return;
    }
    if (address.length < 6 || city.length < 2) {
      res.status(400).json({ error: 'Full delivery address and city are required.' });
      return;
    }
    if (!VALID_METHODS.includes(paymentMethod)) {
      res.status(400).json({ error: 'Select a valid payment method.' });
      return;
    }
    if (paymentMethod === 'bkash' || paymentMethod === 'nagad' || paymentMethod === 'upay') {
      if (!paymentSender || !isValidBdPhone(paymentSender)) {
        res.status(400).json({ error: `Enter the sender ${paymentMethod.toUpperCase()} number.` });
        return;
      }
      if (!paymentTrxId || paymentTrxId.length < 6) {
        res.status(400).json({ error: `Enter a valid ${paymentMethod.toUpperCase()} Transaction ID (TrxID).` });
        return;
      }
    }
    if (paymentMethod === 'bank' && (!bankReference || bankReference.length < 4)) {
      res.status(400).json({ error: 'Enter your Bank Transfer reference or slip ID.' });
      return;
    }

    const items: Array<{ productId: string; size: GarmentSize; quantity: number }> = [];
    for (const item of rawItems) {
      if (
        typeof item?.productId === 'string' &&
        VALID_SIZES.includes(item?.size) &&
        Number.isInteger(item?.quantity) &&
        item.quantity >= 1 &&
        item.quantity <= 20
      ) {
        items.push({ productId: item.productId, size: item.size, quantity: item.quantity });
      }
    }

    if (!items.length) {
      res.status(400).json({ error: 'Your bag has no valid items.' });
      return;
    }

    const result = store.createOrder({
      customerName,
      customerPhone,
      customerEmail,
      userId: req.auth?.sub,
      zone,
      address,
      city,
      paymentMethod,
      paymentSender,
      paymentTrxId,
      bankReference,
      items,
    });

    if (result.error) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.status(201).json({ order: result.order });
  });

  app.get('/api/orders/mine', requireAuth, (req: AuthedRequest, res) => {
    const orders = store.getOrdersForUser(req.auth!.sub, req.auth!.email);
    res.json({ orders });
  });

  // Admin Routes
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    res.json({
      analytics: store.getAnalytics(),
      orders: store.getOrders(),
      products: store.getProducts(),
    });
  });

  app.patch('/api/admin/inventory/:id', requireAdmin, (req, res) => {
    const { id } = req.params;
    const inventory = req.body?.inventory;
    const priceBdt = req.body?.priceBdt !== undefined ? Number(req.body.priceBdt) : undefined;
    if (!inventory || typeof inventory !== 'object') {
      res.status(400).json({ error: 'Inventory object is required.' });
      return;
    }
    const updated = store.updateProductInventory(id, inventory, priceBdt);
    if (!updated) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ product: updated });
  });

  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const subtitle =
      typeof req.body?.subtitle === 'string' && req.body.subtitle.trim()
        ? req.body.subtitle.trim()
        : '260 GSM Heavyweight Drop-Shoulder Cotton';
    const category: WashCategory = VALID_CATEGORIES.includes(req.body?.category)
      ? req.body.category
      : 'Acid Wash';
    const priceBdt = Number(req.body?.priceBdt);
    const gsm = Number(req.body?.gsm) || 260;
    const colorName = typeof req.body?.colorName === 'string' ? req.body.colorName.trim() : 'Obsidian';
    const colorHex =
      typeof req.body?.colorHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(req.body.colorHex)
        ? req.body.colorHex
        : '#222428';
    const frontPrintText =
      typeof req.body?.frontPrintText === 'string' && req.body.frontPrintText.trim()
        ? req.body.frontPrintText.trim().slice(0, 32)
        : 'HEAVEN ONE';
    const facebookPostUrl =
      typeof req.body?.facebookPostUrl === 'string' && isValidFacebookUrl(req.body.facebookPostUrl)
        ? req.body.facebookPostUrl
        : 'https://www.facebook.com/heaven1one/photos';
    const rawImage = typeof req.body?.image === 'string' ? req.body.image.trim() : '';
    const isSafeDataImage =
      rawImage.length <= 3_000_000 &&
      /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(rawImage);
    const imagePreset =
      rawImage.startsWith('/src/assets/images/') ||
      rawImage.startsWith('./src/assets/images/') ||
      rawImage.startsWith('/assets/aistudio/') ||
      rawImage.startsWith('./assets/aistudio/') ||
      isSafeDataImage
        ? rawImage
        : './src/assets/images/heaven_acid_obsidian_tee_1796047146189.jpg';

    if (name.length < 3) {
      res.status(400).json({ error: 'Product name must be at least 3 characters.' });
      return;
    }
    if (!Number.isFinite(priceBdt) || priceBdt < 300 || priceBdt > 25000) {
      res.status(400).json({ error: 'Price must be between ৳300 and ৳25,000.' });
      return;
    }

    const stockQty = Math.max(0, Math.min(200, Number(req.body?.initialStockPerSize) || 12));

    const newProduct: Product = {
      id: `h1-drop-${crypto.randomBytes(4).toString('hex')}`,
      sku: `H1-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${gsm}`,
      name,
      subtitle,
      category,
      priceBdt: Math.round(priceBdt),
      compareAtBdt: Math.round(priceBdt * 1.18),
      gsm: Math.max(180, Math.min(360, Math.round(gsm))),
      fabric: '100% Ring-Spun Combed Cotton',
      colorName,
      colorHex,
      acidWashIntensity: category === 'Acid Wash' ? 0.8 : 0.35,
      accentHex: '#f4f4f0',
      frontPrintText,
      backGraphicStyle:
        category === 'Calligraphy Series' ? 'calligraphy-seal' : 'geometric-crest',
      image: imagePreset,
      lookbookImage: imagePreset,
      facebookPostUrl,
      inventory: {
        S: stockQty,
        M: stockQty + 4,
        L: stockQty + 4,
        XL: stockQty,
        XXL: Math.max(2, Math.floor(stockQty / 2)),
      },
      soldCount: 0,
      featured: true,
      createdAt: new Date().toISOString(),
    };

    const created = store.addProduct(newProduct);
    res.status(201).json({ product: created });
  });

  app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const { id } = req.params;
    const status = req.body?.status as OrderStatus;
    if (!VALID_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    const updated = store.updateOrderStatus(id, status);
    if (!updated) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ order: updated });
  });

  // Serve Vite or built dist
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HEAVEN ONE storefront running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
