export type Category = {
  id: string;
  name: string;
  parentId?: string;
};

export type PriceVariantEntry = {
  price: number;
  compareAt?: number;
};

export type Product = {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  subcategoryId: string;
  price: number;
  compareAt?: number;
  hasPriceVariants?: boolean;
  priceVariants?: Record<string, PriceVariantEntry>;
  image: string;
  stock: Record<string, number>;
  sizeGuide?: {
    measurements: string[];
    rows: Record<string, Record<string, string>>;
  };
  isNew?: boolean;
  isFeatured?: boolean;
  active: boolean;
};

export type CartLine = {
  productId: string;
  size: string;
  quantity: number;
};

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled";

export type Customer = {
  name: string;
  phone: string;
  district: string;
  address: string;
};

export type OrderLine = {
  productId: string;
  name: string;
  image: string;
  size: string;
  quantity: number;
  unitPrice: number;
};

export type Order = {
  id: string;
  createdAt: string;
  customer: Customer;
  lines: OrderLine[];
  subtotal: number;
  discount?: number;
  shipping: number;
  total: number;
  paymentMethod: "Cash on Delivery";
  status: OrderStatus;
};

export type MidBannerSettings = {
  eyebrow: string;
  title: string;
  subtitle: string;
  image: string;
  link: string;
};

export type SocialPlatformKey =
  | "facebook"
  | "instagram"
  | "youtube"
  | "tiktok"
  | "whatsapp"
  | "linkedin"
  | "x";

export type SocialLinkItem = {
  key: SocialPlatformKey;
  label: string;
  enabled: boolean;
  url: string;
};

export type PolicyItemSettings = {
  id: "delivery-payment" | "return-refund" | "exchange";
  title: string;
  content: string;
};

export type StorefrontSettings = {
  announcementPrimary: string;
  announcementSecondary: string;
  brandMonogram: string;
  brandName: string;
  brandTagline: string;
  heroImage: string;
  heroEyebrow: string;
  heroHeadingLine1: string;
  heroHeadingEmphasis: string;
  heroHeadingLine2: string;
  heroDescription: string;
  heroCtaText: string;
  heroCtaLink: string;
  heroSeasonBadge: string;
  heroFootnoteLeft: string;
  heroFootnoteRight: string;
  heroSideLabel: string;
  categoriesEyebrow: string;
  categoriesTitlePrefix: string;
  categoriesTitleEmphasis: string;
  newArrivalEyebrow: string;
  newArrivalTitle: string;
  bestSellerEyebrow: string;
  bestSellerTitlePrefix: string;
  bestSellerTitleEmphasis: string;
  shopEyebrow: string;
  shopTitle: string;
  banner01: MidBannerSettings;
  banner02: MidBannerSettings;
  banner03: MidBannerSettings;
  footerDescription: string;
  footerHelpHeading: string;
  footerHelpLine1: string;
  footerHelpLine2: string;
  footerShopCategoryIds: string[];
  footerShowAllCategoriesLink: boolean;
  contactHeading: string;
  contactAddress: string;
  contactPhone: string;
  contactEmail: string;
  followUsHeading: string;
  socialLinks: SocialLinkItem[];
  policiesHeading: string;
  policies: PolicyItemSettings[];
  footerNoteEyebrow: string;
  footerNoteText: string;
  footerBottomLeft: string;
  footerBottomRight: string;
  brandLogoUrl?: string;
};
export type AccountEntryType = "income" | "expense";

export type AccountEntry = {
  id: string;
  entry_date: string;
  entry_type: AccountEntryType;
  category: string;
  amount: number;
  created_at: string;
};
