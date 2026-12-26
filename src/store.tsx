import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { initialCategories, initialProducts } from "./data";
import type {
  CartLine,
  Category,
  Customer,
  Order,
  OrderStatus,
  PolicyItemSettings,
  PriceVariantEntry,
  Product,
  SocialLinkItem,
  StorefrontSettings,
} from "./types";
import { isSupabaseConfigured, supabase } from "./supabase";

export type TrackedOrder = {
  id: string;
  status: OrderStatus;
  total: number;
  createdAt: string;
  district: string;
  items: { name: string; size: string; quantity: number }[];
};

type StoreValue = {
  products: Product[];
  categories: Category[];
  cart: CartLine[];
  orders: Order[];
  storefrontSettings: StorefrontSettings;
  isConfigured: boolean;
  isLoading: boolean;
  loadError: string;
  adminUser: User | null;
  isAdmin: boolean;
  authLoading: boolean;
  authError: string;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  saveProduct: (product: Product) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  saveCategory: (category: Category) => Promise<void>;
  saveCategoryWithSubcategories: (
    category: Category,
    newSubcategoryNames: string[],
  ) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  saveStorefrontSettings: (next: StorefrontSettings) => Promise<void>;
  addToCart: (productId: string, size: string, quantity?: number) => boolean;
  setCartQuantity: (productId: string, size: string, quantity: number) => void;
  removeFromCart: (productId: string, size: string) => void;
  clearCart: () => void;
  placeOrder: (
    customer: Customer,
  ) => Promise<{ order?: Pick<Order, "id" | "total">; error?: string }>;
  setOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  trackOrder: (orderId: string) => Promise<TrackedOrder | null>;
  editOrder: (order: Order) => Promise<void>;
};

type CategoryRow = {
  id: string;
  name: string;
  parent_id: string | null;
  image?: string | null;
};
export type CategoryWithImage = Category & { image?: string };
type SizeGuideData = {
  measurements: string[];
  rows: Record<string, Record<string, string>>;
};
type ProductRow = {
  id: string;
  name: string;
  description: string;
  category_id: string;
  subcategory_id: string;
  price: number;
  compare_at: number | null;
  has_price_variants?: boolean | null;
  price_variants?: Record<string, PriceVariantEntry> | null;
  image: string;
  stock: Record<string, number>;
  size_guide?: SizeGuideData | null;
  is_new: boolean;
  is_featured: boolean;
  active: boolean;
};
type OrderItemRow = {
  product_id: string;
  name: string;
  image: string;
  size: string;
  quantity: number;
  unit_price: number;
};
type OrderRow = {
  id: string;
  created_at: string;
  customer_name: string;
  customer_phone: string;
  customer_district: string;
  customer_address: string;
  subtotal: number;
  discount?: number | null;
  shipping: number;
  total: number;
  payment_method: "Cash on Delivery";
  status: OrderStatus;
  order_items: OrderItemRow[];
};
type StorefrontSettingsRow = {
  id: string;
  settings: Partial<StorefrontSettings> | null;
};

const CART_KEY = "ms-cart-v1";
const STOREFRONT_SETTINGS_ROW_ID = "default";

export const DEFAULT_FOOTER_POLICIES: PolicyItemSettings[] = [
  {
    id: "delivery-payment",
    title: "Delivery & Payment Method Policy",
    content:
      "• ডেলিভারি চার্জ: Inside Dhaka ৳৮০, Outside Dhaka ৳১১০ এবং দেশের বাকি জেলায় ৳১৩০।\n• সাধারণত ঢাকা সিটিতে ১–২ কার্যদিবস এবং ঢাকার বাইরে ২–৪ কার্যদিবসের মধ্যে ডেলিভারি সম্পন্ন হয়।\n• পেমেন্ট মেথড: Cash on Delivery (পণ্য হাতে পেয়ে মূল্য পরিশোধ)। বিশেষ অর্ডারে শর্তসাপেক্ষে অ্যাডভান্স পেমেন্ট প্রযোজ্য হতে পারে।",
  },
  {
    id: "return-refund",
    title: "Return & Refund Policy",
    content:
      "• পণ্য হাতে পাওয়ার পর ত্রুটিপূর্ণ, ক্ষতিগ্রস্ত বা ভুল পণ্য পেলে ডেলিভারি ম্যানের সামনে বা ২৪ ঘণ্টার মধ্যে আমাদের সাথে যোগাযোগ করুন।\n• রিটার্নের ক্ষেত্রে পণ্য অব্যবহৃত, অক্ষত এবং মূল ট্যাগ ও প্যাকেজিংসহ থাকতে হবে।\n• স্টক বা প্রযোজ্য শর্ত অনুযায়ী রিফান্ড বা রিপ্লেসমেন্ট প্রক্রিয়া সম্পন্ন করা হয়।",
  },
  {
    id: "exchange",
    title: "Exchange Policy",
    content:
      "• সাইজ বা পছন্দের পরিবর্তনের জন্য পণ্য গ্রহণের ৩ কার্যদিবসের মধ্যে এক্সচেঞ্জের অনুরোধ করা যাবে।\n• এক্সচেঞ্জের জন্য নির্ধারিত সাইজ/পণ্য স্টকে থাকা সাপেক্ষে পরিবর্তন সুবিধা দেওয়া হয় এবং কুরিয়ার/ডেলিভারি চার্জ প্রযোজ্য হতে পারে।",
  },
];

export const DEFAULT_SOCIAL_LINKS: SocialLinkItem[] = [
  {
    key: "facebook",
    label: "Facebook",
    enabled: true,
    url: "https://facebook.com",
  },
  {
    key: "instagram",
    label: "Instagram",
    enabled: true,
    url: "https://instagram.com",
  },
  {
    key: "youtube",
    label: "YouTube",
    enabled: false,
    url: "https://youtube.com",
  },
  {
    key: "tiktok",
    label: "TikTok",
    enabled: false,
    url: "https://tiktok.com",
  },
  {
    key: "whatsapp",
    label: "WhatsApp",
    enabled: true,
    url: "https://wa.me/8801700000000",
  },
  {
    key: "linkedin",
    label: "LinkedIn",
    enabled: false,
    url: "https://linkedin.com",
  },
  { key: "x", label: "X", enabled: false, url: "https://x.com" },
];

export const DEFAULT_STOREFRONT_SETTINGS: StorefrontSettings = {
  announcementPrimary: "সারা দেশে ক্যাশ অন ডেলিভারি",
  announcementSecondary: "নতুন কালেকশন এখন লাইভ",
  brandMonogram: "MS",
  brandLogoUrl: "",
  brandName: "MEN'S SIGNATURE",
  brandTagline: "SIGNATURE LOOKS",
  heroImage: "",
  heroEyebrow: "NEW COLLECTION · DHAKA",
  heroHeadingLine1: "Signature Looks for",
  heroHeadingEmphasis: "Signature",
  heroHeadingLine2: "Men.",
  heroDescription:
    "পরিচ্ছন্ন কাট, আরামদায়ক ফ্যাব্রিক এবং প্রতিদিনের মানানসই স্টাইল—সহজ অর্ডারে সরাসরি আপনার দরজায়।",
  heroCtaText: "কালেকশন দেখুন",
  heroCtaLink: "#shop",
  heroSeasonBadge: "SEASON 2026",
  heroFootnoteLeft: "Cash on Delivery",
  heroFootnoteRight: "All Bangladesh",
  heroSideLabel: "MEN'S SIGNATURE",
  categoriesEyebrow: "COLLECTIONS",
  categoriesTitlePrefix: "ক্যাটাগরি",
  categoriesTitleEmphasis: "অনুযায়ী",
  newArrivalEyebrow: "JUST ARRIVED",
  newArrivalTitle: "নতুন কালেকশন",
  bestSellerEyebrow: "MOST LOVED",
  bestSellerTitlePrefix: "বেস্ট",
  bestSellerTitleEmphasis: "সেলার",
  shopEyebrow: "FULL CATALOG",
  shopTitle: "সব পণ্য",
  banner01: {
    eyebrow: "SEASONAL EDIT",
    title: "প্রতিদিনের সিগনেচার ফিট",
    subtitle: "নতুন আসা পোশাক ও কালেকশন দেখুন।",
    image: "",
    link: "#new-arrival",
  },
  banner02: {
    eyebrow: "CURATED PICKS",
    title: "গ্রাহকদের পছন্দের শীর্ষ কালেকশন",
    subtitle: "সবচেয়ে বেশি অর্ডার হওয়া পণ্যগুলো বেছে নিন।",
    image: "",
    link: "#best-seller",
  },
  banner03: {
    eyebrow: "ALL OVER BANGLADESH",
    title: "সহজ অর্ডার ও ক্যাশ অন ডেলিভারি",
    subtitle: "পছন্দের সাইজ ও পরিমাণ বেছে সরাসরি অর্ডার করুন।",
    image: "",
    link: "#shop",
  },
  footerDescription:
    "Signature Looks for Signature Men — পরিচ্ছন্ন স্টাইল, নির্ভরযোগ্য মান ও সহজ ক্যাশ অন ডেলিভারি।",
  footerHelpHeading: "HELP",
  footerHelpLine1: "Inside Dhaka ৳৮০ · Outside Dhaka ৳১১০ · বাকি জেলা ৳১৩০",
  footerHelpLine2: "পণ্য হাতে পেয়ে পেমেন্ট করুন।",
  footerShopCategoryIds: [],
  footerShowAllCategoriesLink: true,
  contactHeading: "CONTACT",
  contactAddress: "",
  contactPhone: "+880 1700-000000",
  contactEmail: "support@menssignature.com",
  followUsHeading: "FOLLOW US",
  socialLinks: DEFAULT_SOCIAL_LINKS,
  policiesHeading: "POLICIES",
  policies: DEFAULT_FOOTER_POLICIES,
  footerNoteEyebrow: "PROMISE",
  footerNoteText: "মানসম্মত ফ্যাব্রিক ও স্বচ্ছ ডেলিভারি সেবা।",
  footerBottomLeft: "© 2026 Men's Signature",
  footerBottomRight: "All rights reserved",
};

function normalizeStorefrontSettings(
  raw: Partial<StorefrontSettings> | null | undefined,
): StorefrontSettings {
  const normalizedSocials = DEFAULT_SOCIAL_LINKS.map((def) => {
    const found = Array.isArray(raw?.socialLinks)
      ? raw.socialLinks.find((item) => item?.key === def.key)
      : undefined;
    return {
      ...def,
      enabled:
        typeof found?.enabled === "boolean" ? found.enabled : def.enabled,
      url: typeof found?.url === "string" ? found.url : def.url,
    };
  });

  const normalizedPolicies = DEFAULT_FOOTER_POLICIES.map((def) => {
    const found = Array.isArray(raw?.policies)
      ? raw.policies.find((item) => item?.id === def.id)
      : undefined;
    return {
      ...def,
      title:
        typeof found?.title === "string" && found.title.trim()
          ? found.title
          : def.title,
      content:
        typeof found?.content === "string" && found.content.trim()
          ? found.content
          : def.content,
    };
  });

  const footerShopCategoryIds = Array.isArray(raw?.footerShopCategoryIds)
    ? Array.from(
        new Set(
          raw.footerShopCategoryIds.filter(
            (id): id is string =>
              typeof id === "string" && id.trim().length > 0,
          ),
        ),
      )
    : DEFAULT_STOREFRONT_SETTINGS.footerShopCategoryIds;

  return {
    ...DEFAULT_STOREFRONT_SETTINGS,
    brandLogoUrl:
      typeof raw?.brandLogoUrl === "string"
        ? raw.brandLogoUrl
        : DEFAULT_STOREFRONT_SETTINGS.brandLogoUrl,
    ...(raw ?? {}),
    banner01: {
      ...DEFAULT_STOREFRONT_SETTINGS.banner01,
      ...(raw?.banner01 ?? {}),
    },
    banner02: {
      ...DEFAULT_STOREFRONT_SETTINGS.banner02,
      ...(raw?.banner02 ?? {}),
    },
    banner03: {
      ...DEFAULT_STOREFRONT_SETTINGS.banner03,
      ...(raw?.banner03 ?? {}),
    },
    footerShopCategoryIds,
    footerShowAllCategoriesLink:
      typeof raw?.footerShowAllCategoriesLink === "boolean"
        ? raw.footerShowAllCategoriesLink
        : DEFAULT_STOREFRONT_SETTINGS.footerShowAllCategoriesLink,
    contactHeading:
      typeof raw?.contactHeading === "string" && raw.contactHeading.trim()
        ? raw.contactHeading
        : DEFAULT_STOREFRONT_SETTINGS.contactHeading,
    contactAddress:
      typeof raw?.contactAddress === "string" ? raw.contactAddress : "",
    contactPhone:
      typeof raw?.contactPhone === "string"
        ? raw.contactPhone
        : DEFAULT_STOREFRONT_SETTINGS.contactPhone,
    contactEmail:
      typeof raw?.contactEmail === "string"
        ? raw.contactEmail
        : DEFAULT_STOREFRONT_SETTINGS.contactEmail,
    followUsHeading:
      typeof raw?.followUsHeading === "string" && raw.followUsHeading.trim()
        ? raw.followUsHeading
        : DEFAULT_STOREFRONT_SETTINGS.followUsHeading,
    socialLinks: normalizedSocials,
    policiesHeading:
      typeof raw?.policiesHeading === "string" && raw.policiesHeading.trim()
        ? raw.policiesHeading
        : DEFAULT_STOREFRONT_SETTINGS.policiesHeading,
    policies: normalizedPolicies,
  };
}

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "অনুরোধটি সম্পন্ন করা যায়নি।";

function readCart(): CartLine[] {
  try {
    const raw = localStorage.getItem(CART_KEY);
    return raw ? (JSON.parse(raw) as CartLine[]) : [];
  } catch {
    return [];
  }
}

export function getProductPriceForSize(
  product: Pick<
    Product,
    "price" | "compareAt" | "hasPriceVariants" | "priceVariants"
  >,
  size?: string,
): { price: number; compareAt?: number } {
  if (product.hasPriceVariants && product.priceVariants && size) {
    const variant = product.priceVariants[size];
    if (variant && Number(variant.price) > 0) {
      return {
        price: Number(variant.price),
        compareAt:
          variant.compareAt !== undefined &&
          Number(variant.compareAt) > Number(variant.price)
            ? Number(variant.compareAt)
            : undefined,
      };
    }
  }
  return {
    price: Number(product.price),
    compareAt:
      product.compareAt !== undefined &&
      Number(product.compareAt) > Number(product.price)
        ? Number(product.compareAt)
        : undefined,
  };
}

function mapProduct(row: ProductRow): Product {
  const hasVariants = Boolean(
    row.has_price_variants ||
    (row.price_variants && Object.keys(row.price_variants).length > 0),
  );
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    categoryId: row.category_id,
    subcategoryId: row.subcategory_id,
    price: Number(row.price),
    compareAt: row.compare_at == null ? undefined : Number(row.compare_at),
    hasPriceVariants: hasVariants,
    priceVariants: hasVariants ? (row.price_variants ?? undefined) : undefined,
    image: row.image,
    stock: row.stock ?? {},
    sizeGuide: row.size_guide ?? undefined,
    isNew: row.is_new,
    isFeatured: row.is_featured,
    active: row.active,
  };
}

function mapOrder(row: OrderRow): Order {
  return {
    id: row.id,
    createdAt: row.created_at,
    customer: {
      name: row.customer_name,
      phone: row.customer_phone,
      district: row.customer_district,
      address: row.customer_address,
    },
    lines: (row.order_items ?? []).map((line) => ({
      productId: line.product_id,
      name: line.name,
      image: line.image,
      size: line.size,
      quantity: Number(line.quantity),
      unitPrice: Number(line.unit_price),
    })),
    subtotal: Number(row.subtotal),
    discount: Number(row.discount ?? 0),
    shipping: Number(row.shipping),
    total: Number(row.total),
    paymentMethod: row.payment_method,
    status: row.status,
  };
}

function makeSlugId(base: string, seed: string): string {
  const clean = base
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${clean || "sub"}-${seed}`;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>(
    isSupabaseConfigured ? [] : initialProducts,
  );
  const [categories, setCategories] = useState<Category[]>(
    isSupabaseConfigured ? [] : initialCategories,
  );
  const [cart, setCart] = useState<CartLine[]>(readCart);
  const [orders, setOrders] = useState<Order[]>([]);
  const [storefrontSettings, setStorefrontSettings] =
    useState<StorefrontSettings>(DEFAULT_STOREFRONT_SETTINGS);
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured);
  const [loadError, setLoadError] = useState("");
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [authError, setAuthError] = useState("");
  const authRevision = useRef(0);
  const adminCheckRef = useRef<{
    userId: string;
    promise: Promise<boolean>;
  } | null>(null);
  const catalogRequestRef = useRef<Promise<void> | null>(null);
  const ordersRequestRef = useRef<Promise<void> | null>(null);

  const refreshCatalog = useCallback(async () => {
    if (!supabase) return;
    if (catalogRequestRef.current) return catalogRequestRef.current;
    const request = (async () => {
      setLoadError("");
      const [categoryResult, productResult, settingsResult] = await Promise.all(
        [
          supabase.from("categories").select("*").order("name"),
          supabase
            .from("products")
            .select(
              "id,name,description,category_id,subcategory_id,price,compare_at,has_price_variants,price_variants,image,stock,size_guide,is_new,is_featured,active",
            )
            .order("created_at", { ascending: false }),
          supabase
            .from("storefront_settings")
            .select("id,settings")
            .eq("id", STOREFRONT_SETTINGS_ROW_ID)
            .maybeSingle(),
        ],
      );
      if (categoryResult.error) throw categoryResult.error;
      if (productResult.error) throw productResult.error;
      if (settingsResult.error) throw settingsResult.error;

      setCategories(
        ((categoryResult.data ?? []) as CategoryRow[]).map((row) => ({
          id: row.id,
          name: row.name,
          ...(row.image ? { image: row.image } : {}),
          ...(row.parent_id ? { parentId: row.parent_id } : {}),
        })),
      );
      setProducts(((productResult.data ?? []) as ProductRow[]).map(mapProduct));

      const settingsRow = settingsResult.data as StorefrontSettingsRow | null;
      setStorefrontSettings(
        settingsRow?.settings
          ? normalizeStorefrontSettings(settingsRow.settings)
          : DEFAULT_STOREFRONT_SETTINGS,
      );
    })();
    catalogRequestRef.current = request;
    try {
      await request;
    } finally {
      if (catalogRequestRef.current === request)
        catalogRequestRef.current = null;
    }
  }, []);

  const refreshOrders = useCallback(async () => {
    if (!supabase) return;
    if (ordersRequestRef.current) return ordersRequestRef.current;
    const request = (async () => {
      const { data, error } = await supabase
        .from("orders")
        .select(
          "id,created_at,customer_name,customer_phone,customer_district,customer_address,subtotal,discount,shipping,total,payment_method,status,order_items(product_id,name,image,size,quantity,unit_price)",
        )
        .order("created_at", { ascending: false });
      if (error) throw error;
      setOrders(((data ?? []) as unknown as OrderRow[]).map(mapOrder));
    })();
    ordersRequestRef.current = request;
    try {
      await request;
    } finally {
      if (ordersRequestRef.current === request) ordersRequestRef.current = null;
    }
  }, []);

  const verifyAdmin = useCallback(async (user: User | null) => {
    if (!user || !supabase) {
      ++authRevision.current;
      adminCheckRef.current = null;
      setAdminUser(null);
      setAuthError("");
      setIsAdmin(false);
      setOrders([]);
      setAuthLoading(false);
      return false;
    }
    if (adminCheckRef.current?.userId === user.id)
      return adminCheckRef.current.promise;
    const revision = ++authRevision.current;
    setAdminUser(user);
    setAuthError("");
    setAuthLoading(true);
    const check = (async () => {
      const { data, error } = await supabase.rpc("is_current_user_admin");
      if (revision !== authRevision.current) return false;
      if (error) {
        setIsAdmin(false);
        setAuthError(
          "অ্যাডমিন অনুমতি যাচাই করা যায়নি। Supabase migration ও admin UID যাচাই করুন।",
        );
        setAuthLoading(false);
        return false;
      }
      const allowed = data === true;
      setIsAdmin(allowed);
      setAuthLoading(false);
      if (!allowed) setOrders([]);
      return allowed;
    })();
    adminCheckRef.current = { userId: user.id, promise: check };
    try {
      return await check;
    } finally {
      if (adminCheckRef.current?.promise === check)
        adminCheckRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setIsLoading(false);
      setAuthLoading(false);
      return;
    }
    let alive = true;
    void refreshCatalog()
      .catch((error: unknown) => {
        if (alive)
          setLoadError(
            "Supabase থেকে ডেটা লোড হয়নি। project URL, publishable key ও SQL migration যাচাই করুন।",
          );
        console.error("Store catalog load failed:", errorText(error));
      })
      .finally(() => {
        if (alive) setIsLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session: Session | null) => {
      setTimeout(() => {
        if (alive) void verifyAdmin(session?.user ?? null);
      }, 0);
    });
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!alive) return;
      if (error)
        setAuthError("Admin login session যাচাই করা যায়নি। আবার লগইন করুন।");
      void verifyAdmin(data.session?.user ?? null);
    });
    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, [refreshCatalog, verifyAdmin]);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    if (!isAdmin || !supabase) {
      setOrders([]);
      return;
    }
    let alive = true;
    void refreshOrders().catch((error: unknown) => {
      if (alive)
        setLoadError(
          "অর্ডার লোড হয়নি। Supabase RLS ও admin অনুমতি যাচাই করুন।",
        );
      console.error("Admin order load failed:", errorText(error));
    });
    return () => {
      alive = false;
    };
  }, [isAdmin, refreshOrders]);

  const value = useMemo<StoreValue>(
    () => ({
      products,
      categories,
      cart,
      orders,
      storefrontSettings,
      isConfigured: isSupabaseConfigured,
      isLoading,
      loadError,
      adminUser,
      isAdmin,
      authLoading,
      authError,
      signIn: async (email, password) => {
        if (!supabase) throw new Error("Supabase project সেটআপ করা হয়নি।");
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error || !data.user)
          throw new Error("ইমেইল বা পাসওয়ার্ড সঠিক নয়।");
        const allowed = await verifyAdmin(data.user);
        if (!allowed) {
          await supabase.auth.signOut();
          throw new Error("এই account-এ অ্যাডমিন অনুমতি নেই।");
        }
        setAuthError("");
        setAuthLoading(false);
      },
      signOut: async () => {
        if (!supabase) return;
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
        await verifyAdmin(null);
      },
      saveProduct: async (product) => {
        if (!supabase || !isAdmin)
          throw new Error("শুধু অনুমোদিত অ্যাডমিন পণ্য বদলাতে পারবেন।");
        const hasVariants = Boolean(
          product.hasPriceVariants &&
          product.priceVariants &&
          Object.keys(product.priceVariants).length > 0,
        );
        const previousImage = products.find(
          (item) => item.id === product.id,
        )?.image;
        const { error } = await supabase.from("products").upsert(
          {
            id: product.id,
            name: product.name,
            description: product.description,
            category_id: product.categoryId,
            subcategory_id: product.subcategoryId,
            price: product.price,
            compare_at: product.compareAt ?? null,
            has_price_variants: hasVariants,
            price_variants: hasVariants ? product.priceVariants : null,
            image: product.image,
            stock: product.stock,
            size_guide: product.sizeGuide ?? null,
            is_new: Boolean(product.isNew),
            is_featured: Boolean(product.isFeatured),
            active: product.active,
          },
          { onConflict: "id" },
        );
        if (error) throw error;
        if (previousImage && previousImage !== product.image) {
          await removeUnusedStoreImages([previousImage]);
        }
        await refreshCatalog();
      },
      deleteProduct: async (id) => {
        if (!supabase || !isAdmin)
          throw new Error("শুধু অনুমোদিত অ্যাডমিন পণ্য মুছতে পারবেন।");
        const { error } = await supabase.from("products").delete().eq("id", id);
        if (error) throw error;
        setCart((current) => current.filter((line) => line.productId !== id));
        await refreshCatalog();
      },
      saveCategory: async (category) => {
        if (!supabase || !isAdmin)
          throw new Error("শুধু অনুমোদিত অ্যাডমিন category বদলাতে পারবেন।");
        const previousImage = (
          categories.find((item) => item.id === category.id) as
            | CategoryWithImage
            | undefined
        )?.image;
        const { image } = category as CategoryWithImage;
        const { error } = await supabase.from("categories").upsert(
          {
            id: category.id,
            name: category.name,
            parent_id: category.parentId ?? null,
            ...(image !== undefined ? { image: image || null } : {}),
          },
          { onConflict: "id" },
        );
        if (error) throw error;
        if (previousImage && image !== undefined && previousImage !== image) {
          await removeUnusedStoreImages([previousImage]);
        }
        await refreshCatalog();
      },
      saveCategoryWithSubcategories: async (category, newSubcategoryNames) => {
        if (!supabase || !isAdmin)
          throw new Error("শুধু অনুমোদিত অ্যাডমিন category বদলাতে পারবেন।");
        const previousImage = (
          categories.find((item) => item.id === category.id) as
            | CategoryWithImage
            | undefined
        )?.image;
        const { image } = category as CategoryWithImage;
        const { error } = await supabase.from("categories").upsert(
          {
            id: category.id,
            name: category.name,
            parent_id: category.parentId ?? null,
            ...(image !== undefined ? { image: image || null } : {}),
          },
          { onConflict: "id" },
        );
        if (error) throw error;
        if (previousImage && image !== undefined && previousImage !== image) {
          await removeUnusedStoreImages([previousImage]);
        }

        const cleanSubs = newSubcategoryNames
          .map((item) => item.trim())
          .filter(Boolean);
        if (!category.parentId && cleanSubs.length > 0) {
          const baseSeed = Date.now().toString().slice(-5);
          const subRows = cleanSubs.map((subName, idx) => ({
            id: makeSlugId(`${category.id}-${subName}`, `${baseSeed}${idx}`),
            name: subName,
            parent_id: category.id,
          }));
          const { error: subError } = await supabase
            .from("categories")
            .upsert(subRows, { onConflict: "id" });
          if (subError) throw subError;
        }

        await refreshCatalog();
      },
      deleteCategory: async (id) => {
        if (!supabase || !isAdmin)
          throw new Error("শুধু অনুমোদিত অ্যাডমিন category মুছতে পারবেন।");
        const { error } = await supabase
          .from("categories")
          .delete()
          .eq("id", id);
        if (error) throw error;
        await refreshCatalog();
      },
      saveStorefrontSettings: async (next) => {
        if (!supabase || !isAdmin)
          throw new Error(
            "শুধু অনুমোদিত অ্যাডমিন স্টোরফ্রন্ট সেটিংস বদলাতে পারবেন।",
          );
        const normalized = normalizeStorefrontSettings(next);
        const { error } = await supabase.from("storefront_settings").upsert(
          {
            id: STOREFRONT_SETTINGS_ROW_ID,
            settings: normalized,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "id" },
        );
        if (error) throw error;
        const imagesOf = (settings: StorefrontSettings) =>
          [
            settings.heroImage,
            settings.banner01?.image,
            settings.banner02?.image,
            settings.banner03?.image,
          ].filter((url): url is string => Boolean(url));
        const kept = new Set(imagesOf(normalized));
        await removeUnusedStoreImages(
          imagesOf(storefrontSettings).filter((url) => !kept.has(url)),
        );
        await refreshCatalog();
      },
      addToCart: (productId, size, quantity = 1) => {
        const product = products.find((item) => item.id === productId);
        const available = product?.stock[size] ?? 0;
        const requestedQty = Math.max(1, Math.floor(quantity));
        if (!product || !product.active || available < 1) return false;
        const existing = cart.find(
          (line) => line.productId === productId && line.size === size,
        );
        const currentQty = existing ? existing.quantity : 0;
        if (currentQty + requestedQty > available) return false;
        const nextQty = currentQty + requestedQty;
        setCart((current) => {
          const found = current.find(
            (line) => line.productId === productId && line.size === size,
          );
          return found
            ? current.map((line) =>
                line.productId === productId && line.size === size
                  ? { ...line, quantity: nextQty }
                  : line,
              )
            : [...current, { productId, size, quantity: nextQty }];
        });
        return true;
      },
      setCartQuantity: (productId, size, quantity) => {
        const product = products.find((item) => item.id === productId);
        const nextQuantity = Math.min(quantity, product?.stock[size] ?? 0);
        if (nextQuantity <= 0) {
          setCart((current) =>
            current.filter(
              (line) => !(line.productId === productId && line.size === size),
            ),
          );
          return;
        }
        setCart((current) =>
          current.map((line) =>
            line.productId === productId && line.size === size
              ? { ...line, quantity: nextQuantity }
              : line,
          ),
        );
      },
      removeFromCart: (productId, size) =>
        setCart((current) =>
          current.filter(
            (line) => !(line.productId === productId && line.size === size),
          ),
        ),
      clearCart: () => setCart([]),
      placeOrder: async (customer) => {
        if (!supabase)
          return {
            error:
              "স্টোরের অর্ডার ব্যবস্থা এখনো সংযুক্ত হয়নি। পরে আবার চেষ্টা করুন।",
          };
        if (!cart.length) return { error: "কার্টে পণ্য নেই।" };
        const { data, error } = await supabase.rpc("place_cod_order", {
          p_customer: {
            name: customer.name,
            phone: customer.phone,
            district: customer.district,
            address: customer.address,
          },
          p_items: cart.map((line) => {
            const product = products.find((item) => item.id === line.productId);
            const unitPrice = product
              ? getProductPriceForSize(product, line.size).price
              : 0;
            return {
              product_id: line.productId,
              size: line.size,
              quantity: line.quantity,
              expected_price: unitPrice,
            };
          }),
        });
        if (error) {
          console.error("COD order rejected:", errorText(error));
          await refreshCatalog().catch(() => undefined);
          if (error.message.includes("পণ্যের দাম বদলে গেছে")) {
            return {
              error: "পণ্যের দাম বদলে গেছে। নতুন দাম দেখে আবার অর্ডার দিন।",
            };
          }
          return {
            error:
              "দাম, স্টক বা ঠিকানা বদলে গেছে। আপডেট হওয়া তথ্য দেখে আবার চেষ্টা করুন।",
          };
        }
        const receipt = data as { id?: string; total?: number } | null;
        if (!receipt?.id || typeof receipt.total !== "number")
          return { error: "অর্ডারের রসিদ পাওয়া যায়নি। স্টোরে যোগাযোগ করুন।" };
        setCart([]);
        await refreshCatalog().catch(() =>
          setLoadError(
            "অর্ডার সম্পন্ন হয়েছে, তবে স্টকের তথ্য পুনরায় লোড হয়নি। পেজ refresh করুন।",
          ),
        );
        return { order: { id: receipt.id, total: receipt.total } };
      },
      setOrderStatus: async (orderId, status) => {
        if (!supabase || !isAdmin)
          throw new Error("শুধু অনুমোদিত অ্যাডমিন অর্ডার বদলাতে পারবেন।");
        const { error } = await supabase.rpc("admin_set_order_status", {
          p_order_id: orderId,
          p_status: status,
        });
        if (error) throw error;
        await Promise.all([refreshCatalog(), refreshOrders()]);
      },
      editOrder: async (order) => {
        if (!supabase || !isAdmin)
          throw new Error("শুধু অনুমোদিত অ্যাডমিন অর্ডার বদলাতে পারবেন।");
        const { error } = await supabase.rpc("admin_edit_order_v2", {
          p_order_id: order.id,
          p_customer: {
            name: order.customer.name,
            phone: order.customer.phone,
            district: order.customer.district,
            address: order.customer.address,
          },
          p_items: order.lines.map((line) => ({
            product_id: line.productId,
            name: line.name,
            image: line.image,
            size: line.size,
            quantity: line.quantity,
            unit_price: line.unitPrice,
          })),
          p_subtotal: order.subtotal,
          p_discount: Math.max(0, Number(order.discount ?? 0)),
          p_shipping: order.shipping,
          p_total: order.total,
        });
        if (error) throw error;
        await Promise.all([refreshCatalog(), refreshOrders()]);
      },
      trackOrder: async (orderId) => {
        if (!supabase) return null;
        const cleanId = orderId.trim();
        if (!cleanId) return null;
        const { data, error } = await supabase.rpc("track_cod_order", {
          p_order_id: cleanId,
        });
        if (error) throw error;
        return (data as TrackedOrder | null) ?? null;
      },
    }),
    [
      products,
      categories,
      cart,
      orders,
      storefrontSettings,
      isLoading,
      loadError,
      adminUser,
      isAdmin,
      authLoading,
      authError,
      refreshCatalog,
      refreshOrders,
      verifyAdmin,
    ],
  );

  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
}

const BRAND_LOGO_BUCKET = "brand-assets";

export async function uploadBrandLogoFile(file: File): Promise<string> {
  if (!supabase) {
    throw new Error("Supabase project সেটআপ করা হয়নি।");
  }

  const rawName = file.name || "logo";
  const dotIndex = rawName.lastIndexOf(".");
  const rawExt =
    dotIndex !== -1 ? rawName.slice(dotIndex + 1).toLowerCase() : "";
  const safeExt = rawExt.replace(/[^a-z0-9]/g, "") || "png";
  const baseName = (dotIndex !== -1 ? rawName.slice(0, dotIndex) : rawName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  const filePath = `logos/${baseName || "brand-logo"}-${Date.now()}.${safeExt}`;

  const { error: uploadError } = await supabase.storage
    .from(BRAND_LOGO_BUCKET)
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: true,
      contentType: file.type || undefined,
    });

  if (uploadError) {
    throw uploadError;
  }

  const { data } = supabase.storage
    .from(BRAND_LOGO_BUCKET)
    .getPublicUrl(filePath);

  if (!data?.publicUrl) {
    throw new Error("আপলোড হওয়া লোগোর পাবলিক লিংক পাওয়া যায়নি।");
  }

  return data.publicUrl;
}

const STORE_IMAGE_FOLDER = "banners_products";

// আপলোডের আগে ব্রাউজারেই ছবি ছোট করা হয় (লম্বা দিক সর্বোচ্চ maxSide px)
async function shrinkImage(file: File, maxSide: number): Promise<File> {
  // GIF (অ্যানিমেশন) ও SVG (ভেক্টর) যেমন আছে তেমনই থাকবে
  if (file.type === "image/gif" || file.type === "image/svg+xml") return file;

  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  }).catch(() => null);
  if (!bitmap) return file;

  // লম্বা দিক maxSide-এ নামবে, তবে খাটো দিক ১০৮০px-এর নিচে নামানো হবে না
  // (নাহলে খুব লম্বা বা চওড়া ছবি স্ক্রিনে টেনে বড় হয়ে ঘোলা দেখায়)
  const scale = Math.min(
    1,
    Math.max(
      maxSide / Math.max(bitmap.width, bitmap.height),
      1080 / Math.min(bitmap.width, bitmap.height),
    ),
  );
  const targetWidth = Math.max(1, Math.round(bitmap.width * scale));
  const targetHeight = Math.max(1, Math.round(bitmap.height * scale));

  const drawResized = (
    source: CanvasImageSource,
    width: number,
    height: number,
  ) => {
    const next = document.createElement("canvas");
    next.width = width;
    next.height = height;
    const context = next.getContext("2d");
    if (!context) return null;
    context.imageSmoothingQuality = "high";
    context.drawImage(source, 0, 0, width, height);
    return next;
  };

  // একবারে অনেক ছোট না করে ধাপে ধাপে অর্ধেক করলে ছবি পরিষ্কার থাকে
  let source: CanvasImageSource = bitmap;
  let width = bitmap.width;
  let height = bitmap.height;
  while (width / 2 > targetWidth && height / 2 > targetHeight) {
    width = Math.round(width / 2);
    height = Math.round(height / 2);
    const step = drawResized(source, width, height);
    if (!step) break;
    source = step;
  }
  const canvas = drawResized(source, targetWidth, targetHeight);
  bitmap.close();
  if (!canvas) return file;

  const toBlob = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.92));

  let blob = await toBlob("image/webp");
  // যে ব্রাউজার WebP বানাতে পারে না: PNG হলে PNG (স্বচ্ছতা থাকে), নাহলে JPEG
  if (blob?.type !== "image/webp") {
    blob = await toBlob(file.type === "image/png" ? "image/png" : "image/jpeg");
  }
  // ছোট না করে শুধু রূপান্তরে ফাইল বড় হলে আসলটাই ভালো
  if (!blob || (scale === 1 && blob.size >= file.size)) return file;

  const ext = blob.type.split("/")[1].replace("jpeg", "jpg");
  const baseName = file.name.replace(/\.[^.]*$/, "") || "image";
  return new File([blob], `${baseName}.${ext}`, { type: blob.type });
}

export async function uploadStoreImageFile(
  file: File,
  maxSide: number,
): Promise<string> {
  if (!supabase) {
    throw new Error("Supabase project সেটআপ করা হয়নি।");
  }

  const image = await shrinkImage(file, maxSide);
  const dotIndex = image.name.lastIndexOf(".");
  const ext =
    image.name
      .slice(dotIndex + 1)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "") || "jpg";
  const baseName = image.name
    .slice(0, dotIndex === -1 ? undefined : dotIndex)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const filePath = `${STORE_IMAGE_FOLDER}/${baseName || "image"}-${Date.now()}.${ext}`;

  const { error } = await supabase.storage
    .from(BRAND_LOGO_BUCKET)
    .upload(filePath, image, {
      cacheControl: "31536000",
      contentType: image.type || undefined,
    });
  if (error) throw error;

  const { data } = supabase.storage
    .from(BRAND_LOGO_BUCKET)
    .getPublicUrl(filePath);
  if (!data?.publicUrl) {
    throw new Error("আপলোড হওয়া ছবির পাবলিক লিংক পাওয়া যায়নি।");
  }
  return data.publicUrl;
}

// banners_products/ ফোল্ডারের যে ছবিগুলো আর কোথাও ব্যবহার হচ্ছে না, সেগুলো মুছে ফেলে।
// বাইরের লিংক ও logos/ ফোল্ডারে হাত দেয় না। যাচাই করতে না পারলে কিছুই মোছে না।
export async function removeUnusedStoreImages(urls: string[]): Promise<void> {
  if (!supabase || !urls.length) return;
  try {
    const prefix = supabase.storage
      .from(BRAND_LOGO_BUCKET)
      .getPublicUrl(`${STORE_IMAGE_FOLDER}/x`)
      .data.publicUrl.slice(0, -1);
    const candidates = [...new Set(urls)].filter((url) =>
      url.startsWith(prefix),
    );
    if (!candidates.length) return;

    const [productResult, orderResult, settingsResult, categoryResult] =
      await Promise.all([
        supabase.from("products").select("image").in("image", candidates),
        supabase.from("order_items").select("image").in("image", candidates),
        supabase.from("storefront_settings").select("settings"),
        supabase.from("categories").select("*"),
      ]);
    const failed =
      productResult.error ??
      orderResult.error ??
      settingsResult.error ??
      categoryResult.error;
    if (failed) throw failed;

    const usedImages = new Set(
      [...(productResult.data ?? []), ...(orderResult.data ?? [])].map(
        (row) => row.image as string,
      ),
    );
    const settingsText = JSON.stringify([
      settingsResult.data ?? [],
      categoryResult.data ?? [],
    ]);
    const paths = candidates
      .filter((url) => !usedImages.has(url) && !settingsText.includes(url))
      .map((url) => `${STORE_IMAGE_FOLDER}/${url.slice(prefix.length)}`);
    if (!paths.length) return;

    const { data, error } = await supabase.storage
      .from(BRAND_LOGO_BUCKET)
      .remove(paths);
    if (error) throw error;
    if ((data?.length ?? 0) < paths.length) {
      console.warn("কিছু পুরোনো ছবি মোছা যায়নি। Storage policy যাচাই করুন।");
    }
  } catch (error) {
    // ছবি মুছতে না পারলেও মূল সংরক্ষণ আটকাবে না
    console.error("Old image cleanup failed:", error);
  }
}

export function useStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used within StoreProvider");
  return value;
}
