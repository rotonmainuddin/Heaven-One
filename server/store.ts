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

const WINTER_PRODUCTS: Product[] = [
  {
    id: 'h1-winter-01',
    sku: 'H1-WC-01',
    name: 'Just A Girl Ribbon Fleece Hoodie (Obsidian)',
    subtitle: '340 GSM Brushed Winter Fleece · Pink Bow Embroidery',
    category: 'Winter Collection',
    priceBdt: 1750,
    compareAtBdt: 2100,
    gsm: 340,
    fabric: '80% Combed Cotton / 20% Heavy Fleece',
    colorName: 'Jet Black',
    colorHex: '#121215',
    acidWashIntensity: 0.1,
    accentHex: '#f4b6c2',
    frontPrintText: "I'm literally just a girl",
    backGraphicStyle: 'minimal-monogram',
    image: '/assets/aistudio/image_0fd69e0b.png',
    lookbookImage: '/assets/aistudio/image_0fd69e0b.png',
    facebookPostUrl: 'https://www.facebook.com/heaven1one',
    inventory: { S: 14, M: 20, L: 18, XL: 10, XXL: 5 },
    soldCount: 44,
    featured: true,
    createdAt: '2026-11-29T09:00:00.000Z',
  },
  {
    id: 'h1-winter-02',
    sku: 'H1-WC-02',
    name: 'Blush Bow Minimalist Fleece Hoodie',
    subtitle: '340 GSM Soft Brushed Winter Cotton · Chest Bow Stitch',
    category: 'Winter Collection',
    priceBdt: 1690,
    compareAtBdt: 1990,
    gsm: 340,
    fabric: '80% Combed Cotton / 20% Heavy Fleece',
    colorName: 'Blush Pink',
    colorHex: '#f3cad4',
    acidWashIntensity: 0.05,
    accentHex: '#18181b',
    frontPrintText: 'Minimal Bow',
    backGraphicStyle: 'minimal-monogram',
    image: '/assets/aistudio/image_52936b42.png',
    lookbookImage: '/assets/aistudio/image_52936b42.png',
    facebookPostUrl: 'https://www.facebook.com/heaven1one',
    inventory: { S: 12, M: 19, L: 15, XL: 8, XXL: 4 },
    soldCount: 39,
    featured: true,
    createdAt: '2026-11-29T09:05:00.000Z',
  },
  {
    id: 'h1-winter-03',
    sku: 'H1-WC-03',
    name: 'Snow White Sketch Ribbon Hoodie',
    subtitle: '330 GSM Warm Fleece · Hand-Drawn Ribbon Crest',
    category: 'Winter Collection',
    priceBdt: 1690,
    compareAtBdt: 1990,
    gsm: 330,
    fabric: '80% Combed Cotton / 20% Heavy Fleece',
    colorName: 'Snow White',
    colorHex: '#f5f5f3',
    acidWashIntensity: 0.05,
    accentHex: '#18181b',
    frontPrintText: 'Sketch Ribbon',
    backGraphicStyle: 'minimal-monogram',
    image: '/assets/aistudio/image_3cadda55.png',
    lookbookImage: '/assets/aistudio/image_3cadda55.png',
    facebookPostUrl: 'https://www.facebook.com/heaven1one',
    inventory: { S: 15, M: 22, L: 17, XL: 9, XXL: 5 },
    soldCount: 31,
    featured: true,
    createdAt: '2026-11-29T09:10:00.000Z',
  },
  {
    id: 'h1-winter-04',
    sku: 'H1-WC-04',
    name: 'Vanilla Cream Bow Drop-Shoulder Hoodie',
    subtitle: '340 GSM Plush Winter Fleece · Contrast Bow Patch',
    category: 'Winter Collection',
    priceBdt: 1720,
    compareAtBdt: 2050,
    gsm: 340,
    fabric: '80% Combed Cotton / 20% Heavy Fleece',
    colorName: 'Cream Ivory',
    colorHex: '#f4ecd8',
    acidWashIntensity: 0.05,
    accentHex: '#18181b',
    frontPrintText: 'Cream Bow',
    backGraphicStyle: 'minimal-monogram',
    image: '/assets/aistudio/image_d40a0e44.png',
    lookbookImage: '/assets/aistudio/image_d40a0e44.png',
    facebookPostUrl: 'https://www.facebook.com/heaven1one',
    inventory: { S: 11, M: 18, L: 14, XL: 8, XXL: 4 },
    soldCount: 35,
    featured: true,
    createdAt: '2026-11-29T09:15:00.000Z',
  },
  {
    id: 'h1-winter-05',
    sku: 'H1-WC-05',
    name: 'No Talk Me Im Angy Corgi Hoodie (Rose)',
    subtitle: '340 GSM Cozy Fleece · Full Chest Graphic Print',
    category: 'Winter Collection',
    priceBdt: 1790,
    compareAtBdt: 2150,
    gsm: 340,
    fabric: '80% Combed Cotton / 20% Heavy Fleece',
    colorName: 'Rose Pastel',
    colorHex: '#f3b7c4',
    acidWashIntensity: 0.05,
    accentHex: '#d97706',
    frontPrintText: 'no talk me im angy',
    backGraphicStyle: 'geometric-crest',
    image: '/assets/aistudio/image_80b8058a.png',
    lookbookImage: '/assets/aistudio/image_80b8058a.png',
    facebookPostUrl: 'https://www.facebook.com/heaven1one',
    inventory: { S: 13, M: 21, L: 16, XL: 11, XXL: 6 },
    soldCount: 52,
    featured: true,
    createdAt: '2026-11-29T09:20:00.000Z',
  },
  {
    id: 'h1-winter-06',
    sku: 'H1-WC-06',
    name: 'Chibi Modest Winter Edition Hoodie',
    subtitle: '340 GSM Soft-Touch Fleece · Vivid DTF Character Print',
    category: 'Winter Collection',
    priceBdt: 1850,
    compareAtBdt: 2200,
    gsm: 340,
    fabric: '80% Combed Cotton / 20% Heavy Fleece',
    colorName: 'Petal Pink',
    colorHex: '#f7b2cd',
    acidWashIntensity: 0.05,
    accentHex: '#a16207',
    frontPrintText: 'Chibi Edition',
    backGraphicStyle: 'calligraphy-seal',
    image: '/assets/aistudio/image_da71f12c.png',
    lookbookImage: '/assets/aistudio/image_da71f12c.png',
    facebookPostUrl: 'https://www.facebook.com/heaven1one',
    inventory: { S: 10, M: 17, L: 15, XL: 9, XXL: 5 },
    soldCount: 47,
    featured: true,
    createdAt: '2026-11-29T09:25:00.000Z',
  },
  {
    id: 'h1-winter-07',
    sku: 'H1-WC-07',
    name: 'Peace Was Never An Option Goose Hoodie',
    subtitle: '350 GSM Street Fleece · Oversized Drop Cut',
    category: 'Winter Collection',
    priceBdt: 1790,
    compareAtBdt: 2150,
    gsm: 350,
    fabric: '80% Combed Cotton / 20% Heavy Fleece',
    colorName: 'Pitch Black',
    colorHex: '#151518',
    acidWashIntensity: 0.1,
    accentHex: '#f4f4f0',
    frontPrintText: 'Peace Goose',
    backGraphicStyle: 'dhaka-archive',
    image: '/assets/aistudio/image_4ae3726e.png',
    lookbookImage: '/assets/aistudio/image_4ae3726e.png',
    facebookPostUrl: 'https://www.facebook.com/heaven1one',
    inventory: { S: 14, M: 23, L: 20, XL: 12, XXL: 7 },
    soldCount: 61,
    featured: true,
    createdAt: '2026-11-29T09:30:00.000Z',
  },
  {
    id: 'h1-winter-08',
    sku: 'H1-WC-08',
    name: 'Death Note Gothic Monogram Hoodie',
    subtitle: '350 GSM Heavyweight Black Fleece · Puff Lettering',
    category: 'Winter Collection',
    priceBdt: 1890,
    compareAtBdt: 2290,
    gsm: 350,
    fabric: '80% Combed Cotton / 20% Heavy Fleece',
    colorName: 'Noir Black',
    colorHex: '#111114',
    acidWashIntensity: 0.15,
    accentHex: '#e4e4e7',
    frontPrintText: 'DEATH NOTE',
    backGraphicStyle: 'dhaka-archive',
    image: '/assets/aistudio/image_dd65c521.png',
    lookbookImage: '/assets/aistudio/image_dd65c521.png',
    facebookPostUrl: 'https://www.facebook.com/heaven1one',
    inventory: { S: 16, M: 24, L: 22, XL: 15, XXL: 8 },
    soldCount: 74,
    featured: true,
    createdAt: '2026-11-29T09:35:00.000Z',
  },
  {
    id: 'h1-winter-09',
    sku: 'H1-WC-09',
    name: 'Flower Daisy Stack Winter Hoodie',
    subtitle: '340 GSM Brushed Fleece · Vintage Pink Type & Bloom',
    category: 'Winter Collection',
    priceBdt: 1750,
    compareAtBdt: 2100,
    gsm: 340,
    fabric: '80% Combed Cotton / 20% Heavy Fleece',
    colorName: 'Charcoal Noir',
    colorHex: '#18181b',
    acidWashIntensity: 0.1,
    accentHex: '#f4a9c4',
    frontPrintText: 'FLOWER',
    backGraphicStyle: 'geometric-crest',
    image: '/assets/aistudio/image_dadae2cb.png',
    lookbookImage: '/assets/aistudio/image_dadae2cb.png',
    facebookPostUrl: 'https://www.facebook.com/heaven1one',
    inventory: { S: 12, M: 19, L: 16, XL: 10, XXL: 4 },
    soldCount: 41,
    featured: true,
    createdAt: '2026-11-29T09:40:00.000Z',
  },
  {
    id: 'h1-winter-10',
    sku: 'H1-WC-10',
    name: 'Meow Kitty Trio Fleece Hoodie (Blush)',
    subtitle: '340 GSM Soft Winter Fleece · High-Contrast Print',
    category: 'Winter Collection',
    priceBdt: 1690,
    compareAtBdt: 1990,
    gsm: 340,
    fabric: '80% Combed Cotton / 20% Heavy Fleece',
    colorName: 'Pastel Blush',
    colorHex: '#f5c7cf',
    acidWashIntensity: 0.05,
    accentHex: '#18181b',
    frontPrintText: 'MEOW',
    backGraphicStyle: 'minimal-monogram',
    image: '/assets/aistudio/image_e5f2ca40.png',
    lookbookImage: '/assets/aistudio/image_e5f2ca40.png',
    facebookPostUrl: 'https://www.facebook.com/heaven1one',
    inventory: { S: 13, M: 20, L: 17, XL: 9, XXL: 5 },
    soldCount: 36,
    featured: true,
    createdAt: '2026-11-29T09:45:00.000Z',
  },
  {
    id: 'h1-winter-11',
    sku: 'H1-WC-11',
    name: 'Keep Sleeping Panda Fleece Hoodie',
    subtitle: '350 GSM Warm Winter Fleece · Matte White Print',
    category: 'Winter Collection',
    priceBdt: 1790,
    compareAtBdt: 2150,
    gsm: 350,
    fabric: '80% Combed Cotton / 20% Heavy Fleece',
    colorName: 'Midnight Black',
    colorHex: '#141417',
    acidWashIntensity: 0.1,
    accentHex: '#f4f4f0',
    frontPrintText: 'Keep Sleeping',
    backGraphicStyle: 'dhaka-archive',
    image: '/assets/aistudio/image_47048407.png',
    lookbookImage: '/assets/aistudio/image_47048407.png',
    facebookPostUrl: 'https://www.facebook.com/heaven1one',
    inventory: { S: 11, M: 18, L: 19, XL: 11, XXL: 6 },
    soldCount: 49,
    featured: true,
    createdAt: '2026-11-29T09:50:00.000Z',
  },
  {
    id: 'h1-winter-12',
    sku: 'H1-WC-12',
    name: 'Panda Trio Pastel Winter Hoodie',
    subtitle: '340 GSM Plush Fleece · Bubble Outline Typography',
    category: 'Winter Collection',
    priceBdt: 1720,
    compareAtBdt: 2050,
    gsm: 340,
    fabric: '80% Combed Cotton / 20% Heavy Fleece',
    colorName: 'Baby Pink',
    colorHex: '#f6cad0',
    acidWashIntensity: 0.05,
    accentHex: '#ec8aa4',
    frontPrintText: 'PANDA',
    backGraphicStyle: 'minimal-monogram',
    image: '/assets/aistudio/image_f855617c.png',
    lookbookImage: '/assets/aistudio/image_f855617c.png',
    facebookPostUrl: 'https://www.facebook.com/heaven1one',
    inventory: { S: 14, M: 21, L: 16, XL: 10, XXL: 4 },
    soldCount: 38,
    featured: true,
    createdAt: '2026-11-29T09:55:00.000Z',
  },
  {
    id: 'h1-winter-13',
    sku: 'H1-WC-13',
    name: 'Bloom Daisy Typography Hoodie',
    subtitle: '340 GSM Brushed Cotton Fleece · Retro Block Graphic',
    category: 'Winter Collection',
    priceBdt: 1750,
    compareAtBdt: 2100,
    gsm: 340,
    fabric: '80% Combed Cotton / 20% Heavy Fleece',
    colorName: 'Matte Black',
    colorHex: '#161619',
    acidWashIntensity: 0.1,
    accentHex: '#e7c39c',
    frontPrintText: 'BLOOM',
    backGraphicStyle: 'geometric-crest',
    image: '/assets/aistudio/image_99c2bcc5.png',
    lookbookImage: '/assets/aistudio/image_99c2bcc5.png',
    facebookPostUrl: 'https://www.facebook.com/heaven1one',
    inventory: { S: 12, M: 19, L: 18, XL: 9, XXL: 5 },
    soldCount: 42,
    featured: true,
    createdAt: '2026-11-29T10:00:00.000Z',
  },
  {
    id: 'h1-winter-14',
    sku: 'H1-WC-14',
    name: 'Its Your Life Clock Graphic Hoodie (Emerald)',
    subtitle: '350 GSM Deep Emerald Winter Fleece · Minimal Line Art',
    category: 'Winter Collection',
    priceBdt: 1850,
    compareAtBdt: 2200,
    gsm: 350,
    fabric: '80% Combed Cotton / 20% Heavy Fleece',
    colorName: 'Forest Emerald',
    colorHex: '#0f4c3a',
    acidWashIntensity: 0.1,
    accentHex: '#a3e635',
    frontPrintText: 'Live It Your Way',
    backGraphicStyle: 'dhaka-archive',
    image: '/assets/aistudio/image_02a56f8c.png',
    lookbookImage: '/assets/aistudio/image_02a56f8c.png',
    facebookPostUrl: 'https://www.facebook.com/heaven1one',
    inventory: { S: 10, M: 18, L: 17, XL: 12, XXL: 6 },
    soldCount: 55,
    featured: true,
    createdAt: '2026-11-29T10:05:00.000Z',
  },
  {
    id: 'h1-winter-15',
    sku: 'H1-WC-15',
    name: 'No Talk Me Im Angy Corgi Hoodie (Black)',
    subtitle: '340 GSM Heavyweight Fleece · Classic Corgi Edition',
    category: 'Winter Collection',
    priceBdt: 1790,
    compareAtBdt: 2150,
    gsm: 340,
    fabric: '80% Combed Cotton / 20% Heavy Fleece',
    colorName: 'Obsidian Black',
    colorHex: '#151518',
    acidWashIntensity: 0.1,
    accentHex: '#fb923c',
    frontPrintText: 'no talk me im angy',
    backGraphicStyle: 'geometric-crest',
    image: '/assets/aistudio/image_663bdf72.png',
    lookbookImage: '/assets/aistudio/image_663bdf72.png',
    facebookPostUrl: 'https://www.facebook.com/heaven1one',
    inventory: { S: 15, M: 22, L: 19, XL: 11, XXL: 6 },
    soldCount: 58,
    featured: true,
    createdAt: '2026-11-29T10:10:00.000Z',
  },
  {
    id: 'h1-winter-16',
    sku: 'H1-WC-16',
    name: 'Meow Kitty Trio Fleece Hoodie (White)',
    subtitle: '340 GSM Cloud-White Fleece · Bold Ink Typography',
    category: 'Winter Collection',
    priceBdt: 1690,
    compareAtBdt: 1990,
    gsm: 340,
    fabric: '80% Combed Cotton / 20% Heavy Fleece',
    colorName: 'Pure White',
    colorHex: '#f8fafc',
    acidWashIntensity: 0.05,
    accentHex: '#18181b',
    frontPrintText: 'MEOW',
    backGraphicStyle: 'minimal-monogram',
    image: '/assets/aistudio/image_041e48bd.png',
    lookbookImage: '/assets/aistudio/image_041e48bd.png',
    facebookPostUrl: 'https://www.facebook.com/heaven1one',
    inventory: { S: 13, M: 19, L: 15, XL: 8, XXL: 4 },
    soldCount: 33,
    featured: true,
    createdAt: '2026-11-29T10:15:00.000Z',
  },
  {
    id: 'h1-winter-17',
    sku: 'H1-WC-17',
    name: 'Studying Blue Cat Book Hoodie',
    subtitle: '340 GSM Crisp White Fleece · Cute Reader Print',
    category: 'Winter Collection',
    priceBdt: 1720,
    compareAtBdt: 2050,
    gsm: 340,
    fabric: '80% Combed Cotton / 20% Heavy Fleece',
    colorName: 'Cloud White',
    colorHex: '#f4f4f5',
    acidWashIntensity: 0.05,
    accentHex: '#60a5fa',
    frontPrintText: 'STUDYING',
    backGraphicStyle: 'minimal-monogram',
    image: '/assets/aistudio/image_ec26df41.png',
    lookbookImage: '/assets/aistudio/image_ec26df41.png',
    facebookPostUrl: 'https://www.facebook.com/heaven1one',
    inventory: { S: 11, M: 16, L: 14, XL: 8, XXL: 4 },
    soldCount: 29,
    featured: true,
    createdAt: '2026-11-29T10:20:00.000Z',
  },
  {
    id: 'h1-winter-18',
    sku: 'H1-WC-18',
    name: 'Panda Trio Cloud-White Hoodie',
    subtitle: '340 GSM Plush Fleece · Pink Bubble Logo',
    category: 'Winter Collection',
    priceBdt: 1720,
    compareAtBdt: 2050,
    gsm: 340,
    fabric: '80% Combed Cotton / 20% Heavy Fleece',
    colorName: 'Optic White',
    colorHex: '#f8fafc',
    acidWashIntensity: 0.05,
    accentHex: '#f472b6',
    frontPrintText: 'PANDA',
    backGraphicStyle: 'minimal-monogram',
    image: '/assets/aistudio/image_cb278261.png',
    lookbookImage: '/assets/aistudio/image_cb278261.png',
    facebookPostUrl: 'https://www.facebook.com/heaven1one',
    inventory: { S: 12, M: 18, L: 15, XL: 9, XXL: 4 },
    soldCount: 34,
    featured: true,
    createdAt: '2026-11-29T10:25:00.000Z',
  },
  {
    id: 'h1-winter-19',
    sku: 'H1-WC-19',
    name: 'Minnie 1923 Varsity Pink Hoodie',
    subtitle: '340 GSM Brushed Fleece · Collegiate Bow Crest',
    category: 'Winter Collection',
    priceBdt: 1790,
    compareAtBdt: 2150,
    gsm: 340,
    fabric: '80% Combed Cotton / 20% Heavy Fleece',
    colorName: 'Soft Rose',
    colorHex: '#f3c5d0',
    acidWashIntensity: 0.05,
    accentHex: '#18181b',
    frontPrintText: 'MINNIE 1923',
    backGraphicStyle: 'geometric-crest',
    image: '/assets/aistudio/image_3ab9ce7d.png',
    lookbookImage: '/assets/aistudio/image_3ab9ce7d.png',
    facebookPostUrl: 'https://www.facebook.com/heaven1one',
    inventory: { S: 14, M: 21, L: 17, XL: 10, XXL: 5 },
    soldCount: 46,
    featured: true,
    createdAt: '2026-11-29T10:30:00.000Z',
  },
  {
    id: 'h1-winter-20',
    sku: 'H1-WC-20',
    name: 'Good Life Ever Daisy Puff Hoodie',
    subtitle: '340 GSM White Fleece · 3D Bubble Floral Graphic',
    category: 'Winter Collection',
    priceBdt: 1790,
    compareAtBdt: 2150,
    gsm: 340,
    fabric: '80% Combed Cotton / 20% Heavy Fleece',
    colorName: 'Crisp White',
    colorHex: '#f4f4f5',
    acidWashIntensity: 0.05,
    accentHex: '#fde047',
    frontPrintText: 'GOOD LIFE EVER',
    backGraphicStyle: 'geometric-crest',
    image: '/assets/aistudio/image_092cbeec.png',
    lookbookImage: '/assets/aistudio/image_092cbeec.png',
    facebookPostUrl: 'https://www.facebook.com/heaven1one',
    inventory: { S: 13, M: 20, L: 18, XL: 10, XXL: 5 },
    soldCount: 43,
    featured: true,
    createdAt: '2026-11-29T10:35:00.000Z',
  },
  {
    id: 'h1-winter-21',
    sku: 'H1-WC-21',
    name: 'Bunny K Lilac Bubble Fleece Hoodie',
    subtitle: '340 GSM Peach-Pink Fleece · Raised Graphic Print',
    category: 'Winter Collection',
    priceBdt: 1720,
    compareAtBdt: 2050,
    gsm: 340,
    fabric: '80% Combed Cotton / 20% Heavy Fleece',
    colorName: 'Peach Blush',
    colorHex: '#f8c3bd',
    acidWashIntensity: 0.05,
    accentHex: '#8b5cf6',
    frontPrintText: 'bunny k',
    backGraphicStyle: 'minimal-monogram',
    image: '/assets/aistudio/image_130468b7.png',
    lookbookImage: '/assets/aistudio/image_130468b7.png',
    facebookPostUrl: 'https://www.facebook.com/heaven1one',
    inventory: { S: 12, M: 17, L: 14, XL: 8, XXL: 4 },
    soldCount: 30,
    featured: true,
    createdAt: '2026-11-29T10:40:00.000Z',
  },
  {
    id: 'h1-winter-22',
    sku: 'H1-WC-22',
    name: 'Botanical Ribbon Watercolor Hoodie',
    subtitle: '340 GSM Ivory-White Fleece · Fine Art Bow Print',
    category: 'Winter Collection',
    priceBdt: 1750,
    compareAtBdt: 2100,
    gsm: 340,
    fabric: '80% Combed Cotton / 20% Heavy Fleece',
    colorName: 'Ivory White',
    colorHex: '#f5f5f4',
    acidWashIntensity: 0.05,
    accentHex: '#38bdf8',
    frontPrintText: 'Botanical Bow',
    backGraphicStyle: 'calligraphy-seal',
    image: '/assets/aistudio/image_13e414b2.png',
    lookbookImage: '/assets/aistudio/image_13e414b2.png',
    facebookPostUrl: 'https://www.facebook.com/heaven1one',
    inventory: { S: 11, M: 19, L: 16, XL: 9, XXL: 5 },
    soldCount: 37,
    featured: true,
    createdAt: '2026-11-29T10:45:00.000Z',
  },
  {
    id: 'h1-winter-23',
    sku: 'H1-WC-23',
    name: 'Purple Cap Finger-Heart Street Hoodie',
    subtitle: '350 GSM Black Winter Fleece · Studio Portrait Graphic',
    category: 'Winter Collection',
    priceBdt: 1890,
    compareAtBdt: 2290,
    gsm: 350,
    fabric: '80% Combed Cotton / 20% Heavy Fleece',
    colorName: 'Shadow Black',
    colorHex: '#131316',
    acidWashIntensity: 0.1,
    accentHex: '#c084fc',
    frontPrintText: 'Finger Heart',
    backGraphicStyle: 'dhaka-archive',
    image: '/assets/aistudio/image_a276050c.png',
    lookbookImage: '/assets/aistudio/image_a276050c.png',
    facebookPostUrl: 'https://www.facebook.com/heaven1one',
    inventory: { S: 15, M: 24, L: 20, XL: 13, XXL: 7 },
    soldCount: 64,
    featured: true,
    createdAt: '2026-11-29T10:50:00.000Z',
  },
];

const INITIAL_PRODUCTS: Product[] = [
  ...WINTER_PRODUCTS,
  {
    id: 'h1-obsidian-acid-01',
    sku: 'H1-AO-260',
    name: 'Obsidian Acid-Wash Drop Tee',
    subtitle: '260 GSM Mineral-Washed Combed Cotton',
    category: 'Acid Wash',
    priceBdt: 1450,
    compareAtBdt: 1750,
    gsm: 260,
    fabric: '100% Ring-Spun Combed Cotton',
    colorName: 'Obsidian Charcoal',
    colorHex: '#25262b',
    acidWashIntensity: 0.85,
    accentHex: '#f4f4f0',
    frontPrintText: 'HEAVEN ONE · DHAKA',
    backGraphicStyle: 'calligraphy-seal',
    image: '/src/assets/images/heaven_acid_obsidian_tee_1796047146189.jpg',
    lookbookImage: '/src/assets/images/heaven_model_lookbook_hero_1796047148868.jpg',
    facebookPostUrl: 'https://www.facebook.com/heaven1one/photos',
    inventory: { S: 14, M: 22, L: 18, XL: 11, XXL: 6 },
    soldCount: 84,
    featured: true,
    createdAt: '2026-11-12T10:00:00.000Z',
  },
  {
    id: 'h1-sand-calligraphy-02',
    sku: 'H1-CS-270',
    name: 'Al-Shaware Calligraphy Oversized Tee',
    subtitle: '270 GSM High-Density Puff & Discharge Print',
    category: 'Calligraphy Series',
    priceBdt: 1590,
    compareAtBdt: 1890,
    gsm: 270,
    fabric: '100% Enzyme-Washed Heavy Jersey',
    colorName: 'Dune Sand',
    colorHex: '#cbb38e',
    acidWashIntensity: 0.35,
    accentHex: '#151517',
    frontPrintText: 'هابن وان',
    backGraphicStyle: 'calligraphy-seal',
    image: '/src/assets/images/heaven_calligraphy_sand_tee_1796047147064.jpg',
    lookbookImage: '/src/assets/images/heaven_calligraphy_sand_tee_1796047147064.jpg',
    facebookPostUrl: 'https://www.facebook.com/heaven1one/photos',
    inventory: { S: 9, M: 15, L: 12, XL: 4, XXL: 3 },
    soldCount: 67,
    featured: true,
    createdAt: '2026-11-15T12:30:00.000Z',
  },
  {
    id: 'h1-olive-archive-03',
    sku: 'H1-OA-265',
    name: 'Faded Olive Puff-Crest Boxy Tee',
    subtitle: '265 GSM Rib-Collar Drop Shoulder Cut',
    category: 'Acid Wash',
    priceBdt: 1490,
    compareAtBdt: 1790,
    gsm: 265,
    fabric: '100% Bio-Polished Cotton Jersey',
    colorName: 'Olive Moss',
    colorHex: '#555844',
    acidWashIntensity: 0.65,
    accentHex: '#d9d8ce',
    frontPrintText: 'HEAVEN ONE ARCHIVE',
    backGraphicStyle: 'geometric-crest',
    image: '/src/assets/images/heaven_olive_heavy_tee_1796047147255.jpg',
    lookbookImage: '/src/assets/images/heaven_olive_heavy_tee_1796047147255.jpg',
    facebookPostUrl: 'https://www.facebook.com/heaven1one/photos',
    inventory: { S: 11, M: 19, L: 16, XL: 9, XXL: 5 },
    soldCount: 53,
    featured: true,
    createdAt: '2026-11-18T09:15:00.000Z',
  },
  {
    id: 'h1-crimson-wash-04',
    sku: 'H1-CW-255',
    name: 'Sun-Faded Crimson Studio Tee',
    subtitle: '255 GSM Garment-Dyed Vintage Wash',
    category: 'Heavyweight Solid',
    priceBdt: 1350,
    compareAtBdt: 1600,
    gsm: 255,
    fabric: '100% Garment-Dyed Combed Cotton',
    colorName: 'Vintage Crimson',
    colorHex: '#6c2b35',
    acidWashIntensity: 0.55,
    accentHex: '#f2e8e5',
    frontPrintText: 'ONE · EDITION 04',
    backGraphicStyle: 'minimal-monogram',
    image: '/src/assets/images/heaven_crimson_wash_tee_1796047147589.jpg',
    lookbookImage: '/src/assets/images/heaven_crimson_wash_tee_1796047147589.jpg',
    facebookPostUrl: 'https://www.facebook.com/heaven1one/photos',
    inventory: { S: 12, M: 17, L: 14, XL: 7, XXL: 4 },
    soldCount: 42,
    featured: true,
    createdAt: '2026-11-20T14:20:00.000Z',
  },
  {
    id: 'h1-dhaka-noir-05',
    sku: 'H1-DN-280',
    name: 'Dhaka Noir 280GSM Atelier Tee',
    subtitle: '280 GSM Ultra-Heavy Drop-Shoulder Silhouette',
    category: 'Calligraphy Series',
    priceBdt: 1650,
    compareAtBdt: 1950,
    gsm: 280,
    fabric: '100% Double-Knit Interlock Cotton',
    colorName: 'Midnight Noir',
    colorHex: '#151518',
    acidWashIntensity: 0.25,
    accentHex: '#d4af37',
    frontPrintText: 'HEAVEN ONE · 01',
    backGraphicStyle: 'dhaka-archive',
    image: '/src/assets/images/heaven_model_lookbook_hero_1796047148868.jpg',
    lookbookImage: '/src/assets/images/heaven_acid_obsidian_tee_1796047146189.jpg',
    facebookPostUrl: 'https://www.facebook.com/heaven1one/photos',
    inventory: { S: 7, M: 14, L: 20, XL: 8, XXL: 2 },
    soldCount: 91,
    featured: true,
    createdAt: '2026-11-22T16:45:00.000Z',
  },
  {
    id: 'h1-slate-stone-06',
    sku: 'H1-SS-250',
    name: 'Slate Mineral Heavy Drop Tee',
    subtitle: '250 GSM Raw Edge Collar & Wide Sleeve',
    category: 'Heavyweight Solid',
    priceBdt: 1290,
    compareAtBdt: 1550,
    gsm: 250,
    fabric: '100% Ring-Spun Combed Cotton',
    colorName: 'Slate Stone',
    colorHex: '#3f444c',
    acidWashIntensity: 0.72,
    accentHex: '#e6e4dc',
    frontPrintText: 'H1 // 2026',
    backGraphicStyle: 'minimal-monogram',
    image: '/src/assets/images/heaven_acid_obsidian_tee_1796047146189.jpg',
    lookbookImage: '/src/assets/images/heaven_olive_heavy_tee_1796047147255.jpg',
    facebookPostUrl: 'https://www.facebook.com/heaven1one/photos',
    inventory: { S: 16, M: 24, L: 19, XL: 13, XXL: 7 },
    soldCount: 38,
    featured: false,
    createdAt: '2026-11-24T11:00:00.000Z',
  },
];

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
