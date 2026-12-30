export type Lang = 'ar' | 'en';

export type PaletteId = 'fathalla' | 'modern' | 'warm';

export type ThemeId = 'default' | 'ramadan' | 'eid' | 'christmas';

export type SecurityStatus = 'verified' | 'review' | 'alert';

export type ScreenId =
  | 'welcome'
  | 'map'
  | 'calc'
  | 'notes'
  | 'meals'
  | 'scan'
  | 'frames'
  | 'ai'
  | 'loyalty'
  | 'admin';

export type AudioModeId = 'offers' | 'music' | 'bluetooth' | 'muted';

export type DietFilter = 'none' | 'lactose' | 'gluten' | 'sugar';

export type MealType = 'breakfast' | 'lunch' | 'dinner';

export interface ZoneShelfProduct {
  nameAr: string;
  nameEn: string;
  shelfAr: string;
  shelfEn: string;
  price: number;
}

export interface ZoneSubSection {
  nameAr: string;
  nameEn: string;
  itemsAr: string;
  itemsEn: string;
}

export interface StoreZone {
  id: string;
  order: number;
  floor: 1 | 2;
  nameAr: string;
  nameEn: string;
  wingAr: string;
  wingEn: string;
  metaAr: string;
  metaEn: string;
  descAr: string;
  descEn: string;
  keys: string[];
  popularAr: string[];
  popularEn: string[];
  col: number;
  row: number;
  trafficLevel: 'low' | 'medium' | 'high';
  fill: string;
  stroke: string;
  titleColor: string;
  subColor: string;
  rect: { x: number; y: number; width: number; height: number };
  routePath: string;
  wayPoint: { x: number; y: number; corridorX: number; corridorY: number };
  shelfProducts: ZoneShelfProduct[];
  subSections?: ZoneSubSection[];
}

export interface ProductItem {
  id: string;
  barcode: string;
  nameAr: string;
  nameEn: string;
  categoryAr: string;
  categoryEn: string;
  aisleOrder: number;
  price: number;
  image: string;
  imageFit?: 'cover' | 'contain';
  benefitsAr: string;
  benefitsEn: string;
  usageAr: string;
  usageEn: string;
  allergen: 'none' | 'lactose' | 'gluten';
  altAr: string;
  altEn: string;
  caloriesPerServing: string;
}

export interface MealOption {
  id: string;
  titleAr: string;
  titleEn: string;
  calories: number;
  prepMinutes: number;
  price: number;
  itemsAr: string;
  itemsEn: string;
  ingredientsKeys: string[];
  image?: string;
}

export interface CartItem {
  id: string;
  name: string;
  price: number;
  qty: number;
  source?: 'manual' | 'scan' | 'offer';
}

export interface NoteItem {
  id: string;
  text: string;
  done: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'bot';
  text: string;
  isError?: boolean;
}

export interface SponsorAd {
  id: string;
  brandAr: string;
  brandEn: string;
  productAr: string;
  productEn: string;
  taglineAr: string;
  taglineEn: string;
  aisleOrder: number;
  mapKey: string;
  price: number;
  oldPrice: number;
  image: string;
  imageFit?: 'cover' | 'contain';
}

export interface SilentAlert {
  id: string;
  cartId: string;
  aisle: string;
  reasonAr: string;
  reasonEn: string;
  itemCount: number;
  estimatedTotal: number;
  createdAt: string;
  status: 'pending' | 'review' | 'verified';
}

