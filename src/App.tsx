import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  Box,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Globe,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Minus,
  PackageCheck,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  ShieldCheck,
  Sparkles,
  Truck,
  X,
  XCircle,
  Youtube,
} from "lucide-react";
import { AdminPage } from "./Admin";
import {
  getProductPriceForSize,
  useStore,
  type CategoryWithImage,
  type TrackedOrder,
} from "./store";
import type {
  CartLine,
  Customer,
  MidBannerSettings,
  OrderStatus,
  PolicyItemSettings,
  Product,
  SocialPlatformKey,
} from "./types";
import "./styles.css";
const BASE_PATH = import.meta.env.BASE_URL.replace(/\/+$/, "");

function stripBasePath(pathname: string): string {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (!BASE_PATH) return clean;
  if (clean === BASE_PATH) return "/";
  if (clean.startsWith(`${BASE_PATH}/`)) {
    return clean.slice(BASE_PATH.length) || "/";
  }
  return clean;
}

function withBasePath(route: string): string {
  const cleanRoute = route.startsWith("/") ? route : `/${route}`;
  if (!BASE_PATH) return cleanRoute;
  return cleanRoute === "/" ? `${BASE_PATH}/` : `${BASE_PATH}${cleanRoute}`;
}

const money = (value: number) =>
  `৳${new Intl.NumberFormat("en-BD").format(value)}`;
const stockCount = (product: Product) =>
  Object.values(product.stock).reduce((sum, quantity) => sum + quantity, 0);

const BANGLADESH_DISTRICTS: readonly string[] = [
  "Dhaka(Inside City)",
  "Dhaka(Outside City)",
  "Bagerhat",
  "Bandarban",
  "Barguna",
  "Barishal",
  "Bhola",
  "Bogura",
  "Brahmanbaria",
  "Chandpur",
  "Chapainawabganj",
  "Chattogram",
  "Chuadanga",
  "Cox's Bazar",
  "Cumilla",
  "Dinajpur",
  "Faridpur",
  "Feni",
  "Gaibandha",
  "Gazipur",
  "Gopalganj",
  "Habiganj",
  "Jamalpur",
  "Jashore",
  "Jhalokati",
  "Jhenaidah",
  "Joypurhat",
  "Khagrachhari",
  "Khulna",
  "Kishoreganj",
  "Kurigram",
  "Kushtia",
  "Lakshmipur",
  "Lalmonirhat",
  "Madaripur",
  "Magura",
  "Manikganj",
  "Meherpur",
  "Moulvibazar",
  "Munshiganj",
  "Mymensingh",
  "Naogaon",
  "Narail",
  "Narayanganj",
  "Narsingdi",
  "Natore",
  "Netrokona",
  "Nilphamari",
  "Noakhali",
  "Pabna",
  "Panchagarh",
  "Patuakhali",
  "Pirojpur",
  "Rajbari",
  "Rajshahi",
  "Rangamati",
  "Rangpur",
  "Satkhira",
  "Shariatpur",
  "Sherpur",
  "Sirajganj",
  "Sunamganj",
  "Sylhet",
  "Tangail",
  "Thakurgaon",
];

function getShippingFee(district: string): number {
  if (district === "Dhaka(Inside City)") return 80;
  if (district === "Dhaka(Outside City)") return 110;
  return 130;
}

const FREE_SIZE_LABEL = "Free Size";
const SPECIAL_SIZE_ORDER = ["FREE SIZE", "UNISIZE", "FREE", "ONE SIZE"];
const STANDARD_SIZE_ORDER = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "2XL",
  "XXL",
  "3XL",
  "XXXL",
  "4XL",
  "5XL",
];

function isFreeSizeProduct(product: Product): boolean {
  const keys = Object.keys(product.stock);
  return (
    keys.length === 1 &&
    keys[0].trim().toLowerCase() === FREE_SIZE_LABEL.toLowerCase()
  );
}

function sizeRank(size: string): number {
  const normalized = size.trim().toUpperCase();
  const specialIdx = SPECIAL_SIZE_ORDER.indexOf(normalized);
  if (specialIdx !== -1) return specialIdx;
  const stdIdx = STANDARD_SIZE_ORDER.indexOf(normalized);
  if (stdIdx !== -1) return SPECIAL_SIZE_ORDER.length + stdIdx;
  return SPECIAL_SIZE_ORDER.length + STANDARD_SIZE_ORDER.length;
}

function sortSizes(sizes: string[]): string[] {
  return [...sizes].sort((a, b) => {
    const ra = sizeRank(a);
    const rb = sizeRank(b);
    if (ra !== rb) return ra - rb;
    return a.localeCompare(b, undefined, {
      numeric: true,
      sensitivity: "base",
    });
  });
}

function defaultAvailableSize(product: Product): string | undefined {
  const freeSize = isFreeSizeProduct(product);
  const ordered = freeSize
    ? [FREE_SIZE_LABEL]
    : sortSizes(Object.keys(product.stock));
  return ordered.find((size) => (product.stock[size] ?? 0) > 0) ?? ordered[0];
}

function renderMultilineText(text: string) {
  const lines = text.split("\n");
  return lines.map((line, idx) => (
    <Fragment key={idx}>
      {line}
      {idx < lines.length - 1 && <br />}
    </Fragment>
  ));
}

function renderSocialPlatformIcon(platform: SocialPlatformKey) {
  switch (platform) {
    case "facebook":
      return (
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
      );
    case "instagram":
      return <Instagram size={15} aria-hidden="true" />;
    case "youtube":
      return <Youtube size={15} aria-hidden="true" />;
    case "tiktok":
      return (
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
        </svg>
      );
    case "whatsapp":
      return <MessageCircle size={15} aria-hidden="true" />;
    case "linkedin":
      return <Linkedin size={15} aria-hidden="true" />;
    case "x":
      return (
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 4l16 16" />
          <path d="M20 4L4 20" />
        </svg>
      );
    default:
      return <Globe size={15} aria-hidden="true" />;
  }
}

function renderPolicyIcon(policyId: PolicyItemSettings["id"]) {
  switch (policyId) {
    case "delivery-payment":
      return <Truck size={18} strokeWidth={2} aria-hidden="true" />;
    case "return-refund":
      return <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />;
    case "exchange":
      return <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />;
    default:
      return <ShieldCheck size={18} strokeWidth={2} aria-hidden="true" />;
  }
}

function SocialIconLink({
  href,
  label,
  platform,
}: {
  href: string;
  label: string;
  platform: SocialPlatformKey;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: "34px",
        height: "34px",
        borderRadius: "999px",
        border: `1px solid ${hovered ? "var(--gold, #c9a86a)" : "currentColor"}`,
        backgroundColor: hovered ? "var(--gold, #c9a86a)" : "transparent",
        color: hovered ? "var(--green, #0b241c)" : "inherit",
        textDecoration: "none",
        flexShrink: 0,
        transform: hovered ? "translateY(-2px)" : "translateY(0)",
        transition:
          "background-color 0.16s ease, color 0.16s ease, border-color 0.16s ease, transform 0.16s ease",
      }}
    >
      {renderSocialPlatformIcon(platform)}
    </a>
  );
}

function FooterActionButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: "none",
        border: "none",
        padding: "2px 0",
        margin: 0,
        fontFamily: "inherit",
        fontSize: "13px",
        lineHeight: 1.55,
        color: hovered ? "var(--gold, #c9a86a)" : "inherit",
        textAlign: "left",
        cursor: "pointer",
        display: "inline-flex",
        alignItems: "center",
        gap: "4px",
        maxWidth: "100%",
        transform: hovered ? "translateX(3px)" : "translateX(0)",
        transition: "color 0.16s ease, transform 0.16s ease",
      }}
    >
      <span>{label}</span>
    </button>
  );
}

function FooterContactLink({
  href,
  icon,
  text,
}: {
  href: string;
  icon: React.ReactNode;
  text: string;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <a
      href={href}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "inline-flex",
        alignItems: "flex-start",
        gap: "8px",
        fontSize: "13px",
        lineHeight: 1.55,
        color: hovered ? "var(--gold, #c9a86a)" : "inherit",
        textDecoration: "none",
        maxWidth: "100%",
        overflowWrap: "anywhere",
        transform: hovered ? "translateX(2px)" : "translateX(0)",
        transition: "color 0.16s ease, transform 0.16s ease",
      }}
    >
      <span
        style={{
          display: "inline-flex",
          marginTop: "3px",
          flexShrink: 0,
          opacity: hovered ? 1 : 0.85,
        }}
      >
        {icon}
      </span>
      <span>{text}</span>
    </a>
  );
}

function useViewportSize(): {
  width: number;
  isPhone: boolean;
  isTablet: boolean;
} {
  const [width, setWidth] = useState<number>(() =>
    typeof window !== "undefined" ? window.innerWidth : 1280,
  );

  useEffect(() => {
    const handleResize = () => setWidth(window.innerWidth);
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return {
    width,
    isPhone: width <= 767,
    isTablet: width > 767 && width <= 1180,
  };
}

function useIsPhoneViewport(): boolean {
  return useViewportSize().isPhone;
}

function OrganizedFooter({
  isPhone,
  isTablet,
  isConfigured,
  sf,
  rootCategories,
  contactAddress,
  contactPhone,
  contactEmail,
  visibleSocialLinks,
  onSelectCategory,
  onSelectAllCategories,
  onOpenPolicy,
  renderMultiline,
}: {
  isPhone: boolean;
  isTablet: boolean;
  isConfigured: boolean;
  sf: ReturnType<typeof useStore>["storefrontSettings"];
  rootCategories: { id: string; name: string }[];
  contactAddress: string;
  contactPhone: string;
  contactEmail: string;
  visibleSocialLinks: {
    key: SocialPlatformKey;
    label: string;
    enabled: boolean;
    url: string;
  }[];
  onSelectCategory: (categoryId: string) => void;
  onSelectAllCategories: () => void;
  onOpenPolicy: (policy: PolicyItemSettings) => void;
  renderMultiline: (text: string) => React.ReactNode;
}) {
  const columnHeadingStyle: React.CSSProperties = {
    display: "block",
    fontSize: "11px",
    fontWeight: 700,
    letterSpacing: "0.14em",
    textTransform: "uppercase",
    color: "var(--gold, #c9a86a)",
    marginBottom: "8px",
  };

  const columnGroupStyle: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    gap: "6px",
    minWidth: 0,
    maxWidth: "100%",
  };

  const gridTemplateColumns = isPhone
    ? "minmax(0, 1fr)"
    : isTablet
      ? "repeat(2, minmax(0, 1fr))"
      : "minmax(210px, 1.35fr) minmax(130px, 0.95fr) minmax(175px, 1.15fr) minmax(150px, 1fr) minmax(140px, 0.95fr) minmax(200px, 1.2fr)";

  const footerCategories = useMemo(() => {
    const selectedIds = Array.isArray(sf.footerShopCategoryIds)
      ? sf.footerShopCategoryIds
      : [];
    return rootCategories.filter((category) =>
      selectedIds.includes(category.id),
    );
  }, [rootCategories, sf.footerShopCategoryIds]);

  const showAllCategoriesLink = Boolean(sf.footerShowAllCategoriesLink);

  return (
    <footer
      id="contact"
      className="site-footer"
      style={{
        width: "100%",
        maxWidth: "100%",
        overflowX: "clip",
        boxSizing: "border-box",
      }}
    >
      <div
        className="footer-main"
        style={{
          display: "grid",
          gridTemplateColumns,
          gap: isPhone ? "24px" : "28px 24px",
          alignItems: "start",
          width: "100%",
          maxWidth: "100%",
          boxSizing: "border-box",
        }}
      >
        <div
          className="footer-brand"
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: "10px",
            minWidth: 0,
            maxWidth: "100%",
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "10px",
              minWidth: 0,
            }}
          >
            {sf.brandLogoUrl?.trim() ? (
              <img
                src={sf.brandLogoUrl.trim()}
                alt={sf.brandName}
                className="brand-logo-img"
                style={{
                  width: "34px",
                  height: "34px",
                  objectFit: "contain",
                  display: "block",
                  flexShrink: 0,
                }}
              />
            ) : (
              <span className="brand-monogram">{sf.brandMonogram}</span>
            )}
            <strong
              style={{
                fontSize: "15px",
                letterSpacing: "0.08em",
                lineHeight: 1.2,
              }}
            >
              {sf.brandName}
            </strong>
          </div>
          <p
            style={{
              margin: 0,
              fontSize: "13px",
              lineHeight: 1.65,
              opacity: 0.88,
              maxWidth: "34ch",
            }}
          >
            {renderMultiline(sf.footerDescription)}
          </p>
        </div>

        <div className="footer-column" style={columnGroupStyle}>
          <small style={columnHeadingStyle}>SHOP</small>
          {footerCategories.map((category) => (
            <FooterActionButton
              key={category.id}
              label={category.name}
              onClick={() => onSelectCategory(category.id)}
            />
          ))}
          {showAllCategoriesLink && (
            <FooterActionButton
              label="All Categories"
              onClick={onSelectAllCategories}
            />
          )}
          {footerCategories.length === 0 && !showAllCategoriesLink && (
            <span style={{ fontSize: "13px", opacity: 0.72 }}>
              ক্যাটাগরি নির্বাচন করা নেই
            </span>
          )}
        </div>

        <div className="footer-column" style={columnGroupStyle}>
          <small style={columnHeadingStyle}>{sf.contactHeading}</small>
          {contactAddress && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "flex-start",
                gap: "8px",
                fontSize: "13px",
                lineHeight: 1.55,
                opacity: 0.9,
                maxWidth: "100%",
              }}
            >
              <MapPin
                size={14}
                style={{ marginTop: "3px", flexShrink: 0, opacity: 0.85 }}
              />
              <span>{contactAddress}</span>
            </span>
          )}
          {contactPhone && (
            <FooterContactLink
              href={`tel:${contactPhone.replace(/[^+\d]/g, "") || contactPhone}`}
              icon={<Phone size={14} />}
              text={contactPhone}
            />
          )}
          {contactEmail && (
            <FooterContactLink
              href={`mailto:${contactEmail}`}
              icon={<Mail size={14} />}
              text={contactEmail}
            />
          )}
        </div>

        <div className="footer-column" style={columnGroupStyle}>
          <small style={columnHeadingStyle}>{sf.policiesHeading}</small>
          {(sf.policies ?? []).map((policy) => (
            <FooterActionButton
              key={policy.id}
              label={policy.title}
              onClick={() => onOpenPolicy(policy)}
            />
          ))}
        </div>

        <div className="footer-column" style={columnGroupStyle}>
          <small style={columnHeadingStyle}>{sf.followUsHeading}</small>
          {visibleSocialLinks.length > 0 ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "8px",
                marginTop: "2px",
              }}
            >
              {visibleSocialLinks.map((social) => (
                <SocialIconLink
                  key={social.key}
                  href={social.url.trim()}
                  label={social.label}
                  platform={social.key}
                />
              ))}
            </div>
          ) : (
            <span style={{ fontSize: "13px", opacity: 0.72 }}>
              সোশ্যাল লিংক যুক্ত নেই
            </span>
          )}
        </div>

        <div
          className="footer-note"
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: "6px",
            minWidth: 0,
            maxWidth: "100%",
          }}
        >
          <span
            className="eyebrow"
            style={{
              fontSize: "11px",
              letterSpacing: "0.14em",
              color: "var(--gold, #c9a86a)",
            }}
          >
            {sf.footerNoteEyebrow}
          </span>
          <p
            style={{
              margin: 0,
              fontSize: "13px",
              lineHeight: 1.65,
              opacity: 0.9,
            }}
          >
            {renderMultiline(sf.footerNoteText)}
          </p>
        </div>
      </div>

      <div
        className="footer-bottom"
        style={{
          display: "flex",
          flexDirection: isPhone ? "column" : "row",
          alignItems: isPhone ? "flex-start" : "center",
          justifyContent: "space-between",
          gap: isPhone ? "6px" : "12px",
          flexWrap: "wrap",
          fontSize: "12px",
          lineHeight: 1.55,
          width: "100%",
          maxWidth: "100%",
          boxSizing: "border-box",
        }}
      >
        <span>{sf.footerBottomLeft}</span>
        <span>
          {isConfigured
            ? "Cash on Delivery · Men's Signature"
            : "প্রিভিউ ক্যাটালগ · নমুনা পণ্য"}
        </span>
        <span>{sf.footerBottomRight}</span>
      </div>
    </footer>
  );
}

function useBodyScrollLock(isLocked: boolean) {
  useEffect(() => {
    if (!isLocked) return;

    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;

    document.body.style.overflow = "hidden";
    document.body.style.paddingRight = "0px";

    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
    };
  }, [isLocked]);
}

type NavTarget = "home" | "new-arrival" | "best-seller" | "shop";
type ShopSortOption =
  | "default"
  | "price-asc"
  | "price-desc"
  | "alpha-asc"
  | "alpha-desc";

const SHOP_BATCH_SIZE = 12;

function EditorialBanner({
  banner,
  ariaLabel,
  onNavigateLink,
  isPhone,
}: {
  banner: MidBannerSettings;
  ariaLabel: string;
  onNavigateLink: (rawLink: string) => void;
  isPhone: boolean;
}) {
  const imageUrl = banner.image.trim();
  const targetLink = banner.link.trim() || "#shop";

  return (
    <section
      aria-label={ariaLabel}
      style={{
        width: "100%",
        maxWidth: "100%",
        position: "relative",
        overflow: "hidden",
        boxSizing: "border-box",
      }}
    >
      <div
        className="editorial-band dummy-banner full-bleed-banner"
        style={{
          width: "100%",
          maxWidth: "100%",
          minHeight: isPhone ? undefined : "clamp(340px, 42vh, 460px)",
          display: isPhone ? undefined : "flex",
          alignItems: isPhone ? undefined : "center",
          borderRadius: 0,
          position: "relative",
          overflow: "hidden",
          boxSizing: "border-box",
          ...(imageUrl
            ? {
                backgroundImage: `linear-gradient(90deg, rgba(10, 28, 22, 0.82) 0%, rgba(10, 28, 22, 0.5) 55%, rgba(10, 28, 22, 0.22) 100%), url("${imageUrl}")`,
                backgroundSize: "cover",
                backgroundPosition: "center center",
                color: "#ffffff",
              }
            : {}),
        }}
      >
        {!imageUrl && (
          <div className="editorial-symbol">
            MS<span>✳</span>
          </div>
        )}
        <div style={imageUrl ? { position: "relative", zIndex: 2 } : undefined}>
          <span
            className="eyebrow"
            style={imageUrl ? { color: "var(--gold, #d6b679)" } : undefined}
          >
            {banner.eyebrow}
          </span>
          <h2
            style={{
              ...(isPhone ? {} : { fontSize: "clamp(22px, 2.2vw, 30px)" }),
              ...(imageUrl ? { color: "#ffffff" } : {}),
            }}
          >
            {banner.title}
          </h2>
          <p
            style={imageUrl ? { color: "rgba(255, 255, 255, 0.9)" } : undefined}
          >
            {banner.subtitle}
          </p>
        </div>
        <a
          href={targetLink}
          className="circle-link"
          onClick={(event) => {
            event.preventDefault();
            onNavigateLink(targetLink);
          }}
          aria-label={banner.title || ariaLabel}
          style={imageUrl ? { position: "relative", zIndex: 2 } : undefined}
        >
          <ArrowRight size={21} />
        </a>
      </div>
    </section>
  );
}

function PolicyModal({
  policy,
  onClose,
}: {
  policy: PolicyItemSettings;
  onClose: () => void;
}) {
  const isPhone = useIsPhoneViewport();

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      style={{
        zIndex: 1300,
        padding: isPhone ? "12px" : "20px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="admin-modal"
        role="dialog"
        aria-modal="true"
        aria-label={policy.title}
        style={{
          width: isPhone ? "95vw" : "min(560px, 94vw)",
          maxWidth: isPhone ? "95vw" : "94vw",
          maxHeight: "86dvh",
          margin: "0 auto",
          overflowY: "auto",
          padding: isPhone ? "18px" : "24px",
          borderRadius: "14px",
          position: "relative",
          boxSizing: "border-box",
          backgroundColor: "#ffffff",
        }}
      >
        <div
          className="admin-modal-header"
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: "12px",
            paddingBottom: "16px",
            borderBottom: "1px solid rgba(11, 36, 28, 0.1)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: "12px",
              minWidth: 0,
            }}
          >
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                backgroundColor: "var(--green, #0b241c)",
                color: "var(--gold, #c9a86a)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                marginTop: "2px",
              }}
            >
              {renderPolicyIcon(policy.id)}
            </div>
            <div style={{ minWidth: 0 }}>
              <span
                className="eyebrow"
                style={{ fontSize: "10.5px", letterSpacing: "0.14em" }}
              >
                STORE POLICY
              </span>
              <h2
                style={{
                  margin: "4px 0 0",
                  fontSize: "20px",
                  lineHeight: 1.3,
                  color: "var(--green, #0b241c)",
                }}
              >
                {policy.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            style={{
              width: "34px",
              height: "34px",
              borderRadius: "999px",
              flexShrink: 0,
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div
          style={{
            marginTop: "18px",
            padding: "16px 18px",
            borderRadius: "10px",
            backgroundColor: "rgba(11, 36, 28, 0.035)",
            border: "1px solid rgba(11, 36, 28, 0.08)",
            fontSize: "14px",
            lineHeight: 1.75,
            color: "var(--green, #0b241c)",
          }}
        >
          {renderMultilineText(policy.content)}
        </div>
      </section>
    </div>
  );
}

function AppContent() {
  const {
    products,
    categories,
    cart,
    storefrontSettings,
    addToCart,
    removeFromCart,
    setCartQuantity,
    placeOrder,
    trackOrder,
    isConfigured,
    isLoading,
    loadError,
  } = useStore();
  const resolveRoutePath = () => {
    const params = new URLSearchParams(window.location.search);
    const redirectTarget = params.get("redirect");
    if (redirectTarget && redirectTarget.startsWith("/")) {
      return stripBasePath(redirectTarget);
    }
    return stripBasePath(window.location.pathname);
  };

  const [path, setPath] = useState(() => resolveRoutePath());

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [activePolicy, setActivePolicy] = useState<PolicyItemSettings | null>(
    null,
  );
  const [cartOpen, setCartOpen] = useState(false);
  const [cartStage, setCartStage] = useState<"items" | "checkout" | "success">(
    "items",
  );
  const [receipt, setReceipt] = useState<{ id: string; total: number } | null>(
    null,
  );
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedQuantity, setSelectedQuantity] = useState(1);

  const [activeNav, setActiveNav] = useState<NavTarget>("home");
  const [selectedShopCategory, setSelectedShopCategory] =
    useState<string>("all");
  const [selectedShopSubcategory, setSelectedShopSubcategory] =
    useState<string>("all");
  const [shopSort, setShopSort] = useState<ShopSortOption>("default");
  const [shopVisibleLimit, setShopVisibleLimit] =
    useState<number>(SHOP_BATCH_SIZE);

  const [searchOpen, setSearchOpen] = useState(false);
  const [trackOpen, setTrackOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState("");

  const { isPhone, isTablet } = useViewportSize();

  const [headerFixed, setHeaderFixed] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setHeaderFixed(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setShopVisibleLimit(SHOP_BATCH_SIZE);
  }, [selectedShopCategory, selectedShopSubcategory, shopSort, query]);

  useBodyScrollLock(
    path !== "/admin" &&
      Boolean(selectedProduct || cartOpen || activePolicy || trackOpen),
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const redirectTarget = params.get("redirect");
    if (redirectTarget && redirectTarget.startsWith("/")) {
      const normalized = stripBasePath(redirectTarget);
      setPath(normalized);
      window.history.replaceState({}, "", withBasePath(normalized));
    }

    const syncPath = () => setPath(resolveRoutePath());
    window.addEventListener("popstate", syncPath);
    return () => window.removeEventListener("popstate", syncPath);
  }, []);

  const navigate = (next: string) => {
    const normalized = next.startsWith("/") ? next : `/${next}`;
    window.history.pushState({}, "", withBasePath(normalized));
    setPath(stripBasePath(normalized));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const liveProducts = useMemo(
    () => products.filter((product) => product.active),
    [products],
  );

  const rootCategories = useMemo(
    () => categories.filter((category) => !category.parentId),
    [categories],
  );

  const activeSubcategories = useMemo(() => {
    if (selectedShopCategory === "all") return [];
    return categories.filter(
      (category) => category.parentId === selectedShopCategory,
    );
  }, [categories, selectedShopCategory]);

  const newArrivalProducts = useMemo(
    () => liveProducts.filter((product) => product.isNew).slice(0, 4),
    [liveProducts],
  );

  const bestSellerProducts = useMemo(
    () => liveProducts.filter((product) => product.isFeatured).slice(0, 4),
    [liveProducts],
  );

  const shopProducts = useMemo(() => {
    const search = query.trim().toLocaleLowerCase("bn");
    const filtered = liveProducts.filter((product) => {
      const matchesCategory =
        selectedShopCategory === "all" ||
        product.categoryId === selectedShopCategory;

      const matchesSubcategory =
        selectedShopCategory === "all" ||
        selectedShopSubcategory === "all" ||
        product.subcategoryId === selectedShopSubcategory;

      const categoryName =
        categories.find((category) => category.id === product.categoryId)
          ?.name ?? "";
      const subcategoryName =
        categories.find((category) => category.id === product.subcategoryId)
          ?.name ?? "";

      const matchesSearch =
        !search ||
        `${product.name} ${product.description} ${categoryName} ${subcategoryName}`
          .toLocaleLowerCase("bn")
          .includes(search);

      return matchesCategory && matchesSubcategory && matchesSearch;
    });

    if (shopSort === "price-asc" || shopSort === "price-desc") {
      const direction = shopSort === "price-asc" ? 1 : -1;
      return [...filtered].sort((a, b) => {
        const priceA = getProductPriceForSize(a, defaultAvailableSize(a)).price;
        const priceB = getProductPriceForSize(b, defaultAvailableSize(b)).price;
        return (priceA - priceB) * direction;
      });
    }

    if (shopSort === "alpha-asc" || shopSort === "alpha-desc") {
      const direction = shopSort === "alpha-asc" ? 1 : -1;
      return [...filtered].sort(
        (a, b) =>
          a.name.localeCompare(b.name, ["bn", "en"], {
            sensitivity: "base",
          }) * direction,
      );
    }

    return filtered;
  }, [
    liveProducts,
    selectedShopCategory,
    selectedShopSubcategory,
    query,
    categories,
    shopSort,
  ]);

  const shopColumns = isPhone ? 2 : 4;
  const displayedShopProducts = useMemo(
    () => shopProducts.slice(0, shopVisibleLimit),
    [shopProducts, shopVisibleLimit],
  );
  const partialShopRowProducts = useMemo(() => {
    if (shopVisibleLimit >= shopProducts.length) return [];
    return shopProducts.slice(shopVisibleLimit, shopVisibleLimit + shopColumns);
  }, [shopProducts, shopVisibleLimit, shopColumns]);
  const hasMoreShopProducts = shopVisibleLimit < shopProducts.length;

  const cartProducts = cart.flatMap((line: CartLine) => {
    const product = products.find((item) => item.id === line.productId);
    if (!product) return [];
    const unitPrice = getProductPriceForSize(product, line.size).price;
    return [{ line, product, unitPrice }];
  });
  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = cartProducts.reduce(
    (sum, item) => sum + item.unitPrice * item.line.quantity,
    0,
  );

  const flash = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2200);
  };

  const handleNavClick = (target: NavTarget) => {
    setActiveNav(target);
    document.getElementById("category-nav")?.classList.remove("nav-open");

    if (target === "home") {
      setQuery("");
      setSelectedShopCategory("all");
      setSelectedShopSubcategory("all");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (target === "new-arrival") {
      document
        .getElementById("new-arrival")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    if (target === "best-seller") {
      document
        .getElementById("best-seller")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    if (target === "shop") {
      setSelectedShopCategory("all");
      setSelectedShopSubcategory("all");
      document
        .getElementById("shop")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleConfiguredLink = (rawLink: string) => {
    const trimmed = rawLink.trim();
    if (!trimmed) {
      handleNavClick("shop");
      return;
    }

    if (trimmed === "#new-arrival" || trimmed === "new-arrival") {
      handleNavClick("new-arrival");
      return;
    }
    if (trimmed === "#best-seller" || trimmed === "best-seller") {
      handleNavClick("best-seller");
      return;
    }
    if (trimmed === "#shop" || trimmed === "shop") {
      handleNavClick("shop");
      return;
    }
    if (trimmed === "#categories" || trimmed === "categories") {
      document
        .getElementById("categories")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (trimmed === "#contact" || trimmed === "contact") {
      document
        .getElementById("contact")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (trimmed.startsWith("#")) {
      const targetEl = document.getElementById(trimmed.slice(1));
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
    if (trimmed.startsWith("/")) {
      navigate(trimmed);
      return;
    }
    if (/^https?:\/\//i.test(trimmed)) {
      window.open(trimmed, "_blank", "noopener,noreferrer");
      return;
    }

    window.location.href = trimmed;
  };

  const handleSelectShopCategory = (categoryId: string) => {
    setSelectedShopCategory(categoryId);
    setSelectedShopSubcategory("all");
  };

  const handleSelectShopSubcategory = (subcategoryId: string) => {
    setSelectedShopSubcategory(subcategoryId);
  };

  const chooseCategoryFromCardOrFooter = (categoryId: string) => {
    setActiveNav("shop");
    setSelectedShopCategory(categoryId);
    setSelectedShopSubcategory("all");
    setSearchOpen(false);
    document
      .getElementById("shop")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const openProduct = (product: Product) => {
    setSelectedProduct(product);
    const ordered = sortSizes(Object.keys(product.stock));
    const initialSize =
      ordered.find((size) => (product.stock[size] ?? 0) > 0) ?? "";
    setSelectedSize(initialSize);
    setSelectedQuantity((product.stock[initialSize] ?? 0) > 0 ? 1 : 0);
  };
  const openedFromUrlRef = useRef(false);

  useEffect(() => {
    if (
      openedFromUrlRef.current ||
      path === "/admin" ||
      liveProducts.length === 0
    ) {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const targetProductId = params.get("product");
    if (!targetProductId) return;

    const matched = liveProducts.find((item) => item.id === targetProductId);
    if (matched) {
      openedFromUrlRef.current = true;
      openProduct(matched);
    }
  }, [liveProducts, path]);

  // ?category=<id> লিংকে ঢুকলে All Products-এ সেই ক্যাটাগরি খুলবে
  const openedCategoryRef = useRef(false);

  useEffect(() => {
    if (openedCategoryRef.current || path === "/admin" || isLoading) return;
    const targetId = new URLSearchParams(window.location.search).get(
      "category",
    );
    const target = categories.find((item) => item.id === targetId);
    if (!target) return;

    openedCategoryRef.current = true;
    setActiveNav("shop");
    setSelectedShopCategory(target.parentId ?? target.id);
    setSelectedShopSubcategory(target.parentId ? target.id : "all");
    // পেজ সাজানো শেষ হওয়ার জন্য একটু অপেক্ষা করে স্ক্রল
    window.setTimeout(() => {
      document
        .getElementById("shop")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 400);
  }, [categories, isLoading, path]);

  const handleSelectSize = (product: Product, size: string) => {
    setSelectedSize(size);
    const available = product.stock[size] ?? 0;
    setSelectedQuantity(available > 0 ? 1 : 0);
  };

  const addProductToCart = () => {
    if (!selectedProduct || !selectedSize || selectedQuantity < 1) return;
    if (addToCart(selectedProduct.id, selectedSize, selectedQuantity)) {
      setSelectedProduct(null);
      flash("পণ্যটি কার্টে যোগ হয়েছে");
    } else {
      flash("এই সাইজের পর্যাপ্ত স্টক নেই");
    }
  };

  const submitOrder = async (customer: Customer) => {
    const result = await placeOrder(customer);
    if (result.error) return result.error;
    if (result.order) {
      setReceipt({ id: result.order.id, total: result.order.total });
      setCartStage("success");
    }
    return "";
  };

  useEffect(() => {
    const logoUrl = storefrontSettings.brandLogoUrl?.trim();
    if (!logoUrl) return;

    let linkEl = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!linkEl) {
      linkEl = document.createElement("link");
      linkEl.rel = "icon";
      document.head.appendChild(linkEl);
    }
    linkEl.href = logoUrl;
  }, [storefrontSettings.brandLogoUrl]);

  if (path === "/admin") {
    return <AdminPage onStorefront={() => navigate("/")} />;
  }

  const hideFloatingCart = Boolean(
    selectedProduct || cartOpen || activePolicy || trackOpen,
  );
  const fixedPillWidth = "96px";
  const sf = storefrontSettings;
  const activeHeroImage = sf.heroImage.trim();
  const visibleSocialLinks = (sf.socialLinks ?? []).filter(
    (item) => item.enabled && item.url.trim().length > 0,
  );
  const contactAddress = (sf.contactAddress ?? "").trim();
  const contactPhone = (sf.contactPhone ?? "").trim();
  const contactEmail = (sf.contactEmail ?? "").trim();

  const cleanHeroHeadingFont: React.CSSProperties = {
    fontFamily:
      "var(--sans, 'Inter', 'Hind Siliguri', system-ui, -apple-system, sans-serif)",
    fontStyle: "normal",
    fontWeight: 400,
    letterSpacing: "-0.03em",
  };
  return (
    <div className="storefront" style={{ overflowX: "clip" }}>
      <div
        className="top-fold-shell"
        style={{
          width: "100%",
          maxWidth: "100%",
          height: "100vh",
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          position: "relative",
        }}
      >
        <div className="announcement" style={{ flexShrink: 0 }}>
          <span>{sf.announcementPrimary}</span>
          <span className="announce-dot">✳</span>
          <span>{sf.announcementSecondary}</span>
        </div>
        <header
          className={headerFixed ? "site-header is-fixed" : "site-header"}
          style={{
            flexShrink: 0,
            ...(headerFixed
              ? {
                  position: "fixed",
                  top: 0,
                  left: 0,
                  right: 0,
                  width: "100%",
                  zIndex: 60,
                }
              : {}),
          }}
        >
          <button
            className="icon-button mobile-menu"
            aria-label="মেনু"
            onClick={() =>
              document
                .getElementById("category-nav")
                ?.classList.toggle("nav-open")
            }
          >
            <Menu size={21} />
          </button>
          <button
            className="brand-lockup"
            onClick={() => handleNavClick("home")}
            aria-label={`${sf.brandName} হোম`}
          >
            {sf.brandLogoUrl?.trim() ? (
              <img
                src={sf.brandLogoUrl.trim()}
                alt={sf.brandName}
                className="footer-logo-img"
                style={{
                  width: "34px",
                  height: "34px",
                  objectFit: "contain",
                  display: "block",
                  flexShrink: 0,
                }}
              />
            ) : (
              <span className="brand-monogram">{sf.brandMonogram}</span>
            )}
            <span className="brand-type">
              <strong>{sf.brandName}</strong>
              <small>{sf.brandTagline}</small>
            </span>
          </button>
          <nav
            id="category-nav"
            className="category-nav"
            aria-label="প্রধান নেভিগেশন"
          >
            <button
              type="button"
              className={activeNav === "home" ? "nav-item active" : "nav-item"}
              onClick={() => handleNavClick("home")}
            >
              Home
            </button>
            <button
              type="button"
              className={
                activeNav === "new-arrival" ? "nav-item active" : "nav-item"
              }
              onClick={() => handleNavClick("new-arrival")}
            >
              New Arrival
            </button>
            <button
              type="button"
              className={
                activeNav === "best-seller" ? "nav-item active" : "nav-item"
              }
              onClick={() => handleNavClick("best-seller")}
            >
              Best Seller
            </button>
            <button
              type="button"
              className={activeNav === "shop" ? "nav-item active" : "nav-item"}
              onClick={() => handleNavClick("shop")}
            >
              Shop
            </button>
          </nav>
          <div className="header-actions">
            <button
              className="icon-button search-toggle"
              aria-label="সার্চ"
              onClick={() => setSearchOpen((open) => !open)}
            >
              <Search size={20} />
            </button>
            <button
              type="button"
              className="icon-button track-toggle"
              aria-label="অর্ডার ট্র্যাক করুন"
              title="Track Order"
              onClick={() => setTrackOpen(true)}
            >
              <PackageCheck size={20} />
            </button>
            <button
              className="bag-button"
              aria-label={`কার্টে ${cartCount}টি পণ্য`}
              onClick={() => {
                setCartOpen(true);
                setCartStage("items");
              }}
            >
              <ShoppingBag size={19} />
              <span className="bag-count">{cartCount}</span>
            </button>
          </div>
        </header>
        {searchOpen && (
          <div
            className={
              headerFixed ? "search-panel is-header-fixed" : "search-panel"
            }
          >
            <Search size={18} />
            <input
              autoFocus
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveNav("shop");
                setSelectedShopCategory("all");
                setSelectedShopSubcategory("all");
              }}
              placeholder="পণ্য খুঁজুন..."
            />
            <button
              onClick={() => {
                setQuery("");
                setSearchOpen(false);
              }}
              aria-label="বন্ধ"
            >
              <X size={18} />
            </button>
          </div>
        )}
        {!isConfigured && (
          <div className="store-setup-alert" role="status">
            <strong>প্রিভিউ ক্যাটালগ</strong>
            <span>
              এটি নমুনা পণ্য। অর্ডার নেওয়া চালু করতে Supabase সেটআপ বাকি।
            </span>
          </div>
        )}
        {isConfigured && isLoading && (
          <div className="store-setup-alert" role="status">
            <strong>স্টোর লোড হচ্ছে</strong>
            <span>পণ্য ও স্টক ডেটাবেস থেকে আনা হচ্ছে।</span>
          </div>
        )}
        {loadError && (
          <div className="store-setup-alert store-error-alert" role="alert">
            <strong>স্টোর ডেটা লোড হয়নি</strong>
            <span>{loadError}</span>
          </div>
        )}

        <section
          className="hero-section full-bleed-hero"
          style={{
            flex: "1 1 auto",
            minHeight: 0,
            width: "100%",
            position: "relative",
            display: "flex",
            alignItems: isPhone ? "flex-end" : "center",
            justifyContent: "flex-start",
            padding: isPhone
              ? "20px 18px 24px"
              : "clamp(28px, 4vw, 56px) clamp(28px, 5vw, 72px)",
            backgroundImage: activeHeroImage
              ? isPhone
                ? `linear-gradient(180deg, rgba(10, 28, 22, 0.14) 0%, rgba(10, 28, 22, 0.52) 48%, rgba(10, 28, 22, 0.86) 100%), url("${activeHeroImage}")`
                : `linear-gradient(90deg, rgba(10, 28, 22, 0.82) 0%, rgba(10, 28, 22, 0.56) 46%, rgba(10, 28, 22, 0.18) 100%), url("${activeHeroImage}")`
              : "linear-gradient(125deg, #0b241c 0%, #163a2e 60%, #0b241c 100%)",
            backgroundSize: "cover",
            backgroundPosition: "center center",
            backgroundRepeat: "no-repeat",
            overflow: "hidden",
            boxSizing: "border-box",
          }}
        >
          <div
            className="hero-copy"
            style={{
              position: "relative",
              zIndex: 2,
              maxWidth: isPhone ? "100%" : "min(560px, 58vw)",
              color: "#ffffff",
              display: "flex",
              flexDirection: "column",
              gap: isPhone ? "8px" : "clamp(10px, 1.4vh, 16px)",
            }}
          >
            <div
              className="eyebrow"
              style={{
                color: "var(--gold, #d6b679)",
                fontSize: isPhone ? "10px" : "clamp(10.5px, 1vw, 12px)",
                letterSpacing: "0.14em",
              }}
            >
              <span className="eyebrow-line" /> {sf.heroEyebrow}
            </div>
            <h1
              style={{
                ...cleanHeroHeadingFont,
                color: "#ffffff",
                fontSize: isPhone
                  ? "clamp(28px, 7.5vw, 36px)"
                  : "clamp(38px, 4.4vw, 62px)",
                lineHeight: 1.08,
                margin: 0,
              }}
            >
              {sf.heroHeadingLine1}
              <br />
              <em
                style={{
                  ...cleanHeroHeadingFont,
                  fontWeight: 300,
                }}
              >
                {sf.heroHeadingEmphasis}
              </em>{" "}
              {sf.heroHeadingLine2}
            </h1>
            <p
              style={{
                color: "rgba(255, 255, 255, 0.9)",
                fontSize: isPhone ? "13px" : "clamp(14px, 1.25vw, 16.5px)",
                lineHeight: isPhone ? 1.4 : 1.5,
                maxWidth: "460px",
                margin: 0,
              }}
            >
              {sf.heroDescription}
            </p>
            <div
              className="hero-cta"
              style={{
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: isPhone ? "10px" : "14px",
                marginTop: isPhone ? "2px" : "4px",
              }}
            >
              <button
                className="button-gold"
                onClick={() => handleConfiguredLink(sf.heroCtaLink)}
                style={
                  isPhone
                    ? { padding: "9px 14px", fontSize: "12.5px" }
                    : { padding: "11px 18px", fontSize: "13.5px" }
                }
              >
                {sf.heroCtaText} <ArrowRight size={isPhone ? 15 : 17} />
              </button>
              <span
                style={{
                  color: "rgba(255, 255, 255, 0.82)",
                  fontSize: isPhone ? "10.5px" : "12px",
                  letterSpacing: "0.12em",
                }}
              >
                {sf.heroSeasonBadge}
              </span>
            </div>
            {!isPhone && (
              <div
                className="hero-footnote"
                style={{
                  color: "rgba(255, 255, 255, 0.78)",
                  fontSize: "12px",
                  marginTop: "2px",
                }}
              >
                <span>{sf.heroFootnoteLeft}</span>
                <span className="hero-rule" />
                <span>{sf.heroFootnoteRight}</span>
              </div>
            )}
          </div>
          {!isPhone && (
            <div
              className="hero-side-label"
              style={{
                color: "rgba(255, 255, 255, 0.72)",
                zIndex: 2,
              }}
            >
              {sf.heroSideLabel}
            </div>
          )}
        </section>

        {!isPhone && (
          <section
            className="trust-strip"
            aria-label="সেবা সুবিধা"
            style={{
              flexShrink: 0,
              marginTop: "auto",
              width: "100%",
              zIndex: 3,
            }}
          >
            <div>
              <Truck size={19} />
              <span>
                <strong>সারা দেশে ডেলিভারি</strong>
                <small>Inside Dhaka ৳৮০ · Outside Dhaka ৳১৩০</small>
              </span>
            </div>
            <div>
              <ShieldCheck size={19} />
              <span>
                <strong>নিরাপদে অর্ডার করুন</strong>
                <small>পণ্য হাতে পেয়ে পেমেন্ট</small>
              </span>
            </div>
            <div>
              <Sparkles size={19} />
              <span>
                <strong>বাছাই করা ফ্যাব্রিক</strong>
                <small>আরাম ও ফিট—দুটিই জরুরি</small>
              </span>
            </div>
          </section>
        )}
      </div>

      <main>
        {isPhone && (
          <section
            className="trust-strip mobile-stacked-trust"
            aria-label="সেবা সুবিধা"
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              width: "100%",
              maxWidth: "100%",
              padding: "16px",
              boxSizing: "border-box",
            }}
          >
            <div
              style={{
                position: "relative",
                overflow: "hidden",
                width: "100%",
                padding: "22px 16px 22px 86px",
                borderRadius: "12px",
                border: "1px solid rgba(11, 36, 28, 0.12)",
                backgroundColor: "#ffffff",
                boxSizing: "border-box",
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  position: "absolute",
                  top: "10px",
                  left: "14px",
                  fontSize: "38px",
                  fontWeight: 800,
                  lineHeight: 1,
                  color: "currentColor",
                  opacity: 0.15,
                  pointerEvents: "none",
                  userSelect: "none",
                }}
              >
                01
              </span>
              <Truck size={19} style={{ position: "relative", zIndex: 1 }} />
              <span style={{ position: "relative", zIndex: 1 }}>
                <strong>সারা দেশে ডেলিভারি</strong>
                <small>
                  Inside Dhaka ৳৮০ · Outside Dhaka ৳১১০ · বাকি জেলা ৳১৩০
                </small>
              </span>
            </div>

            <div
              style={{
                position: "relative",
                overflow: "hidden",
                width: "100%",
                padding: "22px 16px 22px 86px",
                borderRadius: "12px",
                border: "1px solid rgba(11, 36, 28, 0.12)",
                backgroundColor: "#ffffff",
                boxSizing: "border-box",
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  position: "absolute",
                  top: "10px",
                  left: "14px",
                  fontSize: "38px",
                  fontWeight: 800,
                  lineHeight: 1,
                  color: "currentColor",
                  opacity: 0.15,
                  pointerEvents: "none",
                  userSelect: "none",
                }}
              >
                02
              </span>
              <ShieldCheck
                size={19}
                style={{ position: "relative", zIndex: 1 }}
              />
              <span style={{ position: "relative", zIndex: 1 }}>
                <strong>নিরাপদে অর্ডার করুন</strong>
                <small>পণ্য হাতে পেয়ে পেমেন্ট</small>
              </span>
            </div>

            <div
              style={{
                position: "relative",
                overflow: "hidden",
                width: "100%",
                padding: "22px 16px 22px 86px",
                borderRadius: "12px",
                border: "1px solid rgba(11, 36, 28, 0.12)",
                backgroundColor: "#ffffff",
                boxSizing: "border-box",
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  position: "absolute",
                  top: "10px",
                  left: "14px",
                  fontSize: "38px",
                  fontWeight: 800,
                  lineHeight: 1,
                  color: "currentColor",
                  opacity: 0.15,
                  pointerEvents: "none",
                  userSelect: "none",
                }}
              >
                03
              </span>
              <Sparkles size={19} style={{ position: "relative", zIndex: 1 }} />
              <span style={{ position: "relative", zIndex: 1 }}>
                <strong>বাছাই করা ফ্যাব্রিক</strong>
                <small>আরাম ও ফিট—দুটিই জরুরি</small>
              </span>
            </div>
          </section>
        )}

        <section id="categories" className="section-wrap category-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">{sf.categoriesEyebrow}</span>
              <h2>
                {sf.categoriesTitlePrefix} <em>{sf.categoriesTitleEmphasis}</em>
              </h2>
            </div>
            <span className="section-count">
              ০{rootCategories.length} ক্যাটাগরি
            </span>
          </div>
          <div className="category-cards">
            {rootCategories.map((category, index) => {
              // বাছাই করা ছবি, না থাকলে প্রথম পণ্যের ছবি
              const categoryImage =
                (category as CategoryWithImage).image ||
                liveProducts.find(
                  (product) => product.categoryId === category.id,
                )?.image;
              const subCount = categories.filter(
                (item) => item.parentId === category.id,
              ).length;
              return (
                <button
                  key={category.id}
                  className={`category-card category-tone-${index % 4}`}
                  onClick={() => chooseCategoryFromCardOrFooter(category.id)}
                >
                  {categoryImage && <img src={categoryImage} alt="" />}
                  <span className="category-shade" />
                  <span className="category-card-copy">
                    <small>0{index + 1} / COLLECTION</small>
                    <strong>{category.name}</strong>
                    <span>
                      {subCount}টি সাবক্যাটাগরি <ArrowUpRight size={15} />
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <EditorialBanner
          banner={sf.banner01}
          ariaLabel="সিজনাল ব্যানার"
          onNavigateLink={handleConfiguredLink}
          isPhone={isPhone}
        />

        <section
          id="new-arrival"
          className="section-wrap catalog-section new-arrival-section"
        >
          <div className="section-heading catalog-heading">
            <div>
              <span className="eyebrow">{sf.newArrivalEyebrow}</span>
              <h2>{sf.newArrivalTitle}</h2>
            </div>
            <div className="catalog-tools">
              <span className="filter-chip">
                নতুন <span>{newArrivalProducts.length}</span>
              </span>
              <button
                type="button"
                className="text-link"
                onClick={() => handleNavClick("shop")}
              >
                সব দেখুন <ArrowRight size={15} />
              </button>
            </div>
          </div>

          {newArrivalProducts.length ? (
            <div className="product-grid cols-4-desktop-2-mobile">
              {newArrivalProducts.slice(0, 4).map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  category={
                    categories.find((item) => item.id === product.categoryId)
                      ?.name ?? ""
                  }
                  index={index}
                  onOpen={() => openProduct(product)}
                />
              ))}
            </div>
          ) : (
            <div className="empty-catalog">
              <ShoppingBag size={28} />
              <strong>এই মুহূর্তে কোনো নতুন পণ্য নেই</strong>
              <button
                type="button"
                className="text-link"
                onClick={() => handleNavClick("shop")}
              >
                সব পণ্য দেখুন <ArrowRight size={15} />
              </button>
            </div>
          )}
        </section>

        <EditorialBanner
          banner={sf.banner02}
          ariaLabel="বেস্ট সেলার ব্যানার"
          onNavigateLink={handleConfiguredLink}
          isPhone={isPhone}
        />

        <section
          id="best-seller"
          className="section-wrap featured-section best-seller-section"
        >
          <div className="section-heading">
            <div>
              <span className="eyebrow">{sf.bestSellerEyebrow}</span>
              <h2>
                {sf.bestSellerTitlePrefix} <em>{sf.bestSellerTitleEmphasis}</em>
              </h2>
            </div>
            <button
              type="button"
              className="text-link"
              onClick={() => handleNavClick("shop")}
            >
              সব পণ্য <ArrowRight size={15} />
            </button>
          </div>
          <div className="product-grid cols-4-desktop-2-mobile">
            {bestSellerProducts.slice(0, 4).map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                category={
                  categories.find((item) => item.id === product.categoryId)
                    ?.name ?? ""
                }
                index={index}
                onOpen={() => openProduct(product)}
              />
            ))}
          </div>
        </section>

        <EditorialBanner
          banner={sf.banner03}
          ariaLabel="শপ ব্যানার"
          onNavigateLink={handleConfiguredLink}
          isPhone={isPhone}
        />

        <section
          id="shop"
          className="section-wrap catalog-section shop-section"
        >
          <div
            className="section-heading catalog-heading"
            style={
              isPhone
                ? {
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: "10px",
                    flexWrap: "nowrap",
                  }
                : undefined
            }
          >
            <div
              style={
                isPhone ? { flexShrink: 0, whiteSpace: "nowrap" } : undefined
              }
            >
              <span className="eyebrow">{sf.shopEyebrow}</span>
              <h2 style={isPhone ? { whiteSpace: "nowrap" } : undefined}>
                {query ? `“${query}” — সার্চ রেজাল্ট` : sf.shopTitle}
              </h2>
            </div>
            <div
              className="catalog-tools"
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-end",
                gap: "6px",
                width: isPhone ? "auto" : "auto",
                marginLeft: "auto",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "flex-end",
                  gap: "6px",
                  flexWrap: "wrap",
                }}
              >
                {(selectedShopCategory !== "all" ||
                  selectedShopSubcategory !== "all" ||
                  query) && (
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => {
                      setSelectedShopCategory("all");
                      setSelectedShopSubcategory("all");
                      setQuery("");
                    }}
                  >
                    রিসেট করুন <ArrowRight size={15} />
                  </button>
                )}
                <span
                  className="filter-chip"
                  style={
                    isPhone
                      ? {
                          width: fixedPillWidth,
                          minWidth: fixedPillWidth,
                          maxWidth: fixedPillWidth,
                          height: "28px",
                          minHeight: "28px",
                          maxHeight: "28px",
                          padding: "0 8px",
                          fontSize: "11.5px",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          lineHeight: 1,
                          boxSizing: "border-box",
                        }
                      : undefined
                  }
                >
                  মোট পণ্য <span>{shopProducts.length}</span>
                </span>
              </div>

              <div
                className="shop-sort-row"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "flex-end",
                  gap: "5px",
                  maxWidth: "100%",
                }}
              >
                <ArrowUpDown
                  size={13}
                  aria-hidden="true"
                  style={{
                    color: "var(--green, #0b241c)",
                    opacity: 0.78,
                    flexShrink: 0,
                  }}
                />
                <div
                  className="filter-chip shop-sort-chip"
                  style={{
                    position: "relative",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    width: isPhone ? fixedPillWidth : "auto",
                    minWidth: isPhone ? fixedPillWidth : "auto",
                    maxWidth: isPhone ? fixedPillWidth : "100%",
                    height: isPhone ? "28px" : "auto",
                    minHeight: isPhone ? "28px" : "auto",
                    maxHeight: isPhone ? "28px" : "none",
                    padding: isPhone ? "0 18px 0 8px" : undefined,
                    fontSize: isPhone ? "11.5px" : undefined,
                    lineHeight: isPhone ? 1 : undefined,
                    boxSizing: "border-box",
                  }}
                >
                  <select
                    id="shop-sort-select"
                    aria-label="Sort products"
                    value={shopSort}
                    onChange={(event) =>
                      setShopSort(event.target.value as ShopSortOption)
                    }
                    style={{
                      appearance: "none",
                      WebkitAppearance: "none",
                      MozAppearance: "none",
                      backgroundColor: "transparent",
                      backgroundImage: "none",
                      border: "none",
                      color: "inherit",
                      font: "inherit",
                      lineHeight: isPhone ? 1 : "inherit",
                      height: isPhone ? "100%" : "auto",
                      padding: 0,
                      margin: 0,
                      cursor: "pointer",
                      outline: "none",
                      width: isPhone ? "100%" : "auto",
                      maxWidth: "100%",
                    }}
                  >
                    <option value="default">Default</option>
                    <option value="price-asc">Price: 0→9</option>
                    <option value="price-desc">Price: 9→0</option>
                    <option value="alpha-asc">A→Z</option>
                    <option value="alpha-desc">Z→A</option>
                  </select>
                  <ChevronDown
                    size={12}
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      right: "6px",
                      pointerEvents: "none",
                      color: "currentColor",
                      opacity: 0.72,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div
            className="subcategory-row shop-category-radios"
            role="radiogroup"
            aria-label="ক্যাটাগরি ফিল্টার"
          >
            <button
              type="button"
              role="radio"
              aria-checked={selectedShopCategory === "all"}
              className={
                selectedShopCategory === "all"
                  ? "sub-chip selected"
                  : "sub-chip"
              }
              onClick={() => handleSelectShopCategory("all")}
            >
              All
            </button>
            {rootCategories.map((category) => {
              const checked = selectedShopCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  className={checked ? "sub-chip selected" : "sub-chip"}
                  onClick={() => handleSelectShopCategory(category.id)}
                >
                  {category.name}
                </button>
              );
            })}
          </div>

          <div
            className="subcategory-row shop-subcategory-radios"
            role="radiogroup"
            aria-label="সাবক্যাটাগরি ফিল্টার"
          >
            <span className="subcategory-filter-prompt">
              Filter by subcategory →
            </span>
            <button
              type="button"
              role="radio"
              aria-checked={selectedShopSubcategory === "all"}
              className={
                selectedShopSubcategory === "all"
                  ? "sub-chip selected"
                  : "sub-chip"
              }
              onClick={() => handleSelectShopSubcategory("all")}
            >
              All
            </button>
            {selectedShopCategory !== "all" &&
              activeSubcategories.map((subcategory) => {
                const checked = selectedShopSubcategory === subcategory.id;
                return (
                  <button
                    key={subcategory.id}
                    type="button"
                    role="radio"
                    aria-checked={checked}
                    className={checked ? "sub-chip selected" : "sub-chip"}
                    onClick={() => handleSelectShopSubcategory(subcategory.id)}
                  >
                    {subcategory.name}
                  </button>
                );
              })}
          </div>

          {shopProducts.length ? (
            <>
              <div className="product-grid cols-4-desktop-2-mobile">
                {displayedShopProducts.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    category={
                      categories.find((item) => item.id === product.categoryId)
                        ?.name ?? ""
                    }
                    index={index}
                    onOpen={() => openProduct(product)}
                    fastReveal={index >= SHOP_BATCH_SIZE}
                  />
                ))}
              </div>

              {hasMoreShopProducts ? (
                <div
                  style={{
                    position: "relative",
                    marginTop: "12px",
                    height: isPhone ? "110px" : "132px",
                    overflow: "hidden",
                    pointerEvents: "none",
                    userSelect: "none",
                  }}
                >
                  <div
                    className="product-grid cols-4-desktop-2-mobile"
                    aria-hidden="true"
                  >
                    {partialShopRowProducts.map((product, index) => (
                      <ProductCard
                        key={`partial-${product.id}`}
                        product={product}
                        category={
                          categories.find(
                            (item) => item.id === product.categoryId,
                          )?.name ?? ""
                        }
                        index={index}
                        onOpen={() => {}}
                        nonInteractive
                      />
                    ))}
                  </div>

                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      background:
                        "linear-gradient(180deg, rgba(255, 255, 255, 0.25) 0%, rgba(255, 255, 255, 0.88) 68%, rgba(255, 255, 255, 0.98) 100%)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      zIndex: 3,
                    }}
                  >
                    <button
                      type="button"
                      className="button-green"
                      onClick={() =>
                        setShopVisibleLimit((prev) => prev + SHOP_BATCH_SIZE)
                      }
                      style={{
                        pointerEvents: "auto",
                        padding: isPhone ? "9px 16px" : "11px 22px",
                        fontSize: isPhone ? "12.5px" : "13.5px",
                        boxShadow: "0 10px 24px rgba(10, 28, 22, 0.16)",
                        transition:
                          "background-color 0.14s ease-out, color 0.14s ease-out, transform 0.14s ease-out",
                      }}
                    >
                      আরো পণ্য দেখুন <ArrowRight size={15} />
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    marginTop: "22px",
                    textAlign: "center",
                    fontSize: "12.5px",
                    color: "var(--green, #0b241c)",
                    opacity: 0.72,
                  }}
                >
                  সব পণ্য লোড হয়েছে
                </div>
              )}
            </>
          ) : (
            <div className="empty-catalog">
              <ShoppingBag size={28} />
              <strong>এই ফিল্টারে কোনো পণ্য নেই</strong>
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  setSelectedShopCategory("all");
                  setSelectedShopSubcategory("all");
                  setQuery("");
                }}
              >
                সব পণ্য দেখুন <ArrowRight size={15} />
              </button>
            </div>
          )}
        </section>
      </main>

      <OrganizedFooter
        isPhone={isPhone}
        isTablet={isTablet}
        isConfigured={isConfigured}
        sf={sf}
        rootCategories={rootCategories}
        contactAddress={contactAddress}
        contactPhone={contactPhone}
        contactEmail={contactEmail}
        visibleSocialLinks={visibleSocialLinks}
        onSelectCategory={chooseCategoryFromCardOrFooter}
        onSelectAllCategories={() => {
          setActiveNav("shop");
          setSelectedShopCategory("all");
          setSelectedShopSubcategory("all");
          setQuery("");
          setSearchOpen(false);
          document
            .getElementById("shop")
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
        onOpenPolicy={setActivePolicy}
        renderMultiline={renderMultilineText}
      />

      {activePolicy && (
        <PolicyModal
          policy={activePolicy}
          onClose={() => setActivePolicy(null)}
        />
      )}
      {trackOpen && (
        <TrackOrderModal
          onClose={() => setTrackOpen(false)}
          onTrack={trackOrder}
        />
      )}
      {!hideFloatingCart && (
        <div
          style={{
            position: "fixed",
            right: "20px",
            bottom: "20px",
            zIndex: 950,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "10px",
          }}
        >
          <button
            type="button"
            className="floating-scroll-top-btn"
            aria-label="পেজের একদম উপরে যান"
            title="একদম উপরে যান"
            onClick={scrollToTop}
            style={{
              position: "relative",
              right: "auto",
              bottom: "auto",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: "40px",
              height: "40px",
              borderRadius: "999px",
              border: "1px solid var(--gold, #c9a86a)",
              backgroundColor: "var(--green, #0b241c)",
              color: "var(--gold, #c9a86a)",
              boxShadow: "0 8px 20px rgba(10, 28, 22, 0.22)",
              cursor: "pointer",
            }}
          >
            <ArrowUp size={18} strokeWidth={2.2} />
          </button>

          <button
            type="button"
            className="floating-cart-btn"
            aria-label={`কার্ট খুলুন, ${cartCount}টি পণ্য`}
            onClick={() => {
              setCartOpen(true);
              setCartStage("items");
            }}
            style={{
              position: "relative",
              right: "auto",
              bottom: "auto",
            }}
          >
            <ShoppingBag size={20} strokeWidth={2} />
            <span className="floating-cart-badge">{cartCount}</span>
          </button>
        </div>
      )}

      {selectedProduct && (
        <ProductModal
          product={selectedProduct}
          category={
            categories.find((item) => item.id === selectedProduct.categoryId)
              ?.name ?? ""
          }
          selectedSize={selectedSize}
          selectedQuantity={selectedQuantity}
          onSize={(size) => handleSelectSize(selectedProduct, size)}
          onQuantity={setSelectedQuantity}
          onClose={() => setSelectedProduct(null)}
          onAdd={addProductToCart}
        />
      )}
      {cartOpen && (
        <CartDrawer
          items={cartProducts}
          subtotal={subtotal}
          cartCount={cartCount}
          stage={cartStage}
          receipt={receipt}
          onStage={setCartStage}
          onClose={() => setCartOpen(false)}
          onQuantity={setCartQuantity}
          onRemove={removeFromCart}
          onOrder={submitOrder}
        />
      )}
      {toast && (
        <div className="toast-message">
          <Check size={16} />
          {toast}
        </div>
      )}
    </div>
  );
}

function ProductCardBagButton({
  disabled,
  onOpen,
  tabIndex,
}: {
  disabled: boolean;
  onOpen: () => void;
  tabIndex?: number;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <button
      type="button"
      tabIndex={tabIndex}
      disabled={disabled}
      onClick={onOpen}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-label="শপিং ব্যাগে যুক্ত করতে সাইজ বেছে নিন"
      title={disabled ? "স্টক শেষ" : "সাইজ বেছে নিন"}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: "34px",
        height: "34px",
        borderRadius: "8px",
        border: `1px solid ${
          disabled
            ? "#cbd5e1"
            : hovered
              ? "var(--gold, #c9a86a)"
              : "var(--green, #0b241c)"
        }`,
        backgroundColor: disabled
          ? "#f1f5f9"
          : hovered
            ? "var(--gold, #c9a86a)"
            : "var(--green, #0b241c)",
        color: disabled
          ? "#94a3b8"
          : hovered
            ? "var(--green, #0b241c)"
            : "var(--gold, #c9a86a)",
        cursor: disabled ? "not-allowed" : "pointer",
        transition:
          "background-color 0.14s ease-out, color 0.14s ease-out, border-color 0.14s ease-out, transform 0.14s ease-out",
        transform: hovered && !disabled ? "translateY(-1px)" : "translateY(0)",
        flexShrink: 0,
      }}
    >
      <ShoppingBag size={16} strokeWidth={2} />
    </button>
  );
}

function ProductCard({
  product,
  category,
  index,
  onOpen,
  nonInteractive = false,
  fastReveal = false,
}: {
  product: Product;
  category: string;
  index: number;
  onOpen: () => void;
  nonInteractive?: boolean;
  fastReveal?: boolean;
}) {
  const [revealed, setRevealed] = useState(!fastReveal);
  const totalStock = stockCount(product);
  const displaySize = defaultAvailableSize(product);
  const { price, compareAt } = getProductPriceForSize(product, displaySize);
  const handleTrigger = () => {
    if (!nonInteractive) onOpen();
  };

  useEffect(() => {
    if (!fastReveal) {
      setRevealed(true);
      return;
    }
    const frame = requestAnimationFrame(() => setRevealed(true));
    return () => cancelAnimationFrame(frame);
  }, [fastReveal]);

  return (
    <article
      className="product-card"
      style={{
        animationDelay: fastReveal ? "0ms" : `${index * 20}ms`,
        animationDuration: fastReveal ? "140ms" : undefined,
        opacity: revealed ? 1 : 0,
        transform: revealed ? "translateY(0)" : "translateY(6px)",
        transition: "opacity 140ms ease-out, transform 140ms ease-out",
        display: "flex",
        flexDirection: "column",
        minWidth: 0,
      }}
    >
      <button
        type="button"
        tabIndex={nonInteractive ? -1 : undefined}
        className="product-image-button"
        onClick={handleTrigger}
        aria-label={`${product.name} বিস্তারিত`}
        style={{ width: "100%", display: "block" }}
      >
        <div
          className="product-image-wrap"
          style={{
            aspectRatio: "4 / 5",
            width: "100%",
            overflow: "hidden",
            position: "relative",
          }}
        >
          <img
            className="product-image"
            src={product.image}
            alt={product.name}
            loading="lazy"
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "center top",
              display: "block",
            }}
          />
          {product.isNew && (
            <span className="product-label new-label">NEW ARRIVAL</span>
          )}
          {totalStock < 1 && <span className="soldout-label">স্টক শেষ</span>}
          <span className="product-hover-arrow">
            <ArrowUpRight size={17} />
          </span>
        </div>
      </button>
      <div className="product-meta">
        <span>{category}</span>
        <span>{totalStock < 1 ? "স্টক নেই" : `স্টক ${totalStock}`}</span>
      </div>
      <button
        type="button"
        tabIndex={nonInteractive ? -1 : undefined}
        className="product-name"
        onClick={handleTrigger}
      >
        {product.name}
      </button>
      <div className="product-price">
        <strong>{money(price)}</strong>
        {compareAt !== undefined && <del>{money(compareAt)}</del>}
        <ProductCardBagButton
          disabled={totalStock < 1}
          onOpen={handleTrigger}
          tabIndex={nonInteractive ? -1 : undefined}
        />
      </div>
    </article>
  );
}

function ProductModal({
  product,
  category,
  selectedSize,
  selectedQuantity,
  onSize,
  onQuantity,
  onClose,
  onAdd,
}: {
  product: Product;
  category: string;
  selectedSize: string;
  selectedQuantity: number;
  onSize: (size: string) => void;
  onQuantity: (quantity: number) => void;
  onClose: () => void;
  onAdd: () => void;
}) {
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [detailsExpanded, setDetailsExpanded] = useState(false);
  const isPhone = useIsPhoneViewport();

  useEffect(() => {
    setDetailsExpanded(false);
  }, [product.id]);

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (sizeGuideOpen) setSizeGuideOpen(false);
        else onClose();
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onClose, sizeGuideOpen]);

  const freeSize = isFreeSizeProduct(product);
  const sizes = freeSize
    ? [FREE_SIZE_LABEL]
    : sortSizes(Object.keys(product.stock));
  const guide = freeSize ? undefined : product.sizeGuide;
  const activePricing = getProductPriceForSize(
    product,
    selectedSize || defaultAvailableSize(product),
  );
  const availableStock = selectedSize ? (product.stock[selectedSize] ?? 0) : 0;
  const effectiveQuantity =
    availableStock < 1
      ? 0
      : Math.min(Math.max(1, selectedQuantity || 1), availableStock);

  const rawDescription = product.description || "";
  const isLongDescription =
    rawDescription.length > 68 || rawDescription.includes("\n");

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      style={
        isPhone
          ? {
              padding: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
            }
          : {
              padding: "16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
            }
      }
    >
      <section
        className="product-modal"
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
        style={
          isPhone
            ? {
                width: "95vw",
                maxWidth: "95vw",
                height: "95dvh",
                maxHeight: "95dvh",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                padding: "10px",
                gap: "8px",
                position: "relative",
                boxSizing: "border-box",
              }
            : {
                width: "min(900px, 92vw)",
                maxWidth: "92vw",
                height: "min(84vh, 620px)",
                maxHeight: "84vh",
                overflow: "hidden",
                display: "grid",
                gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.15fr)",
                alignItems: "stretch",
                position: "relative",
                boxSizing: "border-box",
              }
        }
      >
        <button
          type="button"
          className="modal-close icon-button"
          onClick={onClose}
          aria-label="বন্ধ"
          style={
            isPhone
              ? {
                  position: "absolute",
                  top: "14px",
                  right: "14px",
                  zIndex: 10,
                  width: "28px",
                  height: "28px",
                }
              : {
                  position: "absolute",
                  top: "14px",
                  right: "14px",
                  zIndex: 10,
                }
          }
        >
          <X size={18} />
        </button>

        <div
          className="modal-product-image"
          style={
            isPhone
              ? {
                  flex: "0 0 auto",
                  width: "100%",
                  height: detailsExpanded ? "20dvh" : "28dvh",
                  overflow: "hidden",
                  borderRadius: "10px",
                  transition: "height 0.2s ease",
                }
              : {
                  width: "100%",
                  height: "100%",
                  minHeight: 0,
                  overflow: "hidden",
                }
          }
        >
          <img
            src={product.image}
            alt={product.name}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "center center",
              display: "block",
            }}
          />
        </div>

        <div
          className="modal-product-info"
          style={
            isPhone
              ? {
                  flex: "1 1 auto",
                  minHeight: 0,
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "6px",
                  padding: "2px 0",
                }
              : {
                  height: "100%",
                  minHeight: 0,
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "10px",
                  boxSizing: "border-box",
                }
          }
        >
          <div
            style={
              isPhone
                ? { display: "grid", gap: "2px" }
                : { display: "grid", gap: "4px" }
            }
          >
            <span
              className="eyebrow"
              style={isPhone ? { fontSize: "9px" } : undefined}
            >
              {category} · MEN'S SIGNATURE
            </span>
            <h2
              style={
                isPhone
                  ? {
                      fontSize: "16px",
                      lineHeight: 1.2,
                      margin: 0,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }
                  : {
                      margin: 0,
                      lineHeight: 1.25,
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical" as const,
                      overflow: "hidden",
                    }
              }
            >
              {product.name}
            </h2>
            <div
              className="modal-price"
              style={isPhone ? { fontSize: "15px", margin: 0 } : { margin: 0 }}
            >
              ৳{new Intl.NumberFormat("en-BD").format(activePricing.price)}{" "}
              {activePricing.compareAt !== undefined && (
                <del>
                  ৳
                  {new Intl.NumberFormat("en-BD").format(
                    activePricing.compareAt,
                  )}
                </del>
              )}
            </div>
          </div>

          <div style={{ minHeight: 0 }}>
            <p
              style={
                isPhone
                  ? {
                      margin: 0,
                      whiteSpace: "pre-line",
                      fontSize: "11.5px",
                      lineHeight: 1.35,
                      ...(detailsExpanded
                        ? {
                            maxHeight: "6.75em",
                            overflowY: "auto" as const,
                          }
                        : {
                            display: "-webkit-box",
                            WebkitLineClamp: 1,
                            WebkitBoxOrient: "vertical" as const,
                            overflow: "hidden",
                          }),
                    }
                  : {
                      margin: 0,
                      whiteSpace: "pre-line",
                      fontSize: "14px",
                      lineHeight: 1.45,
                      ...(detailsExpanded
                        ? {
                            maxHeight: "8.7em",
                            overflowY: "auto" as const,
                          }
                        : {
                            display: "-webkit-box",
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical" as const,
                            overflow: "hidden",
                          }),
                    }
              }
            >
              {rawDescription}
            </p>
            {isLongDescription && (
              <button
                type="button"
                onClick={() => setDetailsExpanded((prev) => !prev)}
                style={{
                  background: "none",
                  border: "none",
                  padding: "1px 0",
                  fontSize: isPhone ? "11px" : "12.5px",
                  fontWeight: 600,
                  color: "var(--green, #0b241c)",
                  textDecoration: "underline",
                  cursor: "pointer",
                  display: "inline-block",
                }}
              >
                {detailsExpanded ? "See less" : "See more"}
              </button>
            )}
          </div>

          <div
            style={
              isPhone
                ? { display: "grid", gap: "4px" }
                : { display: "grid", gap: "6px" }
            }
          >
            <div
              className="size-heading"
              style={isPhone ? { margin: 0, fontSize: "12px" } : { margin: 0 }}
            >
              <strong>{freeSize ? FREE_SIZE_LABEL : "সাইজ বেছে নিন"}</strong>
              <button
                type="button"
                className="text-link"
                onClick={() => setSizeGuideOpen(true)}
                style={isPhone ? { fontSize: "11.5px" } : undefined}
              >
                সাইজ গাইড
              </button>
            </div>

            <div
              className="size-options"
              style={
                isPhone
                  ? {
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "5px",
                      margin: 0,
                    }
                  : {
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "6px",
                      margin: 0,
                    }
              }
            >
              {sizes.map((size) => {
                const count = product.stock[size] ?? 0;
                return (
                  <button
                    type="button"
                    key={size}
                    disabled={count < 1}
                    className={
                      selectedSize === size
                        ? "size-option selected"
                        : "size-option"
                    }
                    onClick={() => onSize(size)}
                    style={
                      isPhone
                        ? {
                            padding: "4px 8px",
                            fontSize: "11px",
                            minHeight: "26px",
                          }
                        : undefined
                    }
                  >
                    {size}
                    {count < 1 && <span className="size-out">শেষ</span>}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            style={
              isPhone
                ? {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "8px",
                  }
                : {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "12px",
                  }
            }
          >
            <div
              className="modal-quantity-block"
              style={
                isPhone
                  ? {
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      margin: 0,
                    }
                  : {
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      margin: 0,
                    }
              }
            >
              <div
                className="modal-quantity-label"
                style={isPhone ? { fontSize: "11.5px" } : undefined}
              >
                Quantity
              </div>
              <div
                className="modal-quantity-box"
                style={isPhone ? { height: "28px" } : undefined}
              >
                <button
                  type="button"
                  disabled={!selectedSize || effectiveQuantity <= 1}
                  onClick={() => onQuantity(Math.max(1, effectiveQuantity - 1))}
                  aria-label="পরিমাণ কমান"
                >
                  <Minus size={13} />
                </button>
                <span style={isPhone ? { fontSize: "12px" } : undefined}>
                  {effectiveQuantity}
                </span>
                <button
                  type="button"
                  disabled={
                    !selectedSize || effectiveQuantity >= availableStock
                  }
                  onClick={() =>
                    onQuantity(Math.min(availableStock, effectiveQuantity + 1))
                  }
                  aria-label="পরিমাণ বাড়ান"
                >
                  <Plus size={13} />
                </button>
              </div>
            </div>

            <div
              className="stock-caption"
              style={isPhone ? { margin: 0, fontSize: "11px" } : { margin: 0 }}
            >
              {selectedSize
                ? `${selectedSize} সাইজে ${availableStock}টি স্টক আছে`
                : "সাইজ নির্বাচন করুন"}
            </div>
          </div>

          <button
            type="button"
            className="button-green modal-add"
            disabled={
              !selectedSize || availableStock < 1 || effectiveQuantity < 1
            }
            onClick={onAdd}
            style={
              isPhone
                ? {
                    width: "100%",
                    minHeight: "36px",
                    padding: "6px 10px",
                    fontSize: "12.5px",
                    margin: 0,
                  }
                : {
                    width: "100%",
                    margin: 0,
                  }
            }
          >
            কার্টে যোগ করুন <ShoppingBag size={15} />
          </button>

          <div
            className="modal-service"
            style={
              isPhone
                ? {
                    margin: 0,
                    fontSize: "10.5px",
                    gap: "8px",
                    paddingTop: "2px",
                  }
                : {
                    margin: 0,
                  }
            }
          >
            <span>
              <Truck size={13} /> সারা দেশে ডেলিভারি
            </span>
            <span>
              <ShieldCheck size={13} /> ক্যাশ অন ডেলিভারি
            </span>
          </div>
        </div>
      </section>

      {sizeGuideOpen && (
        <div
          className="modal-backdrop"
          style={{ zIndex: 1200, padding: isPhone ? "12px" : "20px" }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSizeGuideOpen(false);
          }}
        >
          <section
            className="admin-modal size-guide-card"
            role="dialog"
            aria-modal="true"
            aria-label="সাইজ গাইড"
            style={{
              width: isPhone ? "95vw" : "min(620px, 92vw)",
              maxWidth: isPhone ? "95vw" : "92vw",
              height: "auto",
              maxHeight: "90dvh",
              padding: isPhone ? "14px 14px 16px" : "20px 22px 22px",
              position: "relative",
              overflow: "hidden",
              boxSizing: "border-box",
            }}
          >
            <button
              type="button"
              className="icon-button"
              onClick={() => setSizeGuideOpen(false)}
              aria-label="বন্ধ"
              style={{
                position: "absolute",
                top: "12px",
                right: "12px",
                zIndex: 15,
                width: "30px",
                height: "30px",
                borderRadius: "50%",
                backgroundColor: "#ffffff",
                border: "1px solid #d1d5db",
              }}
            >
              <X size={17} />
            </button>

            <div
              className="admin-modal-header"
              style={{
                display: "block",
                paddingBottom: isPhone ? "8px" : "10px",
                paddingRight: "40px",
                borderBottom: "none",
                minWidth: 0,
              }}
            >
              <span
                className="eyebrow"
                style={{ fontSize: isPhone ? "10px" : "11px" }}
              >
                SIZE GUIDE (inch)
              </span>
              <h2
                style={{
                  margin: "4px 0 0",
                  fontSize: isPhone ? "16px" : "20px",
                  lineHeight: 1.25,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {product.name}
              </h2>
            </div>

            <div
              className="size-guide-table-wrap"
              style={{
                marginTop: isPhone ? "4px" : "6px",
                overflowX: "auto",
                boxSizing: "border-box",
              }}
            >
              {freeSize ? (
                <p
                  style={{
                    padding: "10px 4px",
                    margin: 0,
                    opacity: 0.8,
                    textAlign: "center",
                    fontSize: isPhone ? "12px" : "13px",
                  }}
                >
                  এই পণ্যের কোনো সাইজ ভ্যারিয়েন্ট হয় না।
                </p>
              ) : guide && guide.measurements.length > 0 && sizes.length > 0 ? (
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    fontSize: isPhone ? "11.5px" : "13px",
                    textAlign: "center",
                  }}
                >
                  <thead>
                    <tr>
                      <th
                        style={{
                          textAlign: "center",
                          padding: isPhone ? "7px 5px" : "8px 8px",
                          borderBottom: "1px solid #e5e7eb",
                          borderRight: "1px solid #f3f4f6",
                          whiteSpace: "nowrap",
                        }}
                      >
                        সাইজ
                      </th>
                      {guide.measurements.map((m, idx) => (
                        <th
                          key={m}
                          style={{
                            textAlign: "center",
                            padding: isPhone ? "7px 5px" : "8px 8px",
                            borderBottom: "1px solid #e5e7eb",
                            borderRight:
                              idx < guide.measurements.length - 1
                                ? "1px solid #f3f4f6"
                                : "none",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {m}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sizes.map((s, rowIdx) => {
                      const isLastRow = rowIdx === sizes.length - 1;
                      return (
                        <tr key={s}>
                          <td
                            style={{
                              textAlign: "center",
                              padding: isPhone ? "7px 5px" : "8px 8px",
                              fontWeight: 600,
                              borderBottom: isLastRow
                                ? "none"
                                : "1px solid #f3f4f6",
                              borderRight: "1px solid #f3f4f6",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {s}
                          </td>
                          {guide.measurements.map((m, colIdx) => (
                            <td
                              key={m}
                              style={{
                                textAlign: "center",
                                padding: isPhone ? "7px 5px" : "8px 8px",
                                borderBottom: isLastRow
                                  ? "none"
                                  : "1px solid #f3f4f6",
                                borderRight:
                                  colIdx < guide.measurements.length - 1
                                    ? "1px solid #f3f4f6"
                                    : "none",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {guide.rows?.[s]?.[m] || "—"}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <p
                  style={{
                    padding: "10px 4px",
                    margin: 0,
                    opacity: 0.75,
                    textAlign: "center",
                    fontSize: isPhone ? "12px" : "13px",
                  }}
                >
                  এই পণ্যের জন্য এখনো কোনো সাইজ গাইড যুক্ত করা হয়নি।
                </p>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function DistrictSearchSelect({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (district: string) => void;
  options: readonly string[];
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      window.setTimeout(() => searchInputRef.current?.focus(), 0);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((district) => district.toLowerCase().startsWith(q));
  }, [query, options]);

  const handleSelect = (district: string) => {
    onChange(district);
    setOpen(false);
    setQuery("");
  };

  return (
    <div ref={containerRef} style={{ position: "relative", width: "100%" }}>
      {/* আগের মতোই সিলেক্ট বাটন */}
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="জেলা / ডেলিভারি এরিয়া"
        onClick={() => setOpen((prev) => !prev)}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "9px 11px",
          fontSize: "13px",
          textAlign: "left",
          background: "#ffffff",
          color: "var(--ink, #0b241c)",
          border: "1px solid var(--line, rgba(11, 36, 28, 0.22))",
          borderRadius: "8px",
          cursor: "pointer",
          boxSizing: "border-box",
        }}
      >
        <span>{value || "জেলা বেছে নিন"}</span>
        <ChevronDown
          size={15}
          aria-hidden="true"
          style={{
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 0.16s ease",
            opacity: 0.7,
            flexShrink: 0,
          }}
        />
      </button>

      {/* ড্রপডাউন খুললে ভেতরে সার্চ বক্স + অপশন লিস্ট */}
      {open && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            right: 0,
            background: "#ffffff",
            border: "1px solid var(--line, rgba(11, 36, 28, 0.2))",
            borderRadius: "8px",
            boxShadow: "0 10px 24px rgba(10, 28, 22, 0.14)",
            zIndex: 50,
            overflow: "hidden",
          }}
        >
          {/* ভেতরের সার্চ / ফিল্টার বক্স */}
          <div
            style={{
              padding: "6px",
              borderBottom: "1px solid var(--line, rgba(11, 36, 28, 0.12))",
              background: "var(--ivory, #fbfaf7)",
            }}
          >
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="জেলা খুঁজুন (যেমন: C, Cu)..."
              aria-label="জেলা খুঁজুন"
              style={{
                width: "100%",
                padding: "7px 10px",
                fontSize: "13px",
                margin: 0,
                background: "#ffffff",
                color: "var(--ink, #0b241c)",
                border: "1px solid var(--line, rgba(11, 36, 28, 0.22))",
                borderRadius: "6px",
                boxSizing: "border-box",
              }}
            />
          </div>

          <ul
            role="listbox"
            style={{
              maxHeight: "180px",
              overflowY: "auto",
              margin: 0,
              padding: "4px",
              listStyle: "none",
            }}
          >
            {filtered.length > 0 ? (
              filtered.map((district) => {
                const selected = district === value;
                return (
                  <li key={district}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => handleSelect(district)}
                      style={{
                        width: "100%",
                        textAlign: "left",
                        padding: "8px 10px",
                        fontSize: "13px",
                        border: "none",
                        borderRadius: "6px",
                        cursor: "pointer",
                        background: selected
                          ? "var(--green, #0b241c)"
                          : "transparent",
                        color: selected
                          ? "var(--gold, #c9a86a)"
                          : "var(--green, #0b241c)",
                        fontWeight: selected ? 600 : 400,
                      }}
                    >
                      {district}
                    </button>
                  </li>
                );
              })
            ) : (
              <li
                style={{
                  padding: "8px 10px",
                  fontSize: "12.5px",
                  color: "#6b7280",
                  textAlign: "center",
                }}
              >
                কোনো জেলা পাওয়া যায়নি
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

function CartDrawer({
  items,
  subtotal,
  cartCount,
  stage,
  receipt,
  onStage,
  onClose,
  onQuantity,
  onRemove,
  onOrder,
}: {
  items: { line: CartLine; product: Product; unitPrice: number }[];
  subtotal: number;
  cartCount: number;
  stage: "items" | "checkout" | "success";
  receipt: { id: string; total: number } | null;
  onStage: (stage: "items" | "checkout" | "success") => void;
  onClose: () => void;
  onQuantity: (productId: string, size: string, quantity: number) => void;
  onRemove: (productId: string, size: string) => void;
  onOrder: (customer: Customer) => Promise<string>;
}) {
  const [customer, setCustomer] = useState<Customer>({
    name: "",
    phone: "",
    district: "Dhaka(Inside City)",
    address: "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const isPhone = useIsPhoneViewport();
  const shipping = getShippingFee(customer.district);
  const update = (key: keyof Customer, value: string) =>
    setCustomer((current) => ({ ...current, [key]: value }));
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      setError(await onOrder(customer));
    } catch {
      setError(
        "সংযোগে সমস্যা হয়েছে। অর্ডার জমা হয়েছে কি না যাচাই করে আবার চেষ্টা করুন।",
      );
    } finally {
      setSaving(false);
    }
  };
  return (
    <div
      className="cart-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside
        className={
          stage === "checkout"
            ? "cart-drawer cart-drawer--checkout"
            : "cart-drawer"
        }
        role="dialog"
        aria-modal="true"
        aria-label="শপিং কার্ট"
      >
        <div className="drawer-header" style={{ flexShrink: 0 }}>
          <div>
            <span className="eyebrow">MEN'S SIGNATURE</span>
            <h2>
              {stage === "success"
                ? "অর্ডার সম্পন্ন"
                : stage === "checkout"
                  ? "ডেলিভারি তথ্য"
                  : "আপনার কার্ট"}
            </h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="বন্ধ">
            <X size={18} />
          </button>
        </div>
        {stage === "success" ? (
          <div className="order-success">
            <div className="success-mark">
              <Check size={30} />
            </div>
            <span className="eyebrow">THANK YOU FOR YOUR ORDER</span>
            <h3>অর্ডারটি নেওয়া হয়েছে।</h3>
            <p>
              অর্ডার নম্বর <strong>{receipt?.id}</strong>
            </p>
            <div className="receipt-box">
              <span>পেমেন্ট</span>
              <strong>Cash on Delivery</strong>
              <span>মোট পরিশোধযোগ্য</span>
              <strong>{money(receipt?.total ?? 0)}</strong>
            </div>
            <p className="success-note">
              ডেলিভারির সময় পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন।
            </p>
            <button className="button-green" onClick={onClose}>
              শপিং চালিয়ে যান <ArrowRight size={16} />
            </button>
          </div>
        ) : stage === "checkout" ? (
          <form
            className="checkout-form checkout-form--compact"
            onSubmit={submit}
            style={{
              flex: "1 1 auto",
              minHeight: 0,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              overflow: "hidden",
              padding: isPhone ? "10px 14px 0" : "18px 22px 0",
              margin: 0,
              gap: isPhone ? "8px" : "16px",
              boxSizing: "border-box",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: isPhone ? "10px" : "12px",
                flexShrink: 0,
              }}
            >
              <button
                type="button"
                className="back-to-cart"
                onClick={() => onStage("items")}
                style={{
                  margin: 0,
                  padding: 0,
                  alignSelf: "flex-start",
                  fontSize: "12px",
                }}
              >
                ← কার্টে ফিরে যান
              </button>

              <p
                className="checkout-intro"
                style={{
                  margin: 0,
                  fontSize: "12px",
                }}
              >
                যোগাযোগ ও ডেলিভারি ঠিকানা নিচে লিখুন
              </p>

              <label
                style={{
                  margin: 0,
                  display: "flex",
                  flexDirection: "column",
                  gap: "4px",
                  fontSize: "12.5px",
                }}
              >
                আপনার নাম
                <input
                  required
                  minLength={2}
                  value={customer.name}
                  onChange={(event) => update("name", event.target.value)}
                  placeholder="পুরো নাম"
                  style={{
                    padding: "9px 11px",
                    fontSize: "13px",
                    margin: 0,
                    width: "100%",
                    boxSizing: "border-box",
                  }}
                />
              </label>

              <label
                style={{
                  margin: 0,
                  display: "flex",
                  flexDirection: "column",
                  gap: "4px",
                  fontSize: "12.5px",
                }}
              >
                মোবাইল নম্বর
                <input
                  required
                  inputMode="tel"
                  pattern="[+0-9 ()-]{10,17}"
                  value={customer.phone}
                  onChange={(event) => update("phone", event.target.value)}
                  placeholder="01XXXXXXXXX"
                  style={{
                    padding: "9px 11px",
                    fontSize: "13px",
                    margin: 0,
                    width: "100%",
                    boxSizing: "border-box",
                  }}
                />
              </label>

              <label
                style={{
                  margin: 0,
                  display: "flex",
                  flexDirection: "column",
                  gap: "4px",
                  fontSize: "12.5px",
                }}
              >
                জেলা / ডেলিভারি এরিয়া
                <DistrictSearchSelect
                  value={customer.district}
                  onChange={(district) => update("district", district)}
                  options={BANGLADESH_DISTRICTS}
                />
              </label>

              <label
                style={{
                  margin: 0,
                  display: "flex",
                  flexDirection: "column",
                  gap: "4px",
                  fontSize: "12.5px",
                }}
              >
                সম্পূর্ণ ঠিকানা
                <textarea
                  required
                  minLength={8}
                  rows={2}
                  value={customer.address}
                  onChange={(event) => update("address", event.target.value)}
                  placeholder="বাসা, সড়ক, এলাকা"
                  style={{
                    padding: "8px 11px",
                    fontSize: "13px",
                    lineHeight: 1.4,
                    resize: "none",
                    margin: 0,
                    width: "100%",
                    boxSizing: "border-box",
                  }}
                />
              </label>

              {error && (
                <div
                  className="form-error"
                  style={{
                    margin: 0,
                    padding: "7px 10px",
                    fontSize: "12px",
                  }}
                >
                  {error}
                </div>
              )}
            </div>

            <div
              className="cart-bottom"
              style={{
                marginTop: "auto",
                marginLeft: isPhone ? "-16px" : "-22px",
                marginRight: isPhone ? "-16px" : "-22px",
                padding: isPhone ? "12px 16px 16px" : "14px 22px 20px",
                flexShrink: 0,
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                boxSizing: "border-box",
              }}
            >
              <div
                className="payment-choice"
                style={{
                  margin: 0,
                  padding: "9px 12px",
                  borderRadius: "6px",
                }}
              >
                <span className="payment-dot" />
                <div style={{ display: "grid", gap: "2px" }}>
                  <strong style={{ fontSize: "12.5px" }}>
                    Cash on Delivery
                  </strong>
                  <small style={{ fontSize: "11px" }}>
                    পণ্য হাতে পেয়ে পেমেন্ট করুন
                  </small>
                </div>
                <span style={{ fontSize: "11px" }}>COD</span>
              </div>

              <div
                style={{
                  display: "grid",
                  gap: "4px",
                  padding: "8px 0 2px",
                }}
              >
                <div
                  className="summary-row"
                  style={{ margin: 0, padding: "1px 0", fontSize: "12.5px" }}
                >
                  <span>পণ্য মূল্য</span>
                  <strong>{money(subtotal)}</strong>
                </div>
                <div
                  className="summary-row"
                  style={{ margin: 0, padding: "1px 0", fontSize: "12.5px" }}
                >
                  <span>ডেলিভারি চার্জ</span>
                  <strong>{money(shipping)}</strong>
                </div>
                <div
                  className="summary-row total-row"
                  style={{
                    margin: "2px 0 0",
                    paddingTop: "6px",
                    fontSize: "14px",
                  }}
                >
                  <span>সর্বমোট</span>
                  <strong>{money(subtotal + shipping)}</strong>
                </div>
              </div>

              <button
                className="button-green checkout-submit"
                type="submit"
                disabled={saving || cartCount === 0}
                style={{
                  margin: "2px 0 0",
                  width: "100%",
                }}
              >
                {saving ? "অর্ডার হচ্ছে..." : "অর্ডার নিশ্চিত করুন"}{" "}
                <ArrowRight size={16} />
              </button>
              <small
                className="checkout-safe"
                style={{
                  margin: 0,
                  padding: 0,
                  fontSize: "11px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "4px",
                }}
              >
                <ShieldCheck size={12} /> আপনার তথ্য শুধু অর্ডার সম্পন্ন করতে
                ব্যবহার হবে।
              </small>
            </div>
          </form>
        ) : (
          <>
            <div className="cart-items">
              {items.length ? (
                items.map(({ line, product, unitPrice }) => (
                  <div
                    className="cart-line"
                    key={`${line.productId}-${line.size}`}
                  >
                    <img src={product.image} alt={product.name} />
                    <div className="cart-line-info">
                      <span className="eyebrow">SIZE {line.size}</span>
                      <strong>{product.name}</strong>
                      <b>{money(unitPrice)}</b>
                      <div className="quantity-stepper">
                        <button
                          onClick={() =>
                            onQuantity(product.id, line.size, line.quantity - 1)
                          }
                          aria-label="পরিমাণ কমান"
                        >
                          <Minus size={13} />
                        </button>
                        <span>{line.quantity}</span>
                        <button
                          onClick={() =>
                            onQuantity(product.id, line.size, line.quantity + 1)
                          }
                          disabled={
                            line.quantity >= (product.stock[line.size] ?? 0)
                          }
                          aria-label="পরিমাণ বাড়ান"
                        >
                          <Plus size={13} />
                        </button>
                        <button
                          className="remove-line"
                          onClick={() => onRemove(product.id, line.size)}
                          aria-label="পণ্য সরান"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="cart-empty">
                  <ShoppingBag size={31} />
                  <strong>আপনার কার্ট এখনো খালি</strong>
                  <span>পছন্দের পণ্যটি খুঁজে নিন।</span>
                  <button className="text-link" onClick={onClose}>
                    পণ্য দেখুন <ArrowRight size={15} />
                  </button>
                </div>
              )}
            </div>
            {items.length > 0 && (
              <div className="cart-bottom">
                <div className="cart-shipping-note">
                  <Truck size={16} /> Inside Dhaka ৳৮০ · Outside Dhaka ৳১১০ ·
                  বাকি জেলা ৳১৩০
                </div>
                <div className="summary-row">
                  <span>সাবটোটাল</span>
                  <strong>{money(subtotal)}</strong>
                </div>
                <small className="cart-tax-note">
                  ডেলিভারি চার্জ পরবর্তী ধাপে যোগ হবে।
                </small>
                <button
                  className="button-green checkout-submit"
                  onClick={() => onStage("checkout")}
                >
                  চেকআউটে যান <ArrowRight size={17} />
                </button>
              </div>
            )}
          </>
        )}
      </aside>
    </div>
  );
}

const ORDER_TRACK_STEPS: {
  status: Exclude<OrderStatus, "cancelled">;
  label: string;
  icon: "pending" | "confirmed" | "packed" | "shipped" | "delivered";
}[] = [
  { status: "pending", label: "অর্ডার গৃহীত", icon: "pending" },
  { status: "confirmed", label: "নিশ্চিত", icon: "confirmed" },
  { status: "packed", label: "প্যাকিং", icon: "packed" },
  { status: "shipped", label: "পাঠানো হয়েছে", icon: "shipped" },
  { status: "delivered", label: "ডেলিভারি সম্পন্ন", icon: "delivered" },
];

function TrackStepIcon({
  icon,
}: {
  icon: "pending" | "confirmed" | "packed" | "shipped" | "delivered";
}) {
  switch (icon) {
    case "pending":
      return <Clock size={16} />;
    case "confirmed":
      return <CheckCircle2 size={16} />;
    case "packed":
      return <Box size={16} />;
    case "shipped":
      return <Truck size={16} />;
    case "delivered":
      return <PackageCheck size={16} />;
  }
}

function TrackOrderModal({
  onClose,
  onTrack,
}: {
  onClose: () => void;
  onTrack: (orderId: string) => Promise<TrackedOrder | null>;
}) {
  const [orderId, setOrderId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [tracked, setTracked] = useState<TrackedOrder | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!orderId.trim()) return;
    setLoading(true);
    setError("");
    try {
      const result = await onTrack(orderId);
      if (!result) {
        setTracked(null);
        setError("এই অর্ডার আইডি দিয়ে কোনো অর্ডার পাওয়া যায়নি।");
      } else {
        setTracked(result);
      }
    } catch {
      setError("অর্ডার স্ট্যাটাস আনা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  };

  const currentIndex =
    tracked && tracked.status !== "cancelled"
      ? ORDER_TRACK_STEPS.findIndex((s) => s.status === tracked.status)
      : -1;

  return (
    <div
      className="modal-backdrop"
      style={{ zIndex: 1300 }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className="admin-modal track-modal"
        role="dialog"
        aria-modal="true"
        aria-label="অর্ডার ট্র্যাক করুন"
      >
        <div className="admin-modal-header">
          <div>
            <span className="eyebrow">ORDER TRACKING</span>
            <h2>অর্ডার ট্র্যাক করুন</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="বন্ধ"
          >
            <X size={18} />
          </button>
        </div>

        <form className="track-form" onSubmit={handleSubmit}>
          <input
            type="text"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            placeholder="অর্ডার আইডি লিখুন (যেমন: ORD-...)"
            required
          />
          <button type="submit" className="button-green" disabled={loading}>
            {loading ? "খোঁজা হচ্ছে..." : "স্ট্যাটাস দেখুন"}
          </button>
        </form>

        {error && <div className="form-error">{error}</div>}

        {tracked && (
          <div className="track-result">
            <div className="track-meta">
              <div>
                <strong>#{tracked.id}</strong>
                <small>{tracked.district}</small>
              </div>
              <strong>{money(tracked.total)}</strong>
            </div>

            {tracked.status === "cancelled" ? (
              <div className="track-cancelled">
                <XCircle size={18} />
                <span>এই অর্ডারটি বাতিল করা হয়েছে।</span>
              </div>
            ) : (
              <div className="track-stepper" role="list">
                {ORDER_TRACK_STEPS.map((step, idx) => {
                  const isCompleted = idx < currentIndex;
                  const isCurrent = idx === currentIndex;
                  const stateClass = isCompleted
                    ? "is-completed"
                    : isCurrent
                      ? "is-current"
                      : "is-upcoming";

                  return (
                    <div
                      key={step.status}
                      role="listitem"
                      className={`track-step ${stateClass}`}
                    >
                      <div className="track-step-node">
                        {isCurrent && <span className="track-ripple" />}
                        <div className="track-step-circle">
                          {isCompleted ? (
                            <Check size={16} strokeWidth={2.6} />
                          ) : (
                            <TrackStepIcon icon={step.icon} />
                          )}
                        </div>
                        {idx < ORDER_TRACK_STEPS.length - 1 && (
                          <span
                            className={`track-step-line ${
                              idx < currentIndex ? "is-filled" : ""
                            }`}
                          />
                        )}
                      </div>
                      <span className="track-step-label">{step.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

export default function App() {
  return <AppContent />;
}
