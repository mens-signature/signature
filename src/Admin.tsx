import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  Boxes,
  Calculator,
  Check,
  ChevronDown,
  CircleDollarSign,
  ClipboardList,
  Copy,
  Download,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Package,
  Palette,
  Pencil,
  Phone,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  Wallet,
  X,
} from "lucide-react";
import AccountsSection from "./AccountsSection";
import {
  DEFAULT_FOOTER_POLICIES,
  DEFAULT_SOCIAL_LINKS,
  DEFAULT_STOREFRONT_SETTINGS,
  uploadBrandLogoFile,
  uploadStoreImageFile,
  removeUnusedStoreImages,
  type CategoryWithImage,
  useStore,
} from "./store";
import type {
  Category,
  MidBannerSettings,
  Order,
  OrderStatus,
  PolicyItemSettings,
  Product,
  SocialLinkItem,
  StorefrontSettings,
} from "./types";

type VariantPriceEntry = {
  price: number;
  compareAt?: number;
};

type ProductWithPriceVariants = Product & {
  hasPriceVariants?: boolean;
  priceVariants?: Record<string, VariantPriceEntry>;
};

const money = (value: number) =>
  `৳${new Intl.NumberFormat("en-BD").format(value)}`;
const totalStock = (product: Product) =>
  Object.values(product.stock).reduce((sum, count) => sum + count, 0);
const orderStatus: Record<OrderStatus, string> = {
  pending: "নতুন অর্ডার",
  confirmed: "নিশ্চিত",
  packed: "প্যাকিং",
  shipped: "পাঠানো হয়েছে",
  delivered: "ডেলিভারি সম্পন্ন",
  cancelled: "বাতিল",
};
const statusStyle: Record<OrderStatus, string> = {
  pending: "status-pending",
  confirmed: "status-confirmed",
  packed: "status-packed",
  shipped: "status-shipped",
  delivered: "status-delivered",
  cancelled: "status-cancelled",
};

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

function isFreeSizeOnlyStock(stock: Record<string, number>): boolean {
  const keys = Object.keys(stock);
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

function normalizePhoneForTel(rawPhone: string): string {
  const cleaned = rawPhone.replace(/[^+\d]/g, "");
  return cleaned || rawPhone.trim();
}

function buildWhatsAppUrl(rawPhone: string): string {
  let digits = rawPhone.replace(/\D/g, "");
  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }
  if (digits.startsWith("01") && digits.length === 11) {
    digits = `88${digits}`;
  }
  return `https://wa.me/${digits}`;
}
function escapeHtml(raw: string): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function printOrderInvoice(order: Order, settings: StorefrontSettings) {
  const brandName = settings.brandName || "MEN'S SIGNATURE";
  const brandMonogram = settings.brandMonogram || "MS";
  const brandLogoUrl = (settings.brandLogoUrl ?? "").trim();
  const contactPhone = (settings.contactPhone ?? "").trim();
  const contactEmail = (settings.contactEmail ?? "").trim();
  const contactAddress = (settings.contactAddress ?? "").trim();

  const formattedDate = new Intl.DateTimeFormat("bn-BD", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(order.createdAt));

  const itemRows = order.lines
    .map(
      (line, index) => `
      <tr>
        <td class="c">${index + 1}</td>
        <td>
          <div class="name">${escapeHtml(line.name)}</div>
          <div class="sub">সাইজ: ${escapeHtml(line.size)}</div>
        </td>
        <td class="c">${line.quantity}</td>
        <td class="r">${escapeHtml(money(line.unitPrice))}</td>
        <td class="r">${escapeHtml(money(line.unitPrice * line.quantity))}</td>
      </tr>
    `,
    )
    .join("");

  const logoBlock = brandLogoUrl
    ? `<img src="${escapeHtml(brandLogoUrl)}" alt="${escapeHtml(brandName)}" class="logo" />`
    : `<span class="mono">${escapeHtml(brandMonogram)}</span>`;

  const html = `<!doctype html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <style>
    @page { size: A4 portrait; margin: 0.5in; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body {
      margin: 0;
      font-family: "Hind Siliguri", "Noto Sans Bengali", Arial, sans-serif;
      color: #0b241c;
      background: #fff;
      font-size: 12px;
    }
    .sheet {
      border: 1px solid rgba(11, 36, 28, 0.25);
      padding: 24px;
      min-height: calc(11.69in - 1in - 2px);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      padding-bottom: 14px;
      border-bottom: 1.5px solid #0b241c;
    }
    .brand { display: flex; align-items: center; gap: 10px; }
    .logo { width: 36px; height: 36px; object-fit: contain; }
    .mono {
      width: 36px; height: 36px; display: inline-flex; align-items: center; justify-content: center;
      border: 1px solid #c9a86a; color: #0b241c; font-weight: 700; font-size: 13px;
    }
    .brand-name { font-size: 16px; font-weight: 700; letter-spacing: 0.05em; }
    .muted { color: #52645c; font-size: 11px; line-height: 1.5; }
    .meta { text-align: right; font-size: 11.5px; line-height: 1.55; }
    .tag {
      display: inline-block; font-size: 10px; letter-spacing: 0.18em; font-weight: 700;
      color: #0b241c; border-bottom: 1.5px solid #c9a86a; padding-bottom: 2px; margin-bottom: 6px;
    }
    .parties {
      display: grid; grid-template-columns: 1.3fr 0.7fr; gap: 20px;
      padding: 16px 0; border-bottom: 1px solid #e3e8e5;
    }
    .label {
      font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase;
      color: #8f723b; font-weight: 700; margin-bottom: 4px;
    }
    .name { font-weight: 600; color: #0b241c; }
    .sub { font-size: 10.5px; color: #64756d; }
    table { width: 100%; border-collapse: collapse; margin-top: 14px; }
    th {
      text-align: left; font-size: 10.5px; font-weight: 700; color: #0b241c;
      padding: 8px 6px; border-top: 1px solid #0b241c; border-bottom: 1px solid #c9a86a;
    }
    td { padding: 8px 6px; border-bottom: 1px solid #edf1ef; vertical-align: top; }
    tr { break-inside: avoid; page-break-inside: avoid; }
    .c { text-align: center; width: 56px; }
    .r { text-align: right; width: 100px; }
    .summary-wrap {
      display: flex; justify-content: space-between; align-items: flex-start; gap: 24px;
      margin-top: 18px; break-inside: avoid; page-break-inside: avoid;
    }
    .note { max-width: 340px; font-size: 11px; color: #52645c; line-height: 1.55; }
    .totals { width: 230px; font-size: 12px; }
    .row { display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px solid #edf1ef; }
    .grand {
      display: flex; justify-content: space-between; padding: 8px 0 4px;
      font-size: 13.5px; font-weight: 700; color: #0b241c; border-top: 1.5px solid #0b241c; margin-top: 4px;
    }
    .grand span:last-child { color: #8f723b; }
    .foot {
      display: flex; justify-content: space-between; align-items: flex-end;
      padding-top: 14px; border-top: 1px solid #e3e8e5; font-size: 10.5px; color: #64756d;
      break-inside: avoid; page-break-inside: avoid;
    }
    .sign { width: 140px; text-align: center; border-top: 1px solid rgba(11, 36, 28, 0.35); padding-top: 4px; color: #0b241c; }
  </style>
</head>
<body>
  <div class="sheet">
    <div>
      <div class="top">
        <div class="brand">
          ${logoBlock}
          <div>
            <div class="brand-name">${escapeHtml(brandName)}</div>
            <div class="muted">
              ${contactAddress ? `${escapeHtml(contactAddress)} · ` : ""}${contactPhone ? escapeHtml(contactPhone) : ""}${contactPhone && contactEmail ? " · " : ""}${contactEmail ? escapeHtml(contactEmail) : ""}
            </div>
          </div>
        </div>
        <div class="meta">
          <div class="tag">INVOICE</div>
          <div><strong>#${escapeHtml(order.id)}</strong></div>
          <div class="muted">${escapeHtml(formattedDate)} · ${escapeHtml(orderStatus[order.status])}</div>
        </div>
      </div>

      <div class="parties">
        <div>
          <div class="label">Bill To</div>
          <div class="name">${escapeHtml(order.customer.name)}</div>
          <div class="muted">${escapeHtml(order.customer.phone)}</div>
          <div class="muted">${escapeHtml(order.customer.address)}, ${escapeHtml(order.customer.district)}</div>
        </div>
        <div style="text-align:right;">
          <div class="label">Payment</div>
          <div class="name">Cash on Delivery</div>
          <div class="muted">মোট আইটেম: ${order.lines.reduce((s, l) => s + l.quantity, 0)}টি</div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th class="c">#</th>
            <th>পণ্য</th>
            <th class="c">পরিমাণ</th>
            <th class="r">একক মূল্য</th>
            <th class="r">মোট</th>
          </tr>
        </thead>
        <tbody>${itemRows}</tbody>
      </table>

      <div class="summary-wrap">
        <div class="note">* ডেলিভারি ম্যানের সামনে পণ্য যাচাই করে মূল্য পরিশোধ করুন।
        <br>* যেকোনো প্রয়োজনে আমাদের সাথে যোগাযোগ করুন।</div>
        <div class="totals">
          <div class="row"><span>সাবটোটাল</span><span>${escapeHtml(money(order.subtotal))}</span></div>
          ${
            Math.max(0, Number(order.discount ?? 0)) > 0
              ? `<div class="row"><span>ডিসকাউন্ট</span><span>-${escapeHtml(money(Number(order.discount)))}</span></div>`
              : ""
          }
          <div class="row"><span>ডেলিভারি</span><span>${escapeHtml(money(order.shipping))}</span></div>
          <div class="grand"><span>সর্বমোট</span><span>${escapeHtml(money(order.total))}</span></div>
        </div>
      </div>
    </div>

    <div class="foot">
      <span>${escapeHtml(brandName)}</span>
      <span class="sign">স্বাক্ষর</span>
    </div>
  </div>
</body>
</html>`;

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.setAttribute("aria-hidden", "true");
  document.body.appendChild(iframe);

  let cleaned = false;
  let printed = false;
  let fallbackTimer: number | undefined;

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    if (fallbackTimer !== undefined) {
      window.clearTimeout(fallbackTimer);
    }
    window.setTimeout(() => {
      iframe.remove();
    }, 1000);
  };

  const doc = iframe.contentDocument ?? iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    iframe.remove();
    return;
  }

  const triggerPrint = () => {
    if (printed) return;
    printed = true;
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      cleanup();
    }
  };

  iframe.onload = triggerPrint;

  doc.open();
  doc.write(html);
  doc.close();

  fallbackTimer = window.setTimeout(triggerPrint, 400);
}
function toLocalDateKey(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function downloadOrdersExcelReport(
  targetOrders: Order[],
  fromDate: string,
  toDate: string,
  statusLabel: string,
) {
  const xmlEscape = (v: string | number) => escapeHtml(String(v));
  const cell = (
    value: string | number,
    options?: {
      type?: "String" | "Number";
      styleId?: string;
      formula?: string;
    },
  ) => {
    const type =
      options?.type ?? (typeof value === "number" ? "Number" : "String");
    const styleAttr = options?.styleId
      ? ` ss:StyleID="${options.styleId}"`
      : "";
    const formulaAttr = options?.formula
      ? ` ss:Formula="${xmlEscape(options.formula)}"`
      : "";
    return `<Cell${styleAttr}${formulaAttr}><Data ss:Type="${type}">${xmlEscape(value)}</Data></Cell>`;
  };

  const totalOrders = targetOrders.length;
  const totalItems = targetOrders.reduce(
    (sum, order) =>
      sum + order.lines.reduce((lineSum, line) => lineSum + line.quantity, 0),
    0,
  );
  const totalShipping = targetOrders.reduce(
    (sum, order) => sum + Number(order.shipping ?? 0),
    0,
  );
  const totalSales = targetOrders.reduce(
    (sum, order) => sum + Number(order.total ?? 0),
    0,
  );

  const statusBreakdown = (Object.keys(orderStatus) as OrderStatus[]).map(
    (statusKey) => {
      const matching = targetOrders.filter((o) => o.status === statusKey);
      return {
        label: orderStatus[statusKey],
        orderCount: matching.length,
        itemCount: matching.reduce(
          (s, o) => s + o.lines.reduce((ls, l) => ls + l.quantity, 0),
          0,
        ),
        shippingSum: matching.reduce((s, o) => s + Number(o.shipping ?? 0), 0),
        salesSum: matching.reduce((s, o) => s + Number(o.total ?? 0), 0),
      };
    },
  );

  const statusRowsXml = statusBreakdown
    .map((row, idx) => {
      const s = idx % 2 === 1 ? "Alt" : "Body";
      return `<Row ss:Height="21">
        ${cell(row.label, { styleId: s })}
        ${cell(row.orderCount, { styleId: `${s}Num` })}
        ${cell(row.itemCount, { styleId: `${s}Num` })}
        ${cell(row.shippingSum, { styleId: `${s}Money` })}
        ${cell(row.salesSum, { styleId: `${s}Money` })}
      </Row>`;
    })
    .join("");

  const orderHeaders = [
    "ক্রম",
    "অর্ডার নাম্বার",
    "তারিখ",
    "গ্রাহকের নাম",
    "গ্রাহকের ঠিকানা",
    "গ্রাহকের জেলা",
    "ফোন নাম্বার",
    "মোট আইটেম সংখ্যা",
    "স্ট্যাটাস",
    "মোট এমাউন্ট",
  ];

  const ordersFirstDataRow = 2;
  const ordersLastDataRow = 1 + targetOrders.length;

  const ordersRowsXml = targetOrders
    .map((order, idx) => {
      const rowStyle = idx % 2 === 1 ? "Alt" : "Body";
      const itemCount = order.lines.reduce((s, l) => s + l.quantity, 0);
      const dateOnly = toLocalDateKey(order.createdAt) || "—";
      const cleanPhone = String(order.customer.phone ?? "").trim();

      return `<Row ss:Height="22">
        ${cell(idx + 1, { styleId: `${rowStyle}Center` })}
        ${cell(order.id, { styleId: `${rowStyle}Bold` })}
        ${cell(dateOnly, { styleId: `${rowStyle}Center` })}
        ${cell(order.customer.name, { styleId: rowStyle })}
        ${cell(order.customer.address, { styleId: `${rowStyle}Wrap` })}
        ${cell(order.customer.district, { styleId: rowStyle })}
        ${cell(cleanPhone, { type: "String", styleId: `${rowStyle}Text` })}
        ${cell(itemCount, { styleId: `${rowStyle}Num` })}
        ${cell(orderStatus[order.status], { styleId: `${rowStyle}Center` })}
        ${cell(Number(order.total ?? 0), { styleId: `${rowStyle}MoneyBold` })}
      </Row>`;
    })
    .join("");

  const ordersTotalRowXml =
    targetOrders.length > 0
      ? `<Row ss:Height="24">
          ${cell("", { styleId: "TotalLabel" })}
          ${cell("মোট", { styleId: "TotalLabel" })}
          ${cell("", { styleId: "TotalLabel" })}
          ${cell("", { styleId: "TotalLabel" })}
          ${cell("", { styleId: "TotalLabel" })}
          ${cell("", { styleId: "TotalLabel" })}
          ${cell("", { styleId: "TotalLabel" })}
          ${cell(totalItems, {
            styleId: "TotalNum",
            formula: `=SUM(R${ordersFirstDataRow}C8:R${ordersLastDataRow}C8)`,
          })}
          ${cell("", { styleId: "TotalLabel" })}
          ${cell(totalSales, {
            styleId: "TotalMoney",
            formula: `=SUM(R${ordersFirstDataRow}C10:R${ordersLastDataRow}C10)`,
          })}
        </Row>`
      : "";

  const autoFilterRange =
    targetOrders.length > 0 ? `R1C1:R${ordersLastDataRow}C10` : `R1C1:R1C10`;

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:x="urn:schemas-microsoft-com:office:excel">
  <Styles>
    <Style ss:ID="Default" ss:Name="Normal">
      <Alignment ss:Vertical="Center"/>
      <Font ss:FontName="Hind Siliguri" ss:Size="10" ss:Color="#0B241C"/>
    </Style>
    <Style ss:ID="BrandTitle">
      <Font ss:FontName="Hind Siliguri" ss:Size="14" ss:Bold="1" ss:Color="#C9A86A"/>
      <Interior ss:Color="#0B241C" ss:Pattern="Solid"/>
      <Alignment ss:Vertical="Center" ss:Indent="1"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#C9A86A"/>
      </Borders>
    </Style>
    <Style ss:ID="SectionTitle">
      <Font ss:FontName="Hind Siliguri" ss:Size="11" ss:Bold="1" ss:Color="#0B241C"/>
      <Interior ss:Color="#F3F6F4" ss:Pattern="Solid"/>
      <Alignment ss:Vertical="Center" ss:Indent="1"/>
      <Borders>
        <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="3" ss:Color="#C9A86A"/>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#C9A86A"/>
      </Borders>
    </Style>
    <Style ss:ID="MetaLabel">
      <Font ss:FontName="Hind Siliguri" ss:Size="10" ss:Bold="1" ss:Color="#0B241C"/>
      <Interior ss:Color="#F7F9F8" ss:Pattern="Solid"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E1E7E3"/>
      </Borders>
    </Style>
    <Style ss:ID="MetaValue">
      <Font ss:FontName="Hind Siliguri" ss:Size="10" ss:Color="#0B241C"/>
      <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E1E7E3"/>
      </Borders>
    </Style>
    <Style ss:ID="Header">
      <Font ss:FontName="Hind Siliguri" ss:Size="10" ss:Bold="1" ss:Color="#F6EFE2"/>
      <Interior ss:Color="#0B241C" ss:Pattern="Solid"/>
      <Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#C9A86A"/>
      </Borders>
    </Style>
    <Style ss:ID="Body">
      <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#EAEEEC"/></Borders>
    </Style>
    <Style ss:ID="BodyBold">
      <Font ss:FontName="Hind Siliguri" ss:Size="10" ss:Bold="1" ss:Color="#0B241C"/>
      <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#EAEEEC"/></Borders>
    </Style>
    <Style ss:ID="BodyCenter">
      <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
      <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#EAEEEC"/></Borders>
    </Style>
    <Style ss:ID="BodyText">
      <NumberFormat ss:Format="@"/>
      <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#EAEEEC"/></Borders>
    </Style>
    <Style ss:ID="BodyWrap">
      <Alignment ss:Vertical="Center" ss:WrapText="1"/>
      <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#EAEEEC"/></Borders>
    </Style>
    <Style ss:ID="BodyNum">
      <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
      <NumberFormat ss:Format="#,##0"/>
      <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#EAEEEC"/></Borders>
    </Style>
    <Style ss:ID="BodyMoney">
      <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
      <NumberFormat ss:Format="&quot;৳&quot;#,##0"/>
      <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#EAEEEC"/></Borders>
    </Style>
    <Style ss:ID="BodyMoneyBold">
      <Font ss:FontName="Hind Siliguri" ss:Size="10" ss:Bold="1" ss:Color="#0B241C"/>
      <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
      <NumberFormat ss:Format="&quot;৳&quot;#,##0"/>
      <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#EAEEEC"/></Borders>
    </Style>
    <Style ss:ID="Alt">
      <Interior ss:Color="#F7FAF8" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#EAEEEC"/></Borders>
    </Style>
    <Style ss:ID="AltBold">
      <Font ss:FontName="Hind Siliguri" ss:Size="10" ss:Bold="1" ss:Color="#0B241C"/>
      <Interior ss:Color="#F7FAF8" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#EAEEEC"/></Borders>
    </Style>
    <Style ss:ID="AltCenter">
      <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
      <Interior ss:Color="#F7FAF8" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#EAEEEC"/></Borders>
    </Style>
    <Style ss:ID="AltText">
      <NumberFormat ss:Format="@"/>
      <Interior ss:Color="#F7FAF8" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#EAEEEC"/></Borders>
    </Style>
    <Style ss:ID="AltWrap">
      <Alignment ss:Vertical="Center" ss:WrapText="1"/>
      <Interior ss:Color="#F7FAF8" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#EAEEEC"/></Borders>
    </Style>
    <Style ss:ID="AltNum">
      <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
      <NumberFormat ss:Format="#,##0"/>
      <Interior ss:Color="#F7FAF8" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#EAEEEC"/></Borders>
    </Style>
    <Style ss:ID="AltMoney">
      <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
      <NumberFormat ss:Format="&quot;৳&quot;#,##0"/>
      <Interior ss:Color="#F7FAF8" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#EAEEEC"/></Borders>
    </Style>
    <Style ss:ID="AltMoneyBold">
      <Font ss:FontName="Hind Siliguri" ss:Size="10" ss:Bold="1" ss:Color="#0B241C"/>
      <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
      <NumberFormat ss:Format="&quot;৳&quot;#,##0"/>
      <Interior ss:Color="#F7FAF8" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#EAEEEC"/></Borders>
    </Style>
    <Style ss:ID="TotalLabel">
      <Font ss:FontName="Hind Siliguri" ss:Size="10" ss:Bold="1" ss:Color="#0B241C"/>
      <Interior ss:Color="#ECEFE9" ss:Pattern="Solid"/>
      <Borders>
        <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1.5" ss:Color="#0B241C"/>
        <Border ss:Position="Bottom" ss:LineStyle="Double" ss:Weight="2" ss:Color="#C9A86A"/>
      </Borders>
    </Style>
    <Style ss:ID="TotalNum">
      <Font ss:FontName="Hind Siliguri" ss:Size="10" ss:Bold="1" ss:Color="#0B241C"/>
      <Interior ss:Color="#ECEFE9" ss:Pattern="Solid"/>
      <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
      <NumberFormat ss:Format="#,##0"/>
      <Borders>
        <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1.5" ss:Color="#0B241C"/>
        <Border ss:Position="Bottom" ss:LineStyle="Double" ss:Weight="2" ss:Color="#C9A86A"/>
      </Borders>
    </Style>
    <Style ss:ID="TotalMoney">
      <Font ss:FontName="Hind Siliguri" ss:Size="10" ss:Bold="1" ss:Color="#8F723B"/>
      <Interior ss:Color="#ECEFE9" ss:Pattern="Solid"/>
      <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
      <NumberFormat ss:Format="&quot;৳&quot;#,##0"/>
      <Borders>
        <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1.5" ss:Color="#0B241C"/>
        <Border ss:Position="Bottom" ss:LineStyle="Double" ss:Weight="2" ss:Color="#C9A86A"/>
      </Borders>
    </Style>
  </Styles>

  <Worksheet ss:Name="Summary">
    <Table>
      <Column ss:Width="170"/>
      <Column ss:Width="120"/>
      <Column ss:Width="120"/>
      <Column ss:Width="135"/>
      <Column ss:Width="145"/>

      <Row ss:Height="32">
        <Cell ss:MergeAcross="4" ss:StyleID="BrandTitle">
          <Data ss:Type="String">MEN'S SIGNATURE — ORDERS SUMMARY</Data>
        </Cell>
      </Row>
      <Row ss:Height="22">
        ${cell("রিপোর্টের ডেট রেঞ্জ", { styleId: "MetaLabel" })}
        <Cell ss:MergeAcross="1" ss:StyleID="MetaValue">
          <Data ss:Type="String">${xmlEscape(`${fromDate || "শুরু"} থেকে ${toDate || "আজ"}`)}</Data>
        </Cell>
        ${cell("স্ট্যাটাস ফিল্টার", { styleId: "MetaLabel" })}
        ${cell(statusLabel, { styleId: "MetaValue" })}
      </Row>
      <Row ss:Height="22">
        ${cell("মোট অর্ডার", { styleId: "MetaLabel" })}
        ${cell(totalOrders, { styleId: "BodyNum" })}
        ${cell("মোট পণ্যের সংখ্যা", { styleId: "MetaLabel" })}
        <Cell ss:MergeAcross="1" ss:StyleID="BodyNum">
          <Data ss:Type="Number">${totalItems}</Data>
        </Cell>
      </Row>
      <Row ss:Height="22">
        ${cell("মোট ডেলিভারি চার্জ", { styleId: "MetaLabel" })}
        ${cell(totalShipping, { styleId: "BodyMoney" })}
        ${cell("মোট বিক্রি", { styleId: "TotalLabel" })}
        <Cell ss:MergeAcross="1" ss:StyleID="TotalMoney">
          <Data ss:Type="Number">${totalSales}</Data>
        </Cell>
      </Row>
      <Row ss:Height="14" />
      <Row ss:Height="24">
        <Cell ss:MergeAcross="4" ss:StyleID="SectionTitle">
          <Data ss:Type="String">স্ট্যাটাস অনুযায়ী ব্রেকডাউন</Data>
        </Cell>
      </Row>
      <Row ss:Height="25">
        ${cell("স্ট্যাটাস", { styleId: "Header" })}
        ${cell("অর্ডার সংখ্যা", { styleId: "Header" })}
        ${cell("পণ্যের সংখ্যা", { styleId: "Header" })}
        ${cell("ডেলিভারি চার্জ", { styleId: "Header" })}
        ${cell("মোট বিক্রি", { styleId: "Header" })}
      </Row>
      ${statusRowsXml}
    </Table>
  </Worksheet>

  <Worksheet ss:Name="Orders">
    <Table>
      <Column ss:Width="54"/>
      <Column ss:Width="112"/>
      <Column ss:Width="105"/>
      <Column ss:Width="155"/>
      <Column ss:Width="230"/>
      <Column ss:Width="115"/>
      <Column ss:Width="125"/>
      <Column ss:Width="105"/>
      <Column ss:Width="118"/>
      <Column ss:Width="120"/>

      <Row ss:Height="28">
        ${orderHeaders.map((h) => cell(h, { styleId: "Header" })).join("")}
      </Row>
      ${ordersRowsXml}
      ${ordersTotalRowXml}
    </Table>
    <AutoFilter x:Range="${autoFilterRange}" xmlns="urn:schemas-microsoft-com:office:excel" />
    <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
      <FreezePanes/>
      <FrozenNoSplit/>
      <SplitHorizontal>1</SplitHorizontal>
      <TopRowBottomPane>1</TopRowBottomPane>
      <ActivePane>2</ActivePane>
    </WorksheetOptions>
  </Worksheet>
</Workbook>`;

  const blob = new Blob(["\uFEFF", xml], {
    type: "application/vnd.ms-excel;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const statusPart = statusLabel.replace(/\s+/g, "-").toLowerCase();
  const rangePart = `${fromDate || "all"}_to_${toDate || "all"}`;
  link.href = url;
  link.download = `orders-report-${statusPart}-${rangePart}.xls`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function ensureEditableStorefrontDraft(
  raw: StorefrontSettings,
): StorefrontSettings {
  const socials: SocialLinkItem[] = DEFAULT_SOCIAL_LINKS.map((def) => {
    const found = Array.isArray(raw.socialLinks)
      ? raw.socialLinks.find((item) => item?.key === def.key)
      : undefined;
    return {
      ...def,
      enabled:
        typeof found?.enabled === "boolean" ? found.enabled : def.enabled,
      url: typeof found?.url === "string" ? found.url : def.url,
    };
  });

  const policies: PolicyItemSettings[] = DEFAULT_FOOTER_POLICIES.map((def) => {
    const found = Array.isArray(raw.policies)
      ? raw.policies.find((item) => item?.id === def.id)
      : undefined;
    return {
      ...def,
      title: typeof found?.title === "string" ? found.title : def.title,
      content: typeof found?.content === "string" ? found.content : def.content,
    };
  });

  const footerShopCategoryIds = Array.isArray(raw.footerShopCategoryIds)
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
    ...raw,
    banner01: {
      ...DEFAULT_STOREFRONT_SETTINGS.banner01,
      ...(raw.banner01 ?? {}),
    },
    banner02: {
      ...DEFAULT_STOREFRONT_SETTINGS.banner02,
      ...(raw.banner02 ?? {}),
    },
    banner03: {
      ...DEFAULT_STOREFRONT_SETTINGS.banner03,
      ...(raw.banner03 ?? {}),
    },
    footerShopCategoryIds,
    footerShowAllCategoriesLink:
      typeof raw.footerShowAllCategoriesLink === "boolean"
        ? raw.footerShowAllCategoriesLink
        : DEFAULT_STOREFRONT_SETTINGS.footerShowAllCategoriesLink,
    contactHeading:
      typeof raw.contactHeading === "string"
        ? raw.contactHeading
        : DEFAULT_STOREFRONT_SETTINGS.contactHeading,
    contactAddress:
      typeof raw.contactAddress === "string" ? raw.contactAddress : "",
    contactPhone:
      typeof raw.contactPhone === "string"
        ? raw.contactPhone
        : DEFAULT_STOREFRONT_SETTINGS.contactPhone,
    contactEmail:
      typeof raw.contactEmail === "string"
        ? raw.contactEmail
        : DEFAULT_STOREFRONT_SETTINGS.contactEmail,
    followUsHeading:
      typeof raw.followUsHeading === "string"
        ? raw.followUsHeading
        : DEFAULT_STOREFRONT_SETTINGS.followUsHeading,
    socialLinks: socials,
    policiesHeading:
      typeof raw.policiesHeading === "string"
        ? raw.policiesHeading
        : DEFAULT_STOREFRONT_SETTINGS.policiesHeading,
    policies,
  };
}

export function AdminPage({ onStorefront }: { onStorefront: () => void }) {
  const {
    products,
    categories,
    orders,
    storefrontSettings,
    isConfigured,
    isAdmin,
    adminUser,
    authLoading,
    authError,
    signIn,
    signOut,
    saveProduct,
    deleteProduct,
    saveCategoryWithSubcategories,
    deleteCategory,
    saveStorefrontSettings,
    setOrderStatus,
    editOrder,
  } = useStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [section, setSection] = useState<
    | "overview"
    | "products"
    | "categories"
    | "orders"
    | "accounts"
    | "storefront"
  >("overview");
  const [search, setSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState<
    "all" | OrderStatus
  >("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [exportingOrders, setExportingOrders] = useState(false);
  const [priceCalcModal, setPriceCalcModal] = useState(false);
  const [productModal, setProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [categoryModal, setCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const isAnyModalOpen =
      priceCalcModal || productModal || categoryModal || Boolean(editingOrder);
    if (!isAnyModalOpen) return;

    const { body, documentElement } = document;
    const scrollY = window.scrollY;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyPosition = body.style.position;
    const prevBodyTop = body.style.top;
    const prevBodyWidth = body.style.width;
    const prevHtmlOverflow = documentElement.style.overflow;

    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";
    documentElement.style.overflow = "hidden";

    return () => {
      body.style.overflow = prevBodyOverflow;
      body.style.position = prevBodyPosition;
      body.style.top = prevBodyTop;
      body.style.width = prevBodyWidth;
      documentElement.style.overflow = prevHtmlOverflow;
      window.scrollTo(0, scrollY);
    };
  }, [priceCalcModal, productModal, categoryModal, Boolean(editingOrder)]);

  const lowStock = products.filter(
    (product) =>
      product.active && totalStock(product) > 0 && totalStock(product) < 6,
  );
  const noStock = products.filter(
    (product) => product.active && totalStock(product) === 0,
  );
  const deliveredSales = orders
    .filter((order) => order.status === "delivered")
    .reduce((sum, order) => sum + order.total, 0);
  const pendingCount = orders.filter(
    (order) => order.status === "pending",
  ).length;

  const flash = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2600);
  };

  const runAction = async (action: () => Promise<void>, success: string) => {
    try {
      await action();
      flash(success);
    } catch (error) {
      flash(
        error instanceof Error
          ? error.message
          : "পরিবর্তনটি সংরক্ষণ করা যায়নি।",
      );
    }
  };

  const login = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoginBusy(true);
    setLoginError("");
    try {
      await signIn(email, password);
    } catch (error) {
      setLoginError(
        error instanceof Error ? error.message : "লগইন করা যায়নি।",
      );
    } finally {
      setLoginBusy(false);
    }
  };

  const startNewProduct = () => {
    setEditingProduct(null);
    setProductModal(true);
  };
  const startEditProduct = (product: Product) => {
    setEditingProduct(product);
    setProductModal(true);
  };
  const rootCategories = categories.filter((category) => !category.parentId);
  const filteredProducts = products.filter(
    (product) =>
      !search ||
      `${product.name} ${categories.find((category) => category.id === product.categoryId)?.name ?? ""}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const filteredOrders = orders.filter((order) => {
    const matchesStatus =
      orderStatusFilter === "all" || order.status === orderStatusFilter;
    if (!matchesStatus) return false;

    const orderDateKey = toLocalDateKey(order.createdAt);
    if (fromDate && (!orderDateKey || orderDateKey < fromDate)) return false;
    if (toDate && (!orderDateKey || orderDateKey > toDate)) return false;

    if (!search) return true;
    return `${order.id} ${order.customer.name} ${order.customer.phone} ${order.customer.address} ${order.customer.district}`
      .toLowerCase()
      .includes(search.toLowerCase());
  });

  if (!isConfigured)
    return (
      <main className="admin-login-screen">
        <section className="admin-login-card">
          <button className="login-back" onClick={onStorefront}>
            <ArrowLeft size={17} /> স্টোরফ্রন্টে ফিরে যান
          </button>
          <div className="admin-login-brand">
            <span className="brand-monogram">MS</span>
            <span>
              MEN'S SIGNATURE
              <br />
              <small>MERCHANT DASHBOARD</small>
            </span>
          </div>
          <span className="eyebrow">SETUP REQUIRED</span>
          <h1>অ্যাডমিন লগইন এখনো প্রস্তুত নয়</h1>
          <p>
            নিরাপদ লগইনের জন্য Supabase project URL, publishable key, database
            migration এবং প্রথম admin account সেটআপ করুন।
          </p>
          <div className="login-demo-note">
            <ShieldCheck size={15} /> কোনো demo access code নেই। সংযোগ সম্পন্ন
            না হওয়া পর্যন্ত এই dashboard বন্ধ থাকবে।
          </div>
        </section>
      </main>
    );
  if (authLoading)
    return (
      <main className="admin-login-screen">
        <section className="admin-login-card">
          <span className="eyebrow">SECURE ADMIN</span>
          <h1>অ্যাক্সেস যাচাই হচ্ছে</h1>
          <p>Supabase Auth এবং admin role যাচাই করা হচ্ছে।</p>
        </section>
      </main>
    );
  if (!adminUser)
    return (
      <main className="admin-login-screen">
        <div className="admin-login-card">
          <button className="login-back" onClick={onStorefront}>
            <ArrowLeft size={17} /> স্টোরফ্রন্টে ফিরে যান
          </button>
          <div className="admin-login-brand">
            <span className="brand-monogram">MS</span>
            <span>
              MEN'S SIGNATURE
              <br />
              <small>MERCHANT DASHBOARD</small>
            </span>
          </div>
          <span className="eyebrow">SECURE ADMIN</span>
          <h1>ড্যাশবোর্ডে প্রবেশ</h1>
          <p>আপনার অনুমোদিত অ্যাডমিন ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করুন।</p>
          <form onSubmit={login}>
            <label htmlFor="admin-email">অ্যাডমিন ইমেইল</label>
            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@example.com"
              autoComplete="username"
              required
            />
            <label htmlFor="admin-password">পাসওয়ার্ড</label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="আপনার পাসওয়ার্ড"
              autoComplete="current-password"
              required
            />
            {(loginError || authError) && (
              <span className="form-error">{loginError || authError}</span>
            )}
            <button className="button-green" type="submit" disabled={loginBusy}>
              {loginBusy ? "যাচাই হচ্ছে..." : "নিরাপদে লগইন করুন"}{" "}
              <ArrowUpRight size={16} />
            </button>
          </form>
          <div className="login-demo-note">
            <ShieldCheck size={15} /> নতুন account-এর signup এই সাইটে নেই।
            Supabase Dashboard থেকে admin account তৈরি করতে হবে।
          </div>
        </div>
      </main>
    );
  if (!isAdmin)
    return (
      <main className="admin-login-screen">
        <section className="admin-login-card">
          <span className="eyebrow">ACCESS DENIED</span>
          <h1>অ্যাডমিন অনুমতি নেই</h1>
          <p>এই account-টি স্টোর অ্যাডমিন হিসেবে অনুমোদিত নয়।</p>
          <button
            className="button-green"
            onClick={() => {
              void signOut().catch(() => undefined);
            }}
          >
            লগ আউট করুন <LogOut size={16} />
          </button>
        </section>
      </main>
    );

  const navItems = [
    { id: "overview" as const, label: "ওভারভিউ", icon: LayoutDashboard },
    {
      id: "products" as const,
      label: "পণ্যসমূহ",
      icon: Package,
      count: products.length,
    },
    {
      id: "categories" as const,
      label: "ক্যাটাগরি",
      icon: Tag,
      count: rootCategories.length,
    },
    {
      id: "orders" as const,
      label: "অর্ডার",
      icon: ClipboardList,
      count: orders.length,
    },
    {
      id: "accounts" as const,
      label: "একাউন্টস",
      icon: Wallet,
    },
    {
      id: "storefront" as const,
      label: "স্টোরফ্রন্ট সম্পাদনা",
      icon: Palette,
    },
  ];

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <button className="admin-brand" onClick={onStorefront}>
          <span className="brand-monogram">MS</span>
          <span>
            <strong>MEN'S SIGNATURE</strong>
            <small>STORE CONTROL</small>
          </span>
        </button>
        <div className="sidebar-label">MANAGE STORE</div>
        <nav className="admin-nav">
          {navItems.map(({ id, label, icon: Icon, count }) => (
            <button
              key={id}
              className={
                section === id ? "admin-nav-item active" : "admin-nav-item"
              }
              onClick={() => {
                setSection(id);
                setSearch("");
                setOrderStatusFilter("all");
                setFromDate("");
                setToDate("");
              }}
            >
              <Icon size={18} />
              <span>{label}</span>
              {count !== undefined && <small>{count}</small>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="demo-mode-indicator">
            <span className="online-dot" />
            <span>
              <strong>Supabase সংযুক্ত</strong>
              <small>{adminUser.email}</small>
            </span>
          </div>
          <button className="sidebar-store-link" onClick={onStorefront}>
            <ArrowLeft size={15} /> স্টোরফ্রন্ট দেখুন
          </button>
        </div>
      </aside>
      <div className="admin-workspace">
        <header className="admin-topbar">
          <div>
            <span className="admin-breadcrumb">STORE /</span>{" "}
            <strong>
              {navItems.find((item) => item.id === section)?.label}
            </strong>
          </div>
          <div className="admin-top-actions">
            <span className="admin-top-date">Men's Signature · বাংলাদেশ</span>
            <button className="admin-view-store" onClick={onStorefront}>
              স্টোরফ্রন্ট <ArrowUpRight size={14} />
            </button>
            <button
              className="admin-signout"
              onClick={() => {
                void signOut().catch((error: unknown) =>
                  flash(
                    error instanceof Error
                      ? error.message
                      : "লগ আউট করা যায়নি।",
                  ),
                );
              }}
              aria-label="লগ আউট"
            >
              <LogOut size={17} />
            </button>
          </div>
        </header>
        <main className="admin-content">
          {section === "overview" && (
            <Overview
              products={products}
              orders={orders}
              lowStock={lowStock}
              noStock={noStock}
              deliveredSales={deliveredSales}
              pendingCount={pendingCount}
              setSection={setSection}
            />
          )}
          {section === "products" && (
            <section>
              <div className="admin-page-heading">
                <div>
                  <span className="eyebrow">CATALOG MANAGEMENT</span>
                  <h1>
                    পণ্যসমূহ <span>{products.length}</span>
                  </h1>
                  <p>পণ্য, মূল্য, সাইজ ও স্টক আপডেট করুন।</p>
                </div>
                <div className="product-heading-actions">
                  <button
                    type="button"
                    className="button-outline price-calc-trigger"
                    onClick={() => setPriceCalcModal(true)}
                  >
                    <Calculator size={17} /> প্রাইস ক্যালকুলেট
                  </button>
                  <button className="button-green" onClick={startNewProduct}>
                    <Plus size={17} /> নতুন পণ্য
                  </button>
                </div>
              </div>
              <div className="table-toolbar">
                <div className="table-search">
                  <Search size={16} />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="পণ্য খুঁজুন..."
                  />
                </div>
                <span>{filteredProducts.length}টি পণ্য</span>
              </div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>পণ্য</th>
                      <th>ক্যাটাগরি</th>
                      <th>মূল্য</th>
                      <th>সাইজ স্টক</th>
                      <th>স্ট্যাটাস</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((product) => (
                      <tr key={product.id}>
                        <td data-label="পণ্য">
                          <div className="table-product">
                            <img src={product.image} alt="" />
                            <span>
                              <strong>{product.name}</strong>
                              <small>#{product.id}</small>
                            </span>
                          </div>
                        </td>
                        <td data-label="ক্যাটাগরি">
                          {categories.find(
                            (category) => category.id === product.categoryId,
                          )?.name ?? "—"}
                          <small className="table-subcategory">
                            {categories.find(
                              (category) =>
                                category.id === product.subcategoryId,
                            )?.name ?? ""}
                          </small>
                        </td>
                        <td data-label="মূল্য">
                          <strong>{money(product.price)}</strong>
                          {product.compareAt && (
                            <del className="table-compare">
                              {money(product.compareAt)}
                            </del>
                          )}
                        </td>
                        <td data-label="সাইজ স্টক">
                          <div className="stock-list">
                            {sortSizes(Object.keys(product.stock)).map(
                              (size) => {
                                const count = product.stock[size] ?? 0;
                                return (
                                  <span
                                    key={size}
                                    className={
                                      count < 2
                                        ? "stock-size low"
                                        : "stock-size"
                                    }
                                  >
                                    {size}: {count}
                                  </span>
                                );
                              },
                            )}
                          </div>
                          <small className="table-total">
                            মোট {totalStock(product)}টি
                          </small>
                        </td>
                        <td data-label="স্ট্যাটাস">
                          <span
                            className={
                              product.active
                                ? "active-status"
                                : "inactive-status"
                            }
                          >
                            <i />
                            {product.active ? "সক্রিয়" : "লুকানো"}
                          </span>
                        </td>
                        <td data-label="অ্যাকশন">
                          <div className="table-actions">
                            <button
                              onClick={() => startEditProduct(product)}
                              aria-label="সম্পাদনা"
                            >
                              সম্পাদনা
                            </button>
                            <button
                              type="button"
                              title="ডাইরেক্ট লিংক কপি করুন"
                              aria-label="লিংক কপি করুন"
                              onClick={() => {
                                const baseUrl = `${window.location.origin}${import.meta.env.BASE_URL}`;
                                const url = `${baseUrl}?product=${encodeURIComponent(product.id)}`;

                                void navigator.clipboard
                                  .writeText(url)
                                  .then(() =>
                                    flash("পণ্যের ডাইরেক্ট লিংক কপি হয়েছে"),
                                  )
                                  .catch(() => flash("লিংক কপি করা যায়নি"));
                              }}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                              }}
                            >
                              <Copy size={8} /> লিংক
                            </button>
                            <button
                              className="delete-icon"
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `“${product.name}” পণ্যটি মুছবেন?`,
                                  )
                                )
                                  void runAction(
                                    () => deleteProduct(product.id),
                                    "পণ্যটি মুছে ফেলা হয়েছে",
                                  );
                              }}
                              aria-label="পণ্য মুছুন"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredProducts.length === 0 && (
                  <div className="table-empty">কোনো পণ্য মেলেনি।</div>
                )}
              </div>
            </section>
          )}
          {section === "categories" && (
            <CategoriesPanel
              onCopyLink={(category) => {
                const baseUrl = `${window.location.origin}${import.meta.env.BASE_URL}`;
                const url = `${baseUrl}?category=${encodeURIComponent(category.id)}`;

                void navigator.clipboard
                  .writeText(url)
                  .then(() => flash("ক্যাটাগরির ডাইরেক্ট লিংক কপি হয়েছে"))
                  .catch(() => flash("লিংক কপি করা যায়নি"));
              }}
              categories={categories}
              products={products}
              onCreate={() => {
                setEditingCategory(null);
                setCategoryModal(true);
              }}
              onEdit={(category) => {
                setEditingCategory(category);
                setCategoryModal(true);
              }}
              onDelete={(category) => {
                const isSub = Boolean(category.parentId);
                const msg = isSub
                  ? `“${category.name}” সাবক্যাটাগরিটি মুছবেন?`
                  : `“${category.name}” ক্যাটাগরিটি এবং এর পণ্য মুছবেন?`;
                const doneMsg = isSub
                  ? "সাবক্যাটাগরি মুছে ফেলা হয়েছে"
                  : "ক্যাটাগরি মুছে ফেলা হয়েছে";
                if (window.confirm(msg))
                  void runAction(() => deleteCategory(category.id), doneMsg);
              }}
            />
          )}
          {section === "orders" && (
            <section>
              <div className="admin-page-heading">
                <div>
                  <span className="eyebrow">CUSTOMER ORDERS</span>
                  <h1>
                    অর্ডারসমূহ <span>{orders.length}</span>
                  </h1>
                  <p>
                    COD অর্ডার নিশ্চিত করুন এবং ডেলিভারির অবস্থা আপডেট করুন।
                  </p>
                </div>
                <div className="pending-pill">
                  <span className="online-dot" /> {pendingCount}টি নতুন
                </div>
              </div>
              <div className="table-toolbar orders-toolbar">
                <div className="orders-toolbar-controls">
                  <div className="table-search">
                    <Search size={16} />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="অর্ডার নম্বর, নাম, ফোন বা ঠিকানা..."
                    />
                  </div>
                  <select
                    className="table-status-filter"
                    aria-label="স্ট্যাটাস অনুযায়ী ফিল্টার"
                    value={orderStatusFilter}
                    onChange={(event) =>
                      setOrderStatusFilter(
                        event.target.value as "all" | OrderStatus,
                      )
                    }
                  >
                    <option value="all">Default</option>
                    {(Object.keys(orderStatus) as OrderStatus[]).map((key) => (
                      <option key={key} value={key}>
                        {orderStatus[key]}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    className="table-status-filter"
                    aria-label="ফ্রম ডেট"
                    value={fromDate}
                    max={toDate || undefined}
                    onChange={(event) => setFromDate(event.target.value)}
                  />
                  <input
                    type="date"
                    className="table-status-filter"
                    aria-label="টু ডেট"
                    value={toDate}
                    min={fromDate || undefined}
                    onChange={(event) => setToDate(event.target.value)}
                  />
                  <button
                    type="button"
                    className="button-outline"
                    disabled={exportingOrders || filteredOrders.length === 0}
                    onClick={() => {
                      if (fromDate && toDate && fromDate > toDate) {
                        flash("ফ্রম ডেট টু ডেটের চেয়ে বড় হতে পারবে না।");
                        return;
                      }
                      setExportingOrders(true);
                      try {
                        const statusLabel =
                          orderStatusFilter === "all"
                            ? "সব স্ট্যাটাস"
                            : orderStatus[orderStatusFilter];
                        downloadOrdersExcelReport(
                          filteredOrders,
                          fromDate,
                          toDate,
                          statusLabel,
                        );
                        flash(
                          `${filteredOrders.length}টি অর্ডারের রিপোর্ট ডাউনলোড হয়েছে`,
                        );
                      } finally {
                        setExportingOrders(false);
                      }
                    }}
                  >
                    <span>{exportingOrders ? "তৈরি হচ্ছে..." : "রিপোর্ট"}</span>
                    <Download size={16} aria-hidden="true" />
                  </button>
                </div>
                <span>{filteredOrders.length}টি অর্ডার</span>
              </div>
              <div className="orders-list">
                {filteredOrders.length ? (
                  filteredOrders.map((order) => (
                    <OrderCard
                      key={order.id}
                      order={order}
                      storefrontSettings={storefrontSettings}
                      onEdit={(targetOrder) => setEditingOrder(targetOrder)}
                      setOrderStatus={(id, status) =>
                        runAction(
                          () => setOrderStatus(id, status),
                          "অর্ডারের অবস্থা আপডেট হয়েছে",
                        )
                      }
                    />
                  ))
                ) : (
                  <div className="orders-empty">
                    <ClipboardList size={28} />
                    <strong>এখনো কোনো অর্ডার নেই</strong>
                    <span>স্টোরফ্রন্ট থেকে একটি টেস্ট COD অর্ডার দিন।</span>
                  </div>
                )}
              </div>
            </section>
          )}
          {section === "accounts" && <AccountsSection />}
          {section === "storefront" && (
            <StorefrontEditorPanel
              settings={storefrontSettings}
              categories={categories}
              onSave={(nextSettings) =>
                runAction(
                  () => saveStorefrontSettings(nextSettings),
                  "স্টোরফ্রন্ট সেটিংস সংরক্ষণ হয়েছে",
                )
              }
            />
          )}
        </main>
        <footer className="admin-footer">
          <span>MEN'S SIGNATURE · STORE CONTROL</span>
          <span>Supabase database · signed in as {adminUser.email}</span>
        </footer>
      </div>
      {priceCalcModal && (
        <PriceCalculatorModal onClose={() => setPriceCalcModal(false)} />
      )}
      {productModal && (
        <ProductEditor
          product={editingProduct}
          categories={categories}
          products={products}
          onClose={() => setProductModal(false)}
          onSave={(product) => {
            void runAction(async () => {
              await saveProduct(product);
              setProductModal(false);
            }, "পণ্যের তথ্য সংরক্ষণ হয়েছে");
          }}
        />
      )}
      {categoryModal && (
        <CategoryEditor
          category={editingCategory}
          categories={categories}
          onClose={() => setCategoryModal(false)}
          onSave={(cat, newSubs) => {
            void runAction(async () => {
              await saveCategoryWithSubcategories(cat, newSubs);
              setCategoryModal(false);
            }, "ক্যাটাগরি সংরক্ষণ হয়েছে");
          }}
        />
      )}
      {editingOrder && (
        <OrderEditModal
          order={editingOrder}
          products={products}
          onClose={() => setEditingOrder(null)}
          onSave={async (nextOrder) => {
            await runAction(async () => {
              await editOrder(nextOrder);
              setEditingOrder(null);
            }, "অর্ডার ও স্টক আপডেট হয়েছে");
          }}
        />
      )}
      {notice && (
        <div className="toast-message">
          <Check size={16} />
          {notice}
        </div>
      )}
    </div>
  );
}

function Overview({
  products,
  orders,
  lowStock,
  noStock,
  deliveredSales,
  pendingCount,
  setSection,
}: {
  products: Product[];
  orders: Order[];
  lowStock: Product[];
  noStock: Product[];
  deliveredSales: number;
  pendingCount: number;
  setSection: (
    section: "overview" | "products" | "categories" | "orders" | "storefront",
  ) => void;
}) {
  const recent = orders.slice(0, 4);
  return (
    <section>
      <div className="admin-page-heading">
        <div>
          <span className="eyebrow">STORE AT A GLANCE</span>
          <h1>
            সুপ্রভাত, <em>অ্যাডমিন।</em>
          </h1>
          <p>আপনার স্টোরের আজকের সারাংশ।</p>
        </div>
        <button
          className="button-outline"
          onClick={() => setSection("products")}
        >
          <Package size={16} /> পণ্য পরিচালনা
        </button>
      </div>
      <div className="stat-grid">
        <div className="stat-card stat-accent">
          <span className="stat-icon">
            <CircleDollarSign size={19} />
          </span>
          <small>ডেলিভারড বিক্রি</small>
          <strong>{money(deliveredSales)}</strong>
          <span>সম্পন্ন COD অর্ডার</span>
        </div>
        <div className="stat-card">
          <span className="stat-icon">
            <ShoppingBag size={19} />
          </span>
          <small>সর্বমোট অর্ডার</small>
          <strong>{orders.length}</strong>
          <span>{pendingCount}টি নতুন অর্ডার</span>
        </div>
        <div className="stat-card">
          <span className="stat-icon">
            <Boxes size={19} />
          </span>
          <small>সক্রিয় পণ্য</small>
          <strong>{products.filter((product) => product.active).length}</strong>
          <span>{products.length}টি তালিকাভুক্ত</span>
        </div>
        <div className="stat-card">
          <span className="stat-icon warning">
            <Activity size={19} />
          </span>
          <small>কম স্টক</small>
          <strong>{lowStock.length + noStock.length}</strong>
          <span>{noStock.length}টি স্টক শেষ</span>
        </div>
      </div>
      <div className="overview-columns">
        <div className="overview-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">LATEST ACTIVITY</span>
              <h2>সাম্প্রতিক অর্ডার</h2>
            </div>
            <button className="text-link" onClick={() => setSection("orders")}>
              সব অর্ডার <ArrowUpRight size={15} />
            </button>
          </div>
          {recent.length ? (
            <div className="mini-order-list">
              {recent.map((order) => (
                <div className="mini-order" key={order.id}>
                  <div className="mini-order-avatar">
                    {order.customer.name.slice(0, 1)}
                  </div>
                  <div className="mini-order-customer">
                    <strong>{order.customer.name}</strong>
                    <small>
                      {order.id} · {order.lines.length}টি আইটেম
                    </small>
                  </div>
                  <strong className="mini-order-amount">
                    {money(order.total)}
                  </strong>
                  <span className={`order-status ${statusStyle[order.status]}`}>
                    {orderStatus[order.status]}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="panel-empty">
              এখনো কোনো অর্ডার আসেনি। স্টোরে একটি টেস্ট অর্ডার দিন।
            </div>
          )}
        </div>
        <div className="overview-panel inventory-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">INVENTORY WATCH</span>
              <h2>স্টক সতর্কতা</h2>
            </div>
            <button
              className="text-link"
              onClick={() => setSection("products")}
            >
              ইনভেন্টরি <ArrowUpRight size={15} />
            </button>
          </div>
          {noStock.concat(lowStock).slice(0, 5).length ? (
            <div className="low-stock-list">
              {noStock
                .concat(lowStock)
                .slice(0, 5)
                .map((product) => (
                  <div key={product.id} className="low-stock-row">
                    <img src={product.image} alt="" />
                    <span>
                      <strong>{product.name}</strong>
                      <small>
                        {(product.stock &&
                          Object.entries(product.stock)
                            .filter(([, count]) => count < 2)
                            .map(([size]) => size)
                            .join(", ")) ||
                          "স্টক সতর্কতা"}
                      </small>
                    </span>
                    <b
                      className={
                        totalStock(product) === 0 ? "stock-none" : "stock-low"
                      }
                    >
                      {totalStock(product)}টি
                    </b>
                  </div>
                ))}
            </div>
          ) : (
            <div className="inventory-good">
              <Check size={19} /> সব পণ্যের স্টক ঠিক আছে।
            </div>
          )}
        </div>
      </div>
      <div className="admin-tip">
        <Truck size={17} />
        <span>
          <strong>COD অর্ডার:</strong> অর্ডার এলে ফোনে গ্রাহকের সঙ্গে নিশ্চিত
          করে স্ট্যাটাস আপডেট করুন।
        </span>
        <button onClick={() => setSection("orders")}>
          অর্ডার দেখুন <ArrowRightIcon />
        </button>
      </div>
      <div className="overview-quick-links">
        <button onClick={() => setSection("products")}>
          <Plus size={16} /> নতুন পণ্য যোগ করুন
        </button>
        <button onClick={() => setSection("categories")}>
          <Tag size={16} /> ক্যাটাগরি সাজান
        </button>
        <button onClick={() => setSection("orders")}>
          <Truck size={16} /> অর্ডার পাঠান
        </button>
      </div>
    </section>
  );
}

function ArrowRightIcon() {
  return <ArrowUpRight size={14} />;
}

// আপলোড করা হলেও সেভ না করা (বা বদলে ফেলা) ছবি ফর্ম বন্ধ হলে মুছে দেয়
function useUnsavedUploadCleanup() {
  const uploaded = useRef(new Set<string>());
  const submitted = useRef(new Set<string>());
  const closed = useRef(false);

  const flush = useCallback(() => {
    void removeUnusedStoreImages(
      [...uploaded.current].filter((url) => !submitted.current.has(url)),
    );
  }, []);

  const track = useCallback((url: string) => {
    if (!url) return;
    uploaded.current.add(url);
    // ফর্ম বন্ধ হওয়ার পর আপলোড শেষ হলে সাথে সাথেই মুছে ফেলা
    if (closed.current) void removeUnusedStoreImages([url]);
  }, []);

  // সেভ করতে পাঠানো ছবি মোছা হবে না
  const keep = useCallback((...urls: string[]) => {
    urls.forEach((url) => submitted.current.add(url.trim()));
  }, []);

  useEffect(() => {
    closed.current = false;
    return () => {
      closed.current = true;
      flush();
    };
  }, [flush]);

  return { track, keep, flush };
}

function ImageUploadControls({
  imageUrl,
  previewAlt,
  onChange,
  onBusyChange,
  showThumbnail = false,
  maxSide = 2560,
}: {
  maxSide?: number;
  showThumbnail?: boolean;
  imageUrl: string;
  previewAlt: string;
  onChange: (url: string) => void;
  onBusyChange: (delta: 1 | -1) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const url = imageUrl.trim();

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "10px",
        flexWrap: "wrap",
        marginTop: "8px",
      }}
    >
      <input
        type="file"
        accept="image/*"
        aria-label={`${previewAlt} আপলোড`}
        disabled={uploading}
        onChange={async (e) => {
          const input = e.target;
          const file = input.files?.[0];
          if (!file) return;
          setUploading(true);
          onBusyChange(1);
          try {
            onChange(await uploadStoreImageFile(file, maxSide));
          } catch (err) {
            console.error("Image upload failed:", err);
            alert(err instanceof Error ? err.message : "ছবি আপলোড করা যায়নি।");
          } finally {
            setUploading(false);
            onBusyChange(-1);
            input.value = "";
          }
        }}
      />
      {uploading && <small role="status">আপলোড হচ্ছে...</small>}
      {url && (
        <>
          {showThumbnail && (
            <img
              src={url}
              alt={previewAlt}
              style={{
                width: "56px",
                height: "56px",
                objectFit: "cover",
                borderRadius: "6px",
                border: "1px solid #dce3de",
                background: "#ffffff",
              }}
            />
          )}
          <button
            type="button"
            className="button-outline"
            disabled={uploading}
            onClick={() => onChange("")}
          >
            ছবি সরান
          </button>
        </>
      )}
    </div>
  );
}

function BannerFieldsBlock({
  heading,
  badge,
  banner,
  onChange,
  onImageUpload,
  onBusyChange,
}: {
  heading: string;
  badge: string;
  banner: MidBannerSettings;
  onChange: (next: MidBannerSettings) => void;
  onImageUpload: (url: string) => void;
  onBusyChange: (delta: 1 | -1) => void;
}) {
  return (
    <div className="stock-editor" style={{ marginTop: "10px" }}>
      <div className="stock-editor-title">
        <strong>{heading}</strong>
        <span>{badge}</span>
      </div>
      <div className="form-grid-2" style={{ marginTop: "8px" }}>
        <label>
          উপরের ছোট লেখা (Eyebrow)
          <input
            value={banner.eyebrow}
            onChange={(e) => onChange({ ...banner, eyebrow: e.target.value })}
            placeholder="SEASONAL EDIT · BANNER"
          />
        </label>
        <label>
          অ্যারো বাটনের লিংক (যেমন: #shop বা https://...)
          <input
            value={banner.link}
            onChange={(e) => onChange({ ...banner, link: e.target.value })}
            placeholder="#shop"
          />
        </label>
      </div>
      <label style={{ marginTop: "8px" }}>
        ব্যানারের মূল টেক্সট / শিরোনাম
        <input
          value={banner.title}
          onChange={(e) => onChange({ ...banner, title: e.target.value })}
          placeholder="ব্যানারের শিরোনাম"
        />
      </label>
      <label style={{ marginTop: "8px" }}>
        ব্যানারের বর্ণনা / সাবটাইটেল
        <input
          value={banner.subtitle}
          onChange={(e) => onChange({ ...banner, subtitle: e.target.value })}
          placeholder="ব্যানারের সংক্ষিপ্ত বর্ণনা"
        />
      </label>
      <label style={{ marginTop: "8px" }}>
        ব্যানারের ছবি (Image URL — খালি রাখলে সিম্বল/টেক্সট ব্যানার দেখাবে)
        <input
          value={banner.image}
          onChange={(e) => onChange({ ...banner, image: e.target.value })}
          placeholder="https://..."
        />
      </label>
      {banner.image.trim() && (
        <div
          style={{
            marginTop: "8px",
            borderRadius: "8px",
            overflow: "hidden",
            border: "1px solid #e2e8e4",
            maxHeight: "140px",
            background: "#f8faf9",
          }}
        >
          <img
            src={banner.image.trim()}
            alt={banner.title || heading}
            style={{
              width: "100%",
              height: "136px",
              objectFit: "cover",
              display: "block",
            }}
          />
        </div>
      )}
      <ImageUploadControls
        imageUrl={banner.image}
        previewAlt={`${heading} ছবি`}
        onChange={onImageUpload}
        onBusyChange={onBusyChange}
      />
    </div>
  );
}

function StorefrontEditorPanel({
  settings,
  categories,
  onSave,
}: {
  settings: StorefrontSettings;
  categories: Category[];
  onSave: (nextSettings: StorefrontSettings) => Promise<void>;
}) {
  const [draft, setDraft] = useState<StorefrontSettings>(() =>
    ensureEditableStorefrontDraft(settings),
  );
  const [saving, setSaving] = useState(false);
  const [uploads, setUploads] = useState(0);
  const changeUploads = (delta: 1 | -1) => setUploads((n) => n + delta);
  const { track, keep, flush } = useUnsavedUploadCleanup();

  useEffect(() => {
    setDraft(ensureEditableStorefrontDraft(settings));
  }, [settings]);

  const rootCategories = categories.filter((category) => !category.parentId);

  const toggleFooterCategory = (categoryId: string) => {
    setDraft((prev) => {
      const exists = prev.footerShopCategoryIds.includes(categoryId);
      return {
        ...prev,
        footerShopCategoryIds: exists
          ? prev.footerShopCategoryIds.filter((id) => id !== categoryId)
          : [...prev.footerShopCategoryIds, categoryId],
      };
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      keep(
        draft.heroImage,
        draft.banner01.image,
        draft.banner02.image,
        draft.banner03.image,
      );
      await onSave(ensureEditableStorefrontDraft(draft));
      flush();
    } finally {
      setSaving(false);
    }
  };

  const toggleSocialEnabled = (key: SocialLinkItem["key"]) => {
    setDraft((prev) => ({
      ...prev,
      socialLinks: prev.socialLinks.map((item) =>
        item.key === key ? { ...item, enabled: !item.enabled } : item,
      ),
    }));
  };

  const updateSocialUrl = (key: SocialLinkItem["key"], url: string) => {
    setDraft((prev) => ({
      ...prev,
      socialLinks: prev.socialLinks.map((item) =>
        item.key === key ? { ...item, url } : item,
      ),
    }));
  };

  const updatePolicyField = (
    id: PolicyItemSettings["id"],
    field: "title" | "content",
    value: string,
  ) => {
    setDraft((prev) => ({
      ...prev,
      policies: prev.policies.map((item) =>
        item.id === id ? { ...item, [field]: value } : item,
      ),
    }));
  };

  return (
    <section>
      <div className="admin-page-heading">
        <div>
          <span className="eyebrow">STOREFRONT CUSTOMIZER</span>
          <h1>স্টোরফ্রন্ট সম্পাদনা</h1>
          <p>
            নেভিগেশন বার, হিরো ব্যানার, সেকশন শিরোনাম, মিড-ব্যানার ও ফুটারের
            তথ্য পরিবর্তন করে সংরক্ষণ করুন।
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            className="button-outline"
            disabled={saving || uploads > 0}
            onClick={() =>
              setDraft(
                ensureEditableStorefrontDraft(DEFAULT_STOREFRONT_SETTINGS),
              )
            }
          >
            <RotateCcw size={15} /> ডিফল্টে ফেরান
          </button>
          <button
            type="submit"
            form="storefront-settings-form"
            className="button-green"
            disabled={saving || uploads > 0}
          >
            <Check size={16} />{" "}
            {saving ? "সংরক্ষণ হচ্ছে..." : "পরিবর্তন সংরক্ষণ করুন"}
          </button>
        </div>
      </div>

      <form
        id="storefront-settings-form"
        className="admin-editor-form"
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        style={{ display: "grid", gap: "18px" }}
      >
        {/* ১. নেভিগেশন বার ও লোগো */}
        <div className="stock-editor">
          <div className="stock-editor-title">
            <strong>নেভিগেশন বার ও লোগো</strong>
            <span>উপরের অ্যানাউন্সমেন্ট টেক্সট, লোগো ও ব্র্যান্ড টেক্সট</span>
          </div>
          <div className="form-grid-2" style={{ marginTop: "8px" }}>
            <label>
              নেভিগেশন বারের উপরের লেখা (প্রথম অংশ)
              <input
                value={draft.announcementPrimary}
                onChange={(e) =>
                  setDraft({ ...draft, announcementPrimary: e.target.value })
                }
                placeholder="নতুন কালেকশনে সীমিত সময়ের মূল্যছাড়"
              />
            </label>
            <label>
              নেভিগেশন বারের উপরের লেখা (দ্বিতীয় অংশ)
              <input
                value={draft.announcementSecondary}
                onChange={(e) =>
                  setDraft({ ...draft, announcementSecondary: e.target.value })
                }
                placeholder="সারা বাংলাদেশে ক্যাশ অন ডেলিভারি"
              />
            </label>
          </div>
          <div className="form-grid-2" style={{ marginTop: "8px" }}>
            <label>
              লোগো / মনোগ্রাম টেক্সট (যেমন: MS)
              <input
                value={draft.brandMonogram}
                onChange={(e) =>
                  setDraft({ ...draft, brandMonogram: e.target.value })
                }
                placeholder="MS"
              />
            </label>
            <label>
              নেভিগেশন বারের ব্র্যান্ড নাম
              <input
                value={draft.brandName}
                onChange={(e) =>
                  setDraft({ ...draft, brandName: e.target.value })
                }
                placeholder="MEN'S SIGNATURE"
              />
            </label>
          </div>
          <div style={{ marginTop: "10px", display: "grid", gap: "8px" }}>
            <label style={{ margin: 0 }}>
              লোগো আইকন ছবির লিংক (URL) বা আপলোড
              <input
                value={draft.brandLogoUrl ?? ""}
                onChange={(e) =>
                  setDraft({ ...draft, brandLogoUrl: e.target.value })
                }
                placeholder="https://... (খালি রাখলে উপরের মনোগ্রাম টেক্সট দেখাবে)"
              />
            </label>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                flexWrap: "wrap",
              }}
            >
              <input
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const uploadedUrl = await uploadBrandLogoFile(file);
                    setDraft((prev) => ({
                      ...prev,
                      brandLogoUrl: uploadedUrl,
                    }));
                  } catch (err) {
                    console.error("Logo upload failed:", err);
                    alert(
                      err instanceof Error
                        ? err.message
                        : "লোগো ছবি আপলোড করা যায়নি।",
                    );
                  } finally {
                    e.target.value = "";
                  }
                }}
              />
              {(draft.brandLogoUrl ?? "").trim() && (
                <>
                  <img
                    src={(draft.brandLogoUrl ?? "").trim()}
                    alt="Logo Preview"
                    style={{
                      width: "34px",
                      height: "34px",
                      objectFit: "contain",
                      borderRadius: "6px",
                      border: "1px solid #dce3de",
                      background: "#ffffff",
                      padding: "2px",
                    }}
                  />
                  <button
                    type="button"
                    className="button-outline"
                    onClick={() => setDraft({ ...draft, brandLogoUrl: "" })}
                  >
                    ছবি সরান
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* ২. হিরো ব্যানার, টেক্সট ও বাটন লিংক */}
        <div className="stock-editor">
          <div className="stock-editor-title">
            <strong>হিরো ব্যানার, উপরের লেখা ও বাটন</strong>
            <span>হিরো ছবি, হেডিং, বর্ণনা ও লিংক করা বাটন</span>
          </div>
          <label style={{ marginTop: "8px" }}>
            হিরো ব্যানারের ছবি (Image URL)
            <input
              value={draft.heroImage}
              onChange={(e) =>
                setDraft({ ...draft, heroImage: e.target.value })
              }
              placeholder="https://..."
            />
          </label>
          {draft.heroImage.trim() && (
            <div
              style={{
                marginTop: "8px",
                borderRadius: "8px",
                overflow: "hidden",
                border: "1px solid #e2e8e4",
                maxHeight: "160px",
                background: "#f8faf9",
              }}
            >
              <img
                src={draft.heroImage.trim()}
                alt="Hero Preview"
                style={{
                  width: "100%",
                  height: "156px",
                  objectFit: "cover",
                  display: "block",
                }}
              />
            </div>
          )}
          <ImageUploadControls
            imageUrl={draft.heroImage}
            previewAlt="হিরো ব্যানার ছবি"
            onChange={(url) => {
              track(url);
              setDraft((prev) => ({ ...prev, heroImage: url }));
            }}
            onBusyChange={changeUploads}
          />
          <div className="form-grid-2" style={{ marginTop: "8px" }}>
            <label>
              হিরো উপরের ছোট লেখা (Eyebrow)
              <input
                value={draft.heroEyebrow}
                onChange={(e) =>
                  setDraft({ ...draft, heroEyebrow: e.target.value })
                }
              />
            </label>
            <label>
              সিজন / ব্যাজ টেক্সট
              <input
                value={draft.heroSeasonBadge}
                onChange={(e) =>
                  setDraft({ ...draft, heroSeasonBadge: e.target.value })
                }
              />
            </label>
          </div>
          <div className="form-grid-2" style={{ marginTop: "8px" }}>
            <label>
              হিরো মূল হেডিং — প্রথম অংশ
              <input
                value={draft.heroHeadingLine1}
                onChange={(e) =>
                  setDraft({ ...draft, heroHeadingLine1: e.target.value })
                }
              />
            </label>
            <label>
              হিরো মূল হেডিং — হাইলাইট শব্দ
              <input
                value={draft.heroHeadingEmphasis}
                onChange={(e) =>
                  setDraft({ ...draft, heroHeadingEmphasis: e.target.value })
                }
              />
            </label>
          </div>
          <label style={{ marginTop: "8px" }}>
            হিরো মূল হেডিং — শেষ অংশ
            <input
              value={draft.heroHeadingLine2}
              onChange={(e) =>
                setDraft({ ...draft, heroHeadingLine2: e.target.value })
              }
            />
          </label>
          <label style={{ marginTop: "8px" }}>
            হিরো ব্যানারের বর্ণনা
            <textarea
              rows={2}
              value={draft.heroDescription}
              onChange={(e) =>
                setDraft({ ...draft, heroDescription: e.target.value })
              }
            />
          </label>
          <div className="form-grid-2" style={{ marginTop: "8px" }}>
            <label>
              হিরো বাটনের টেক্সট
              <input
                value={draft.heroCtaText}
                onChange={(e) =>
                  setDraft({ ...draft, heroCtaText: e.target.value })
                }
                placeholder="কালেকশন দেখুন"
              />
            </label>
            <label>
              হিরো বাটনের লিংক (যেমন: #shop বা https://...)
              <input
                value={draft.heroCtaLink}
                onChange={(e) =>
                  setDraft({ ...draft, heroCtaLink: e.target.value })
                }
                placeholder="#shop"
              />
            </label>
          </div>
          <div className="form-grid-2" style={{ marginTop: "8px" }}>
            <label>
              হিরো ফুটনোট (বাম)
              <input
                value={draft.heroFootnoteLeft}
                onChange={(e) =>
                  setDraft({ ...draft, heroFootnoteLeft: e.target.value })
                }
              />
            </label>
            <label>
              হিরো ফুটনোট (ডান)
              <input
                value={draft.heroFootnoteRight}
                onChange={(e) =>
                  setDraft({ ...draft, heroFootnoteRight: e.target.value })
                }
              />
            </label>
          </div>
          <label style={{ marginTop: "8px" }}>
            হিরো সাইড লেবেল
            <input
              value={draft.heroSideLabel}
              onChange={(e) =>
                setDraft({ ...draft, heroSideLabel: e.target.value })
              }
            />
          </label>
        </div>

        {/* ৩. বিভিন্ন সেকশনের টাইটেল ও সাবটাইটেল/আইব্রো */}
        <div className="stock-editor">
          <div className="stock-editor-title">
            <strong>বিভিন্ন সেকশনের টাইটেল ও সাবটাইটেল</strong>
            <span>ক্যাটাগরি, নতুন পণ্য, বেস্ট সেলার এবং সকল পণ্য সেকশন</span>
          </div>
          <div className="form-grid-2" style={{ marginTop: "8px" }}>
            <label>
              ক্যাটাগরি সেকশন — সাবটাইটেল / আইব্রো
              <input
                value={draft.categoriesEyebrow}
                onChange={(e) =>
                  setDraft({ ...draft, categoriesEyebrow: e.target.value })
                }
              />
            </label>
            <label>
              ক্যাটাগরি সেকশন — টাইটেল (প্রথম অংশ)
              <input
                value={draft.categoriesTitlePrefix}
                onChange={(e) =>
                  setDraft({ ...draft, categoriesTitlePrefix: e.target.value })
                }
              />
            </label>
          </div>
          <div className="form-grid-2" style={{ marginTop: "8px" }}>
            <label>
              ক্যাটাগরি সেকশন — টাইটেল (হাইলাইট অংশ)
              <input
                value={draft.categoriesTitleEmphasis}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    categoriesTitleEmphasis: e.target.value,
                  })
                }
              />
            </label>
            <label>
              নতুন পণ্য সেকশন — সাবটাইটেল / আইব্রো
              <input
                value={draft.newArrivalEyebrow}
                onChange={(e) =>
                  setDraft({ ...draft, newArrivalEyebrow: e.target.value })
                }
              />
            </label>
          </div>
          <div className="form-grid-2" style={{ marginTop: "8px" }}>
            <label>
              নতুন পণ্য সেকশন — টাইটেল
              <input
                value={draft.newArrivalTitle}
                onChange={(e) =>
                  setDraft({ ...draft, newArrivalTitle: e.target.value })
                }
              />
            </label>
            <label>
              বেস্ট সেলার সেকশন — সাবটাইটেল / আইব্রো
              <input
                value={draft.bestSellerEyebrow}
                onChange={(e) =>
                  setDraft({ ...draft, bestSellerEyebrow: e.target.value })
                }
              />
            </label>
          </div>
          <div className="form-grid-2" style={{ marginTop: "8px" }}>
            <label>
              বেস্ট সেলার সেকশন — টাইটেল (প্রথম অংশ)
              <input
                value={draft.bestSellerTitlePrefix}
                onChange={(e) =>
                  setDraft({ ...draft, bestSellerTitlePrefix: e.target.value })
                }
              />
            </label>
            <label>
              বেস্ট সেলার সেকশন — টাইটেল (হাইলাইট অংশ)
              <input
                value={draft.bestSellerTitleEmphasis}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    bestSellerTitleEmphasis: e.target.value,
                  })
                }
              />
            </label>
          </div>
          <div className="form-grid-2" style={{ marginTop: "8px" }}>
            <label>
              সকল পণ্য (Shop) সেকশন — সাবটাইটেল / আইব্রো
              <input
                value={draft.shopEyebrow}
                onChange={(e) =>
                  setDraft({ ...draft, shopEyebrow: e.target.value })
                }
              />
            </label>
            <label>
              সকল পণ্য (Shop) সেকশন — টাইটেল
              <input
                value={draft.shopTitle}
                onChange={(e) =>
                  setDraft({ ...draft, shopTitle: e.target.value })
                }
              />
            </label>
          </div>
        </div>

        {/* ৪. সেকশনের মাঝের ব্যানারসমূহ */}
        <div>
          <BannerFieldsBlock
            heading="মিড-সেকশন ব্যানার ০১"
            badge="ছবি, টেক্সট ও অ্যারো লিংক"
            banner={draft.banner01}
            onChange={(next) => setDraft({ ...draft, banner01: next })}
            onImageUpload={(url) => {
              track(url);
              setDraft((prev) => ({
                ...prev,
                banner01: { ...prev.banner01, image: url },
              }));
            }}
            onBusyChange={changeUploads}
          />
          <BannerFieldsBlock
            heading="মিড-সেকশন ব্যানার ০২"
            badge="ছবি, টেক্সট ও অ্যারো লিংক"
            banner={draft.banner02}
            onChange={(next) => setDraft({ ...draft, banner02: next })}
            onImageUpload={(url) => {
              track(url);
              setDraft((prev) => ({
                ...prev,
                banner02: { ...prev.banner02, image: url },
              }));
            }}
            onBusyChange={changeUploads}
          />
          <BannerFieldsBlock
            heading="মিড-সেকশন ব্যানার ০৩"
            badge="ছবি, টেক্সট ও অ্যারো লিংক"
            banner={draft.banner03}
            onChange={(next) => setDraft({ ...draft, banner03: next })}
            onImageUpload={(url) => {
              track(url);
              setDraft((prev) => ({
                ...prev,
                banner03: { ...prev.banner03, image: url },
              }));
            }}
            onBusyChange={changeUploads}
          />
        </div>

        {/* ৫. ফুটার অংশ */}
        <div className="stock-editor">
          <div className="stock-editor-title">
            <strong>ফুটার অংশের লেখা</strong>
            <span>বর্ণনা, ফুটার নোট ও কপিরাইট</span>
          </div>
          <label style={{ marginTop: "8px" }}>
            ফুটার ব্র্যান্ড বর্ণনা
            <textarea
              rows={2}
              value={draft.footerDescription}
              onChange={(e) =>
                setDraft({ ...draft, footerDescription: e.target.value })
              }
            />
          </label>
          <div className="form-grid-2" style={{ marginTop: "8px" }}>
            <label>
              ফুটার নোট — সাবটাইটেল / আইব্রো
              <input
                value={draft.footerNoteEyebrow}
                onChange={(e) =>
                  setDraft({ ...draft, footerNoteEyebrow: e.target.value })
                }
              />
            </label>
            <label>
              ফুটার নোট — মূল টেক্সট
              <textarea
                rows={2}
                value={draft.footerNoteText}
                onChange={(e) =>
                  setDraft({ ...draft, footerNoteText: e.target.value })
                }
              />
            </label>
          </div>
          <div className="form-grid-2" style={{ marginTop: "8px" }}>
            <label>
              ফুটার বটম বাম টেক্সট
              <input
                value={draft.footerBottomLeft}
                onChange={(e) =>
                  setDraft({ ...draft, footerBottomLeft: e.target.value })
                }
              />
            </label>
            <label>
              ফুটার বটম ডান টেক্সট
              <input
                value={draft.footerBottomRight}
                onChange={(e) =>
                  setDraft({ ...draft, footerBottomRight: e.target.value })
                }
              />
            </label>
          </div>
        </div>

        {/* ৫.১ ফুটার শপ (Shop) ক্যাটাগরি ও All Categories */}
        <div className="stock-editor">
          <div className="stock-editor-title">
            <strong>ফুটার শপ (Shop) অংশ</strong>
            <span>
              যেসব ক্যাটাগরিতে Show in footer মার্ক করা থাকবে শুধু সেগুলো শো হবে
            </span>
          </div>

          <div style={{ display: "grid", gap: "8px", marginTop: "10px" }}>
            {rootCategories.length === 0 ? (
              <small style={{ fontSize: "12px", color: "#69776c" }}>
                এখনো কোনো মূল ক্যাটাগরি তৈরি হয়নি।
              </small>
            ) : (
              rootCategories.map((cat) => {
                const checked = draft.footerShopCategoryIds.includes(cat.id);
                return (
                  <div
                    key={cat.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "12px",
                      padding: "8px 10px",
                      background: "#ffffff",
                      border: "1px solid #e7ebe5",
                    }}
                  >
                    <strong style={{ fontSize: "13px" }}>{cat.name}</strong>
                    <label
                      style={{
                        margin: 0,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        fontSize: "12.5px",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleFooterCategory(cat.id)}
                      />
                      <span>Show in footer</span>
                    </label>
                  </div>
                );
              })
            )}

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
                padding: "8px 10px",
                background: "#f8faf9",
                border: "1px solid #dce3de",
                marginTop: "4px",
              }}
            >
              <div>
                <strong style={{ fontSize: "13px" }}>All Categories</strong>
                <small
                  style={{
                    display: "block",
                    fontSize: "11.5px",
                    color: "#596b5d",
                  }}
                >
                  মার্ক করলে ফুটারে All Categories লিংক দেখাবে এবং ক্লিক করলে
                  Shop All (#shop) সেকশনে নিয়ে যাবে
                </small>
              </div>
              <label
                style={{
                  margin: 0,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  fontSize: "12.5px",
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                <input
                  type="checkbox"
                  checked={draft.footerShowAllCategoriesLink}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      footerShowAllCategoriesLink: e.target.checked,
                    })
                  }
                />
                <span>All Categories</span>
              </label>
            </div>
          </div>
        </div>

        {/* ৬. ফুটার কন্টাক্ট ডিটেইল */}
        <div className="stock-editor">
          <div className="stock-editor-title">
            <strong>ফুটার কন্টাক্ট ডিটেইল</strong>
            <span>ঠিকানা ঐচ্ছিক (খালি রাখলে দেখাবে না), ফোন ও ইমেইল</span>
          </div>
          <div className="form-grid-2" style={{ marginTop: "8px" }}>
            <label>
              কন্টাক্ট সেকশন হেডিং
              <input
                value={draft.contactHeading}
                onChange={(e) =>
                  setDraft({ ...draft, contactHeading: e.target.value })
                }
                placeholder="CONTACT"
              />
            </label>
            <label>
              ঠিকানা (ঐচ্ছিক — ফাঁকা রাখলে শো হবে না)
              <input
                value={draft.contactAddress}
                onChange={(e) =>
                  setDraft({ ...draft, contactAddress: e.target.value })
                }
                placeholder="খালি রাখলে শুধু ফোন ও ইমেইল দেখাবে"
              />
            </label>
          </div>
          <div className="form-grid-2" style={{ marginTop: "8px" }}>
            <label>
              ফোন নম্বর
              <input
                value={draft.contactPhone}
                onChange={(e) =>
                  setDraft({ ...draft, contactPhone: e.target.value })
                }
                placeholder="+880 1700-000000"
              />
            </label>
            <label>
              ইমেইল
              <input
                type="email"
                value={draft.contactEmail}
                onChange={(e) =>
                  setDraft({ ...draft, contactEmail: e.target.value })
                }
                placeholder="support@menssignature.com"
              />
            </label>
          </div>
        </div>

        {/* ৭. ফলো আস (Follow Us) সোশ্যাল আইকন ও লিংক */}
        <div className="stock-editor">
          <div className="stock-editor-title">
            <strong>ফলো আস (Follow Us) ও সোশ্যাল লিংক</strong>
            <span>কোন আইকন দেখাবে তা চালু/বন্ধ করুন এবং লিংক এডিট করুন</span>
          </div>
          <label style={{ marginTop: "8px" }}>
            ফলো আস সেকশন হেডিং
            <input
              value={draft.followUsHeading}
              onChange={(e) =>
                setDraft({ ...draft, followUsHeading: e.target.value })
              }
              placeholder="FOLLOW US"
            />
          </label>
          <div style={{ display: "grid", gap: "8px", marginTop: "10px" }}>
            {draft.socialLinks.map((social) => (
              <div
                key={social.key}
                style={{
                  display: "grid",
                  gridTemplateColumns: "140px 1fr",
                  gap: "10px",
                  alignItems: "center",
                  padding: "8px",
                  background: "#ffffff",
                  border: "1px solid #e7ebe5",
                }}
              >
                <label
                  style={{
                    margin: 0,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "12.5px",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={social.enabled}
                    onChange={() => toggleSocialEnabled(social.key)}
                  />
                  <span>{social.label}</span>
                </label>
                <input
                  value={social.url}
                  onChange={(e) => updateSocialUrl(social.key, e.target.value)}
                  placeholder={`${social.label} URL (https://...)`}
                />
              </div>
            ))}
          </div>
        </div>

        {/* ৮. ফুটার পলিসি লিস্ট ও মডাল কনটেন্ট */}
        <div className="stock-editor">
          <div className="stock-editor-title">
            <strong>ফুটার পলিসি লিস্ট ও মডাল টেক্সট</strong>
            <span>
              ডেলিভারি ও পেমেন্ট, রিটার্ন ও রিফান্ড, এবং এক্সচেঞ্জ পলিসি
            </span>
          </div>
          <label style={{ marginTop: "8px" }}>
            পলিসি সেকশন হেডিং
            <input
              value={draft.policiesHeading}
              onChange={(e) =>
                setDraft({ ...draft, policiesHeading: e.target.value })
              }
              placeholder="POLICIES"
            />
          </label>
          <div style={{ display: "grid", gap: "12px", marginTop: "10px" }}>
            {draft.policies.map((policy) => (
              <div
                key={policy.id}
                style={{
                  padding: "10px",
                  background: "#ffffff",
                  border: "1px solid #e7ebe5",
                  display: "grid",
                  gap: "8px",
                }}
              >
                <label style={{ margin: 0 }}>
                  পলিসি শিরোনাম
                  <input
                    value={policy.title}
                    onChange={(e) =>
                      updatePolicyField(policy.id, "title", e.target.value)
                    }
                  />
                </label>
                <label style={{ margin: 0 }}>
                  পলিসি বিস্তারিত (মডালে দেখাবে)
                  <textarea
                    rows={4}
                    value={policy.content}
                    onChange={(e) =>
                      updatePolicyField(policy.id, "content", e.target.value)
                    }
                  />
                </label>
              </div>
            ))}
          </div>
        </div>

        <div className="editor-actions">
          <button
            type="button"
            className="button-outline"
            disabled={saving || uploads > 0}
            onClick={() =>
              setDraft(
                ensureEditableStorefrontDraft(DEFAULT_STOREFRONT_SETTINGS),
              )
            }
          >
            <RotateCcw size={15} /> ডিফল্টে ফেরান
          </button>
          <button
            type="submit"
            className="button-green"
            disabled={saving || uploads > 0}
          >
            <Check size={16} />{" "}
            {saving ? "সংরক্ষণ হচ্ছে..." : "পরিবর্তন সংরক্ষণ করুন"}
          </button>
        </div>
      </form>
    </section>
  );
}

function CategoriesPanel({
  categories,
  products,
  onCreate,
  onEdit,
  onDelete,
  onCopyLink,
}: {
  categories: Category[];
  products: Product[];
  onCreate: () => void;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
  onCopyLink: (category: Category) => void;
}) {
  const parents = categories.filter((category) => !category.parentId);
  return (
    <section>
      <div className="admin-page-heading">
        <div>
          <span className="eyebrow">COLLECTION STRUCTURE</span>
          <h1>ক্যাটাগরি ও সাবক্যাটাগরি</h1>
          <p>পণ্যের তালিকা সাজাতে ক্যাটাগরি তৈরি ও সম্পাদনা করুন।</p>
        </div>
        <button className="button-green" onClick={onCreate}>
          <Plus size={17} /> ক্যাটাগরি যোগ করুন
        </button>
      </div>
      <div className="category-admin-grid">
        {parents.map((parent, index) => {
          const children = categories.filter(
            (category) => category.parentId === parent.id,
          );
          const count = products.filter(
            (product) => product.categoryId === parent.id,
          ).length;
          return (
            <article className="category-admin-card" key={parent.id}>
              <div className={`category-admin-number tone-${index % 4}`}>
                0{index + 1}
              </div>
              <div className="category-admin-title">
                <span className="eyebrow">PARENT CATEGORY · {count} পণ্য</span>
                <h2>{parent.name}</h2>
                <button className="text-link" onClick={() => onEdit(parent)}>
                  সম্পাদনা <ArrowUpRight size={14} />
                </button>
              </div>
              {/* ডিলিট বাটনের একই ডিজাইন, নিজের প্রস্থ + ৮px বামে সরানো */}
              <button
                type="button"
                className="category-delete"
                style={{ transform: "translateX(calc(-100% - 8px))" }}
                onClick={() => onCopyLink(parent)}
                title="ক্যাটাগরির লিংক কপি করুন"
                aria-label="ক্যাটাগরির লিংক কপি করুন"
              >
                <Copy size={16} />
              </button>
              <button
                className="category-delete"
                onClick={() => onDelete(parent)}
                aria-label="ক্যাটাগরি মুছুন"
              >
                <Trash2 size={16} />
              </button>
              <div className="subcategory-list">
                <span>সাবক্যাটাগরি</span>
                {children.map((child) => (
                  <div key={child.id}>
                    <i />
                    <strong>{child.name}</strong>
                    <small>
                      {
                        products.filter(
                          (product) => product.subcategoryId === child.id,
                        ).length
                      }{" "}
                      পণ্য
                    </small>
                    <button
                      onClick={() => onEdit(child)}
                      aria-label="সাবক্যাটাগরি সম্পাদনা"
                    >
                      সম্পাদনা
                    </button>
                    <button
                      type="button"
                      className="delete-icon"
                      onClick={() => onCopyLink(child)}
                      title="সাবক্যাটাগরির লিংক কপি করুন"
                      aria-label="সাবক্যাটাগরির লিংক কপি করুন"
                    >
                      <Copy size={14} />
                    </button>
                    <button
                      className="delete-icon"
                      onClick={() => onDelete(child)}
                      aria-label="সাবক্যাটাগরি মুছুন"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                {!children.length && (
                  <small className="no-subcategory">
                    এখনো কোনো সাবক্যাটাগরি নেই।
                  </small>
                )}
              </div>
            </article>
          );
        })}
        {!parents.length && (
          <div className="panel-empty">এখনো ক্যাটাগরি তৈরি হয়নি।</div>
        )}
      </div>
    </section>
  );
}

function OrderCard({
  order,
  storefrontSettings,
  onEdit,
  setOrderStatus,
}: {
  order: Order;
  storefrontSettings: StorefrontSettings;
  onEdit: (order: Order) => void;
  setOrderStatus: (id: string, status: OrderStatus) => Promise<void>;
}) {
  const [expanded, setExpanded] = useState(false);
  const time = new Intl.DateTimeFormat("bn-BD", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(order.createdAt));
  const nextStatuses: Partial<Record<OrderStatus, OrderStatus[]>> = {
    pending: ["confirmed", "cancelled"],
    confirmed: ["packed", "cancelled"],
    packed: ["shipped", "cancelled"],
    shipped: ["delivered", "cancelled"],
  };
  const choices =
    order.status === "delivered" || order.status === "cancelled"
      ? [order.status]
      : [order.status, ...(nextStatuses[order.status] ?? [])];

  const telHref = `tel:${normalizePhoneForTel(order.customer.phone)}`;
  const whatsAppHref = buildWhatsAppUrl(order.customer.phone);

  const quickButtonStyle = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "30px",
    height: "30px",
    borderRadius: "6px",
    border: "1px solid #111111",
    background: "#ffffff",
    color: "#111111",
    textDecoration: "none",
    flexShrink: 0,
  };

  return (
    <article className="order-card">
      <div className="order-card-main">
        <button
          className="order-expand"
          onClick={() => setExpanded((value) => !value)}
          aria-label="অর্ডারের বিস্তারিত"
        >
          <ChevronDown className={expanded ? "chevron-up" : ""} size={17} />
        </button>
        <div className="order-number">
          <strong>{order.id}</strong>
          <small>{time}</small>
        </div>
        <div
          className="order-customer-contact"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          <div
            className="order-customer"
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "2px",
              minWidth: 0,
              flex: 1,
            }}
          >
            <strong>{order.customer.name}</strong>
            <small>{order.customer.phone}</small>
            <small>
              {order.customer.address}, {order.customer.district}
            </small>
          </div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              alignSelf: "center",
              gap: "6px",
              flexShrink: 0,
            }}
          >
            <a
              href={telHref}
              title="কল করুন"
              aria-label={`${order.customer.name} কে কল করুন`}
              style={quickButtonStyle}
            >
              <Phone size={14} strokeWidth={2} />
            </a>
            <a
              href={whatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
              title="হোয়াটসঅ্যাপে মেসেজ করুন"
              aria-label={`${order.customer.name} এর হোয়াটসঅ্যাপে মেসেজ করুন`}
              style={quickButtonStyle}
            >
              <MessageCircle size={14} strokeWidth={2} />
            </a>
            <button
              type="button"
              onClick={() => printOrderInvoice(order, storefrontSettings)}
              title="ইনভয়েস প্রিন্ট / PDF সেভ করুন"
              aria-label={`${order.id} এর ইনভয়েস প্রিন্ট করুন`}
              style={{ ...quickButtonStyle, cursor: "pointer" }}
            >
              <Printer size={14} strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={() => onEdit(order)}
              title="অর্ডার এডিট করুন"
              aria-label={`${order.id} অর্ডার এডিট করুন`}
              style={{ ...quickButtonStyle, cursor: "pointer" }}
            >
              <Pencil size={14} strokeWidth={2} />
            </button>
          </div>
        </div>
        <div className="order-items-count">
          {order.lines.reduce((sum, line) => sum + line.quantity, 0)} আইটেম
        </div>
        <div className="order-value">
          <strong>{money(order.total)}</strong>
          <small>COD</small>
        </div>
        <span className={`order-status ${statusStyle[order.status]}`}>
          {orderStatus[order.status]}
        </span>
        <select
          aria-label="অর্ডারের অবস্থা"
          disabled={
            order.status === "cancelled" || order.status === "delivered"
          }
          value={order.status}
          onChange={(event) => {
            const status = event.target.value as OrderStatus;
            if (
              status === "cancelled" &&
              !window.confirm(
                "অর্ডার বাতিল করলে স্টক আবার যোগ হবে। চালিয়ে যাবেন?",
              )
            )
              return;
            void setOrderStatus(order.id, status);
          }}
        >
          {choices.map((status) => (
            <option key={status} value={status}>
              {orderStatus[status]}
            </option>
          ))}
        </select>
      </div>
      {expanded && (
        <div className="order-expanded" style={{ display: "block" }}>
          <style>{`
            .order-lines-table {
              width: 100%;
              border-collapse: collapse;
              font-size: 13px;
              table-layout: fixed;
            }
            .order-lines-table th,
            .order-lines-table td {
              padding: 8px 6px;
              border-bottom: 1px solid #edf1ef;
              vertical-align: middle;
            }
            .order-col-index { width: 40px; text-align: left; color: #52645c; }
            .order-col-image { width: 52px; text-align: left; }
            .order-col-name {
              text-align: left;
              font-weight: 600;
              white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
            }
            .order-col-size { width: 84px; text-align: left; color: #52645c; }
            .order-col-price { width: 96px; text-align: right; }
            .order-col-qty { width: 70px; text-align: center; }
            .order-col-total { width: 112px; text-align: right; font-weight: 600; }

            @media (max-width: 640px) {
              .order-lines-table {
                font-size: 12px;
              }
              .order-col-size,
              .order-col-price {
                display: none;
              }
              .order-col-index { width: 30px; }
              .order-col-image { width: 44px; }
              .order-col-qty { width: 48px; }
              .order-col-total { width: 84px; }
              .order-breakdown-box {
                width: 100% !important;
                max-width: 260px;
              }
            }
          `}</style>

          <table className="order-lines-table">
            <thead>
              <tr style={{ color: "#52645c", fontSize: "12px" }}>
                <th className="order-col-index">ক্রম</th>
                <th className="order-col-image">ছবি</th>
                <th className="order-col-name">পণ্যের নাম</th>
                <th className="order-col-size">সাইজ</th>
                <th className="order-col-price">প্রাইস</th>
                <th className="order-col-qty">কোয়ান্টিটি</th>
                <th className="order-col-total">টোটাল প্রাইস</th>
              </tr>
            </thead>
            <tbody>
              {order.lines.map((line, index) => (
                <tr key={`${line.productId}-${line.size}-${index}`}>
                  <td className="order-col-index">{index + 1}</td>
                  <td className="order-col-image">
                    <img
                      src={line.image}
                      alt={line.name}
                      style={{
                        width: "36px",
                        height: "36px",
                        objectFit: "cover",
                        borderRadius: "6px",
                        display: "block",
                      }}
                    />
                  </td>
                  <td className="order-col-name" title={line.name}>
                    {line.name}
                  </td>
                  <td className="order-col-size">{line.size}</td>
                  <td className="order-col-price">{money(line.unitPrice)}</td>
                  <td className="order-col-qty">{line.quantity}</td>
                  <td className="order-col-total">
                    {money(line.unitPrice * line.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              marginTop: "10px",
            }}
          >
            <div
              className="order-breakdown-box"
              style={{
                width: "280px",
                display: "grid",
                gridTemplateColumns: "1fr auto",
                rowGap: "6px",
                columnGap: "24px",
                fontSize: "13px",
                alignItems: "center",
              }}
            >
              <span style={{ textAlign: "left", color: "#52645c" }}>
                সাব টোটাল
              </span>
              <span style={{ textAlign: "right" }}>
                {money(order.subtotal)}
              </span>

              {Math.max(0, Number(order.discount ?? 0)) > 0 && (
                <>
                  <span style={{ textAlign: "left", color: "#047857" }}>
                    ডিসকাউন্ট
                  </span>
                  <span style={{ textAlign: "right", color: "#047857" }}>
                    -{money(Number(order.discount))}
                  </span>
                </>
              )}

              <span style={{ textAlign: "left", color: "#52645c" }}>
                ডেলিভারি চার্জ
              </span>
              <span style={{ textAlign: "right" }}>
                {money(order.shipping)}
              </span>

              <strong
                style={{
                  textAlign: "left",
                  borderTop: "1px solid #d9e0dc",
                  paddingTop: "6px",
                  marginTop: "2px",
                }}
              >
                টোটাল
              </strong>
              <strong
                style={{
                  textAlign: "right",
                  borderTop: "1px solid #d9e0dc",
                  paddingTop: "6px",
                  marginTop: "2px",
                }}
              >
                {money(order.total)}
              </strong>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

function ProductEditor({
  product,
  categories,
  products,
  onClose,
  onSave: submitProduct,
}: {
  product: Product | null;
  categories: Category[];
  products: Product[];
  onClose: () => void;
  onSave: (product: Product) => void;
}) {
  const extendedProduct = product as ProductWithPriceVariants | null;
  const roots = categories.filter((category) => !category.parentId);
  const initialRoot = product?.categoryId ?? roots[0]?.id ?? "";
  const initialSub =
    categories.find((category) => category.id === product?.subcategoryId)?.id ??
    categories.find((category) => category.parentId === initialRoot)?.id ??
    "";
  const initialIsFreeSize = product
    ? isFreeSizeOnlyStock(product.stock)
    : false;
  const initialHasPriceVariants = Boolean(
    extendedProduct?.hasPriceVariants ||
    (extendedProduct?.priceVariants &&
      Object.keys(extendedProduct.priceVariants).length > 0),
  );

  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [categoryId, setCategoryId] = useState(initialRoot);
  const [subcategoryId, setSubcategoryId] = useState(initialSub);
  const [price, setPrice] = useState(product?.price ?? 0);
  const [compareAt, setCompareAt] = useState(product?.compareAt ?? 0);
  const [image, setImage] = useState(
    product?.image ?? products[0]?.image ?? "",
  );

  const [uploads, setUploads] = useState(0);
  const { track, keep } = useUnsavedUploadCleanup();
  const onSave = (next: Product) => {
    keep(next.image);
    submitProduct(next);
  };

  const [isFreeSize, setIsFreeSize] = useState(initialIsFreeSize);
  const [freeSizeStock, setFreeSizeStock] = useState<number>(
    initialIsFreeSize ? (Object.values(product?.stock ?? {})[0] ?? 0) : 0,
  );
  const [confirmFreeSizeOpen, setConfirmFreeSizeOpen] = useState(false);

  const [stock, setStock] = useState<Record<string, number>>(
    initialIsFreeSize
      ? { M: 0, L: 0, XL: 0 }
      : (product?.stock ?? {
          XS: 0,
          S: 0,
          M: 0,
          L: 0,
          XL: 0,
          "2XL": 0,
          "3XL": 0,
        }),
  );
  const [customSize, setCustomSize] = useState("");
  const [measurements, setMeasurements] = useState<string[]>(
    initialIsFreeSize ? [] : (product?.sizeGuide?.measurements ?? []),
  );
  const [measureInput, setMeasureInput] = useState("");
  const [measureRows, setMeasureRows] = useState<
    Record<string, Record<string, string>>
  >(initialIsFreeSize ? {} : (product?.sizeGuide?.rows ?? {}));

  const [priceVariantEnabled, setPriceVariantEnabled] = useState<boolean>(
    initialHasPriceVariants,
  );
  const [variantPriceMap, setVariantPriceMap] = useState<
    Record<string, { price: string; compareAt: string }>
  >(() => {
    const existing = extendedProduct?.priceVariants ?? {};
    const mapped: Record<string, { price: string; compareAt: string }> = {};
    for (const [sizeKey, entry] of Object.entries(existing)) {
      mapped[sizeKey] = {
        price: entry.price ? String(entry.price) : "",
        compareAt:
          entry.compareAt !== undefined && entry.compareAt > 0
            ? String(entry.compareAt)
            : "",
      };
    }
    return mapped;
  });

  const [active, setActive] = useState(product?.active ?? true);
  const [isNew, setIsNew] = useState(product?.isNew ?? false);
  const [isFeatured, setIsFeatured] = useState(product?.isFeatured ?? false);
  const [error, setError] = useState("");
  const subcategories = categories.filter(
    (category) => category.parentId === categoryId,
  );
  const sizeKeys = sortSizes(Object.keys(stock));

  const activeVariantSizes = isFreeSize ? [FREE_SIZE_LABEL] : sizeKeys;

  const activateFreeSizeMode = () => {
    setIsFreeSize(true);
    setConfirmFreeSizeOpen(false);
    setError("");
  };

  const handleToggleFreeSize = () => {
    if (isFreeSize) {
      setIsFreeSize(false);
      setError("");
      return;
    }
    const hasExistingSizes = Boolean(
      product &&
      !isFreeSizeOnlyStock(product.stock) &&
      Object.keys(product.stock).length > 0,
    );
    if (hasExistingSizes) {
      setConfirmFreeSizeOpen(true);
    } else {
      activateFreeSizeMode();
    }
  };

  const handleTogglePriceVariant = () => {
    setPriceVariantEnabled((prev) => {
      const next = !prev;
      if (next) {
        setVariantPriceMap((current) => {
          const updated = { ...current };
          for (const sz of activeVariantSizes) {
            if (!updated[sz]) {
              updated[sz] = {
                price: price > 0 ? String(price) : "",
                compareAt: compareAt > 0 ? String(compareAt) : "",
              };
            }
          }
          return updated;
        });
      }
      return next;
    });
    setError("");
  };

  const updateVariantPriceField = (
    sizeKey: string,
    field: "price" | "compareAt",
    value: string,
  ) => {
    setVariantPriceMap((current) => ({
      ...current,
      [sizeKey]: {
        price: field === "price" ? value : (current[sizeKey]?.price ?? ""),
        compareAt:
          field === "compareAt" ? value : (current[sizeKey]?.compareAt ?? ""),
      },
    }));
  };

  const addCustomSize = () => {
    const clean = customSize.trim();
    if (!clean) return;
    if (!(clean in stock)) {
      setStock((current) => ({ ...current, [clean]: 0 }));
      setVariantPriceMap((current) =>
        current[clean]
          ? current
          : { ...current, [clean]: { price: "", compareAt: "" } },
      );
    }
    setCustomSize("");
  };

  const removeSize = (targetSize: string) => {
    setStock((current) => {
      const next = { ...current };
      delete next[targetSize];
      return next;
    });
    setMeasureRows((current) => {
      const next = { ...current };
      delete next[targetSize];
      return next;
    });
    setVariantPriceMap((current) => {
      const next = { ...current };
      delete next[targetSize];
      return next;
    });
  };

  const addMeasurement = () => {
    const clean = measureInput.trim();
    if (!clean || measurements.includes(clean)) {
      setMeasureInput("");
      return;
    }
    setMeasurements((current) => [...current, clean]);
    setMeasureInput("");
  };

  const removeMeasurement = (targetMeasure: string) => {
    setMeasurements((current) => current.filter((m) => m !== targetMeasure));
  };

  const setMeasureCell = (size: string, measure: string, value: string) => {
    setMeasureRows((current) => ({
      ...current,
      [size]: { ...(current[size] ?? {}), [measure]: value },
    }));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim() || !categoryId || !subcategoryId) {
      setError("নাম, ক্যাটাগরি ও সাবক্যাটাগরি দিন।");
      return;
    }
    if (!subcategories.some((category) => category.id === subcategoryId)) {
      setError("নির্বাচিত ক্যাটাগরির একটি সাবক্যাটাগরি বেছে নিন।");
      return;
    }

    if (priceVariantEnabled) {
      if (activeVariantSizes.length === 0) {
        setError("ভ্যারিয়েন্ট প্রাইস যুক্ত করতে অন্তত একটি সাইজ রাখুন।");
        return;
      }

      const builtVariants: Record<string, VariantPriceEntry> = {};
      for (const sz of activeVariantSizes) {
        const rawEntry = variantPriceMap[sz];
        const parsedPrice = Number(rawEntry?.price ?? 0);
        if (!Number.isFinite(parsedPrice) || parsedPrice < 1) {
          setError(`${sz} সাইজের সঠিক বিক্রয় মূল্য দিন।`);
          return;
        }
        const parsedCompare = Number(rawEntry?.compareAt ?? 0);
        const validCompare =
          Number.isFinite(parsedCompare) && parsedCompare > parsedPrice
            ? parsedCompare
            : undefined;
        builtVariants[sz] = validCompare
          ? { price: parsedPrice, compareAt: validCompare }
          : { price: parsedPrice };
      }

      const firstVariantPrice = builtVariants[activeVariantSizes[0]].price;
      const firstVariantCompare =
        builtVariants[activeVariantSizes[0]].compareAt;

      if (isFreeSize) {
        const payload: ProductWithPriceVariants = {
          id: product?.id ?? `ms-${Date.now()}`,
          name: name.trim(),
          description: description.trim(),
          categoryId,
          subcategoryId,
          price: firstVariantPrice,
          compareAt: firstVariantCompare,
          image: image.trim(),
          stock: { [FREE_SIZE_LABEL]: Math.max(0, Number(freeSizeStock) || 0) },
          sizeGuide: undefined,
          hasPriceVariants: true,
          priceVariants: builtVariants,
          isNew,
          isFeatured,
          active,
        };
        onSave(payload);
        return;
      }

      const cleanStock: Record<string, number> = {};
      for (const size of sizeKeys) {
        cleanStock[size] = Math.max(0, Number(stock[size]) || 0);
      }
      const cleanRows: Record<string, Record<string, string>> = {};
      if (measurements.length > 0) {
        for (const s of sizeKeys) {
          cleanRows[s] = {};
          for (const m of measurements) {
            cleanRows[s][m] = (measureRows[s]?.[m] ?? "").trim();
          }
        }
      }

      const payload: ProductWithPriceVariants = {
        id: product?.id ?? `ms-${Date.now()}`,
        name: name.trim(),
        description: description.trim(),
        categoryId,
        subcategoryId,
        price: firstVariantPrice,
        compareAt: firstVariantCompare,
        image: image.trim(),
        stock: cleanStock,
        sizeGuide:
          measurements.length > 0
            ? { measurements, rows: cleanRows }
            : undefined,
        hasPriceVariants: true,
        priceVariants: builtVariants,
        isNew,
        isFeatured,
        active,
      };
      onSave(payload);
      return;
    }

    if (price < 1) {
      setError("নাম, ক্যাটাগরি, সাবক্যাটাগরি ও সঠিক মূল্য দিন।");
      return;
    }

    const commonCompareAt =
      Number(compareAt) > Number(price) ? Number(compareAt) : undefined;

    if (isFreeSize) {
      const payload: ProductWithPriceVariants = {
        id: product?.id ?? `ms-${Date.now()}`,
        name: name.trim(),
        description: description.trim(),
        categoryId,
        subcategoryId,
        price: Number(price),
        compareAt: commonCompareAt,
        image: image.trim(),
        stock: { [FREE_SIZE_LABEL]: Math.max(0, Number(freeSizeStock) || 0) },
        sizeGuide: undefined,
        hasPriceVariants: false,
        priceVariants: undefined,
        isNew,
        isFeatured,
        active,
      };
      onSave(payload);
      return;
    }

    if (sizeKeys.length === 0) {
      setError("অন্তত একটি সাইজ রাখুন অথবা Free Size চালু করুন।");
      return;
    }
    const cleanStock: Record<string, number> = {};
    for (const size of sizeKeys) {
      cleanStock[size] = Math.max(0, Number(stock[size]) || 0);
    }
    const cleanRows: Record<string, Record<string, string>> = {};
    if (measurements.length > 0) {
      for (const s of sizeKeys) {
        cleanRows[s] = {};
        for (const m of measurements) {
          cleanRows[s][m] = (measureRows[s]?.[m] ?? "").trim();
        }
      }
    }
    const payload: ProductWithPriceVariants = {
      id: product?.id ?? `ms-${Date.now()}`,
      name: name.trim(),
      description: description.trim(),
      categoryId,
      subcategoryId,
      price: Number(price),
      compareAt: commonCompareAt,
      image: image.trim(),
      stock: cleanStock,
      sizeGuide:
        measurements.length > 0 ? { measurements, rows: cleanRows } : undefined,
      hasPriceVariants: false,
      priceVariants: undefined,
      isNew,
      isFeatured,
      active,
    };
    onSave(payload);
  };

  return (
    <div className="modal-backdrop">
      <section className="admin-modal product-editor-modal">
        <div className="admin-modal-header">
          <div>
            <span className="eyebrow">CATALOG EDITOR</span>
            <h2>{product ? "পণ্য সম্পাদনা" : "নতুন পণ্য"}</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="বন্ধ">
            <X size={20} />
          </button>
        </div>
        <form className="admin-editor-form" onSubmit={submit}>
          <label>
            পণ্যের নাম
            <input
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="যেমন: Classic Oxford Shirt"
            />
          </label>
          <label>
            বিবরণ
            <textarea
              value={description}
              rows={3}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="পণ্যের সংক্ষিপ্ত বিবরণ"
            />
          </label>
          <div className="form-grid-2">
            <label>
              মূল ক্যাটাগরি
              <select
                value={categoryId}
                onChange={(event) => {
                  const next = event.target.value;
                  setCategoryId(next);
                  setSubcategoryId(
                    categories.find((category) => category.parentId === next)
                      ?.id ?? "",
                  );
                }}
              >
                <option value="">ক্যাটাগরি বেছে নিন</option>
                {roots.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              সাবক্যাটাগরি
              <select
                value={subcategoryId}
                onChange={(event) => setSubcategoryId(event.target.value)}
              >
                <option value="">সাবক্যাটাগরি বেছে নিন</option>
                {subcategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="form-grid-2">
            <label>
              বিক্রয় মূল্য (৳)
              <input
                required={!priceVariantEnabled}
                disabled={priceVariantEnabled}
                type="number"
                min="1"
                value={price}
                onChange={(event) => setPrice(Number(event.target.value))}
              />
            </label>
            <label>
              আগের মূল্য (ঐচ্ছিক)
              <input
                disabled={priceVariantEnabled}
                type="number"
                min="0"
                value={compareAt}
                onChange={(event) => setCompareAt(Number(event.target.value))}
              />
            </label>
          </div>
          <label>
            পণ্যের ছবির URL
            <input
              value={image}
              onChange={(event) => setImage(event.target.value)}
              placeholder="https://..."
            />
          </label>
          <ImageUploadControls
            imageUrl={image}
            previewAlt="পণ্যের ছবি"
            onChange={(url) => {
              track(url);
              setImage(url);
            }}
            showThumbnail
            maxSide={1600}
            onBusyChange={(delta) => setUploads((n) => n + delta)}
          />

          <div className="stock-editor">
            <div className="stock-editor-title">
              <strong>{FREE_SIZE_LABEL}</strong>
              <span>
                {isFreeSize
                  ? "চালু আছে — কোনো সাইজ ভ্যারিয়েন্ট নেই"
                  : "ডিফল্টভাবে বন্ধ"}
              </span>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
                marginTop: "6px",
              }}
            >
              <span style={{ fontSize: "13px" }}>
                এই পণ্যটি কি {FREE_SIZE_LABEL}?
              </span>
              <button
                type="button"
                className={isFreeSize ? "button-green" : "button-outline"}
                onClick={handleToggleFreeSize}
              >
                {isFreeSize
                  ? `${FREE_SIZE_LABEL} চালু`
                  : `${FREE_SIZE_LABEL} বন্ধ`}
              </button>
            </div>
            {isFreeSize && (
              <div style={{ marginTop: "10px" }}>
                <label>
                  {FREE_SIZE_LABEL} স্টক পরিমাণ
                  <input
                    type="number"
                    min="0"
                    value={freeSizeStock}
                    onChange={(event) =>
                      setFreeSizeStock(
                        Math.max(0, Number(event.target.value) || 0),
                      )
                    }
                  />
                </label>
              </div>
            )}
          </div>

          {!isFreeSize && (
            <>
              <div className="stock-editor">
                <div className="stock-editor-title">
                  <strong>সাইজ অনুযায়ী স্টক</strong>
                  <span>পরিমাণ ০ বা তার বেশি · অপ্রয়োজনীয় সাইজ বাদ দিন</span>
                </div>
                <div className="stock-editor-grid">
                  {sizeKeys.map((size) => {
                    const quantity = stock[size] ?? 0;
                    return (
                      <div key={size} style={{ position: "relative" }}>
                        <label style={{ width: "100%" }}>
                          <span
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                            }}
                          >
                            <span>{size}</span>
                            <button
                              type="button"
                              onClick={() => removeSize(size)}
                              aria-label={`${size} বাদ দিন`}
                              style={{
                                background: "none",
                                border: "none",
                                color: "#b91c1c",
                                cursor: "pointer",
                                padding: 0,
                                lineHeight: 1,
                              }}
                            >
                              <X size={14} />
                            </button>
                          </span>
                          <input
                            type="number"
                            min="0"
                            value={quantity}
                            onChange={(event) =>
                              setStock((current) => ({
                                ...current,
                                [size]: Number(event.target.value),
                              }))
                            }
                          />
                        </label>
                      </div>
                    );
                  })}
                </div>
                <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
                  <input
                    value={customSize}
                    onChange={(event) => setCustomSize(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        addCustomSize();
                      }
                    }}
                    placeholder="কাস্টম সাইজ লিখুন (যেমন: 3ML, 6ML, 10ML)"
                  />
                  <button
                    className="add-size-button"
                    type="button"
                    onClick={addCustomSize}
                  >
                    + যোগ করুন
                  </button>
                </div>
              </div>
              <div className="stock-editor">
                <div className="stock-editor-title">
                  <strong>সাইজ গাইড (ঐচ্ছিক)</strong>
                  <span>উপরের সাইজগুলোর জন্য কাস্টম মাপ যোগ করুন</span>
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                  <input
                    value={measureInput}
                    onChange={(event) => setMeasureInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        addMeasurement();
                      }
                    }}
                    placeholder="মাপের নাম লিখুন (যেমন: Chest, Shoulder, Length)"
                  />
                  <button
                    className="add-size-button"
                    type="button"
                    onClick={addMeasurement}
                  >
                    + মাপ যোগ
                  </button>
                </div>
                {measurements.length > 0 && sizeKeys.length > 0 && (
                  <div style={{ overflowX: "auto", marginTop: "10px" }}>
                    <table
                      style={{
                        width: "100%",
                        borderCollapse: "collapse",
                        fontSize: "13px",
                      }}
                    >
                      <thead>
                        <tr>
                          <th
                            style={{
                              textAlign: "left",
                              padding: "6px",
                              borderBottom: "1px solid #e5e7eb",
                            }}
                          >
                            সাইজ
                          </th>
                          {measurements.map((m) => (
                            <th
                              key={m}
                              style={{
                                textAlign: "left",
                                padding: "6px",
                                borderBottom: "1px solid #e5e7eb",
                              }}
                            >
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                }}
                              >
                                {m}
                                <button
                                  type="button"
                                  onClick={() => removeMeasurement(m)}
                                  aria-label={`${m} বাদ দিন`}
                                  style={{
                                    background: "none",
                                    border: "none",
                                    color: "#b91c1c",
                                    cursor: "pointer",
                                    padding: 0,
                                    lineHeight: 1,
                                  }}
                                >
                                  <X size={13} />
                                </button>
                              </span>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {sizeKeys.map((s) => (
                          <tr key={s}>
                            <td
                              style={{
                                padding: "6px",
                                fontWeight: 600,
                                borderBottom: "1px solid #f3f4f6",
                              }}
                            >
                              {s}
                            </td>
                            {measurements.map((m) => (
                              <td
                                key={m}
                                style={{
                                  padding: "4px 6px",
                                  borderBottom: "1px solid #f3f4f6",
                                }}
                              >
                                <input
                                  value={measureRows[s]?.[m] ?? ""}
                                  onChange={(event) =>
                                    setMeasureCell(s, m, event.target.value)
                                  }
                                  placeholder='যেমন: 38"'
                                  style={{
                                    width: "100%",
                                    minWidth: "70px",
                                    padding: "4px 6px",
                                  }}
                                />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          <div className="stock-editor">
            <div className="stock-editor-title">
              <strong>Add Price Varient (ঐচ্ছিক)</strong>
              <span>
                {priceVariantEnabled
                  ? "চালু — সাইজ অনুযায়ী আলাদা মূল্য"
                  : "বন্ধ — কমন মূল্য ব্যবহৃত হবে"}
              </span>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
                marginTop: "6px",
              }}
            >
              <span style={{ fontSize: "12px", color: "#596b5d" }}>
                প্রতিটি সাইজের জন্য আলাদা মূল্য ও আগের মূল্য সেট করুন
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={priceVariantEnabled}
                aria-label="Add Price Varient"
                onClick={handleTogglePriceVariant}
                style={{
                  position: "relative",
                  width: "44px",
                  height: "24px",
                  borderRadius: "999px",
                  border: priceVariantEnabled
                    ? "1px solid var(--green)"
                    : "1px solid #cfd6ce",
                  background: priceVariantEnabled ? "var(--green)" : "#e3e7e2",
                  cursor: "pointer",
                  padding: 0,
                  flex: "0 0 auto",
                  transition: "background .2s ease",
                }}
              >
                <span
                  style={{
                    position: "absolute",
                    top: "2px",
                    left: priceVariantEnabled ? "22px" : "2px",
                    width: "18px",
                    height: "18px",
                    borderRadius: "50%",
                    background: priceVariantEnabled ? "var(--gold)" : "#ffffff",
                    transition: "left .2s ease",
                    display: "block",
                  }}
                />
              </button>
            </div>

            {priceVariantEnabled && (
              <div
                style={{
                  marginTop: "12px",
                  display: "grid",
                  gap: "8px",
                }}
              >
                {activeVariantSizes.length === 0 ? (
                  <small style={{ fontSize: "10px", color: "#8b968c" }}>
                    কোনো সাইজ পাওয়া যায়নি। আগে সাইজ যোগ করুন।
                  </small>
                ) : (
                  activeVariantSizes.map((sz) => {
                    const entry = variantPriceMap[sz] ?? {
                      price: "",
                      compareAt: "",
                    };
                    return (
                      <div
                        key={sz}
                        style={{
                          display: "grid",
                          gridTemplateColumns: "84px 1fr 1fr",
                          gap: "8px",
                          alignItems: "center",
                          padding: "8px",
                          background: "#ffffff",
                          border: "1px solid #e7ebe5",
                        }}
                      >
                        <strong
                          style={{
                            fontSize: "10px",
                            color: "var(--green)",
                            fontFamily: "var(--sans)",
                          }}
                        >
                          {sz}
                        </strong>
                        <label style={{ margin: 0, gap: "3px" }}>
                          <span style={{ fontSize: "8px", color: "#69776c" }}>
                            মূল্য (৳)
                          </span>
                          <input
                            type="number"
                            min="1"
                            required
                            value={entry.price}
                            onChange={(event) =>
                              updateVariantPriceField(
                                sz,
                                "price",
                                event.target.value,
                              )
                            }
                            placeholder="মূল্য"
                            style={{
                              minHeight: "32px",
                              padding: "5px 8px",
                              fontSize: "10px",
                              fontFamily: "var(--sans)",
                            }}
                          />
                        </label>
                        <label style={{ margin: 0, gap: "3px" }}>
                          <span style={{ fontSize: "8px", color: "#69776c" }}>
                            আগের মূল্য (ঐচ্ছিক)
                          </span>
                          <input
                            type="number"
                            min="0"
                            value={entry.compareAt}
                            onChange={(event) =>
                              updateVariantPriceField(
                                sz,
                                "compareAt",
                                event.target.value,
                              )
                            }
                            placeholder="ঐচ্ছিক"
                            style={{
                              minHeight: "32px",
                              padding: "5px 8px",
                              fontSize: "10px",
                              fontFamily: "var(--sans)",
                            }}
                          />
                        </label>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>

          <div className="product-flags">
            <label>
              <input
                type="checkbox"
                checked={active}
                onChange={(event) => setActive(event.target.checked)}
              />{" "}
              স্টোরে দেখান
            </label>
            <label>
              <input
                type="checkbox"
                checked={isNew}
                onChange={(event) => setIsNew(event.target.checked)}
              />{" "}
              নতুন পণ্য
            </label>
            <label>
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(event) => setIsFeatured(event.target.checked)}
              />{" "}
              জনপ্রিয় পণ্য
            </label>
          </div>
          {error && <div className="form-error">{error}</div>}
          <div className="editor-actions">
            <button type="button" className="button-outline" onClick={onClose}>
              বাতিল
            </button>
            <button
              type="submit"
              className="button-green"
              disabled={uploads > 0}
            >
              <Check size={16} /> সংরক্ষণ করুন
            </button>
          </div>
        </form>

        {confirmFreeSizeOpen && (
          <div className="modal-backdrop" style={{ zIndex: 1300 }}>
            <section
              className="admin-modal category-editor-modal"
              style={{ maxWidth: "420px", width: "92%" }}
            >
              <div className="admin-modal-header">
                <div>
                  <span className="eyebrow">CONFIRMATION</span>
                  <h2>{FREE_SIZE_LABEL}</h2>
                </div>
                <button
                  className="icon-button"
                  onClick={() => setConfirmFreeSizeOpen(false)}
                  aria-label="বন্ধ"
                >
                  <X size={20} />
                </button>
              </div>
              <p style={{ margin: "12px 0 18px" }}>
                আপনি কি নিশ্চিত এটির সাইজ ভ্যারিয়েন্ট নেই? নিশ্চিত করলে পূর্বের
                সাইজ ও সাইজ গাইড মুছে যাবে এবং নতুন {FREE_SIZE_LABEL} স্টক
                সংরক্ষিত হবে।
              </p>
              <div className="editor-actions">
                <button
                  type="button"
                  className="button-outline"
                  onClick={() => setConfirmFreeSizeOpen(false)}
                >
                  না, বাতিল
                </button>
                <button
                  type="button"
                  className="button-green"
                  onClick={activateFreeSizeMode}
                >
                  <Check size={16} /> নিশ্চিত
                </button>
              </div>
            </section>
          </div>
        )}
      </section>
    </div>
  );
}

function CategoryEditor({
  category,
  categories,
  onClose,
  onSave,
}: {
  category: Category | null;
  categories: Category[];
  onClose: () => void;
  onSave: (category: Category, newSubcategoryNames: string[]) => void;
}) {
  const [name, setName] = useState(category?.name ?? "");
  const [subInput, setSubInput] = useState("");
  const [image, setImage] = useState(
    (category as CategoryWithImage | null)?.image ?? "",
  );
  const [uploads, setUploads] = useState(0);
  const { track, keep } = useUnsavedUploadCleanup();
  const [newSubcategories, setNewSubcategories] = useState<string[]>([]);
  const isEditingSubcategory = Boolean(category?.parentId);
  const existingChildren =
    category && !category.parentId
      ? categories.filter((item) => item.parentId === category.id)
      : [];

  const addSubcategoryChip = () => {
    const clean = subInput.trim();
    if (!clean) return;
    if (
      newSubcategories.includes(clean) ||
      existingChildren.some((item) => item.name === clean)
    ) {
      setSubInput("");
      return;
    }
    setNewSubcategories((current) => [...current, clean]);
    setSubInput("");
  };

  const removeNewSubcategory = (target: string) => {
    setNewSubcategories((current) => current.filter((item) => item !== target));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    const id =
      category?.id ??
      `${
        cleanName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "") || "cat"
      }-${Date.now().toString().slice(-4)}`;
    const pendingSubs = !isEditingSubcategory
      ? [...newSubcategories, ...(subInput.trim() ? [subInput.trim()] : [])]
      : [];
    if (uploads > 0) return;
    keep(image);
    onSave(
      {
        id,
        name: cleanName,
        ...(!isEditingSubcategory ? { image: image.trim() } : {}),
        ...(category?.parentId ? { parentId: category.parentId } : {}),
      } as CategoryWithImage,
      pendingSubs,
    );
  };

  return (
    <div className="modal-backdrop">
      <section className="admin-modal category-editor-modal">
        <div className="admin-modal-header">
          <div>
            <span className="eyebrow">COLLECTION STRUCTURE</span>
            <h2>
              {category
                ? isEditingSubcategory
                  ? "সাবক্যাটাগরি সম্পাদনা"
                  : "ক্যাটাগরি সম্পাদনা"
                : "ক্যাটাগরি যোগ করুন"}
            </h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="বন্ধ">
            <X size={20} />
          </button>
        </div>
        <form className="admin-editor-form" onSubmit={submit}>
          <label>
            নাম
            <input
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="যেমন: পাঞ্জাবি"
            />
          </label>
          {!isEditingSubcategory && (
            <>
              <label>
                ক্যাটাগরির আইকন / ছবির লিংক (ঐচ্ছিক)
                <input
                  value={image}
                  onChange={(event) => setImage(event.target.value)}
                  placeholder="খালি রাখলে প্রথম পণ্যের ছবি আসবে"
                />
              </label>
              <ImageUploadControls
                imageUrl={image}
                previewAlt="ক্যাটাগরির ছবি"
                onChange={(url) => {
                  track(url);
                  setImage(url);
                }}
                onBusyChange={(delta) => setUploads((n) => n + delta)}
                showThumbnail
                maxSide={1600}
              />
            </>
          )}
          {!isEditingSubcategory && (
            <div className="stock-editor">
              <div className="stock-editor-title">
                <strong>সরাসরি সাবক্যাটাগরি যুক্ত করুন</strong>
                <span>
                  {category
                    ? "বর্তমান ও নতুন সাবক্যাটাগরি"
                    : "ঐচ্ছিক — এক বা একাধিক"}
                </span>
              </div>
              {existingChildren.length > 0 && (
                <div className="stock-list">
                  {existingChildren.map((child) => (
                    <span key={child.id} className="stock-size">
                      {child.name}
                    </span>
                  ))}
                </div>
              )}
              <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
                <input
                  value={subInput}
                  onChange={(event) => setSubInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addSubcategoryChip();
                    }
                  }}
                  placeholder="সাবক্যাটাগরির নাম লিখুন..."
                />
                <button
                  type="button"
                  className="add-size-button"
                  onClick={addSubcategoryChip}
                >
                  + যোগ
                </button>
              </div>
              {newSubcategories.length > 0 && (
                <div className="stock-list" style={{ marginTop: "8px" }}>
                  {newSubcategories.map((sub) => (
                    <span key={sub} className="stock-size">
                      {sub}{" "}
                      <button
                        type="button"
                        onClick={() => removeNewSubcategory(sub)}
                        aria-label="বাদ দিন"
                        style={{ marginLeft: "4px", cursor: "pointer" }}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
          <p className="editor-help">
            {isEditingSubcategory
              ? "সাবক্যাটাগরির নাম পরিবর্তন করে সংরক্ষণ করুন।"
              : "নতুন ক্যাটাগরি যোগ করলে তা মূল ক্যাটাগরি হিসেবে যুক্ত হবে; পূর্বে তৈরি ক্যাটাগরির সম্পাদনা থেকেই সাবক্যাটাগরি যোগ বা সম্পাদনা করুন।"}
          </p>
          <div className="editor-actions">
            <button type="button" className="button-outline" onClick={onClose}>
              বাতিল
            </button>
            <button
              className="button-green"
              type="submit"
              disabled={uploads > 0}
            >
              <Check size={16} /> সংরক্ষণ করুন
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function PriceCalculatorModal({ onClose }: { onClose: () => void }) {
  const [costInput, setCostInput] = useState("");
  const [submittedCost, setSubmittedCost] = useState(0);
  const [error, setError] = useState("");

  const handleCalculate = (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    const cost = Number(costInput);
    if (!Number.isFinite(cost) || cost < 0) {
      setError("সঠিক ক্রয় মূল্য লিখুন।");
      return;
    }
    setError("");
    setSubmittedCost(cost);
  };

  const cost = submittedCost;
  const totalPurchasedUnits = 100;
  const orderUnits = 90; // ৯০% বিক্রি / অর্ডার কনফার্ম
  const deliveredUnits = 76; // সফল ডেলিভারি
  const returnUnits = 14; // রিটার্ন
  const unsoldUnits = 10; // অবিক্রিত

  const deliveryAvg = 95; // ৭০–১২০ টাকার গড় (শুধু রিটার্ন লস হিসাবের জন্য)
  const returnCourierPerUnit = deliveryAvg * 0.6; // রিটার্ন চার্জ ৬০% (৫৭ টাকা)

  const adsPerOrder = cost > 0 ? Math.max(cost * 0.2, 150) : 0; // ক্রয়মূল্যের ২০%, সর্বনিম্ন ১৫০ টাকা
  const packagingPerOrder = cost > 0 ? Math.max(cost * 0.05, 20) : 0; // ক্রয়মূল্যের ৫%, সর্বনিম্ন ২০ টাকা

  // ১০০টি পণ্যের মোট ক্রয়মূল্য + ৯০টি অর্ডারের অ্যাড ও প্যাকেজিং + শুধু ১৪টি রিটার্নের কুরিয়ার চার্জ
  const totalPurchaseCost = cost > 0 ? totalPurchasedUnits * cost : 0;
  const totalAdsCost = cost > 0 ? orderUnits * adsPerOrder : 0;
  const totalPackagingCost = cost > 0 ? orderUnits * packagingPerOrder : 0;
  const totalReturnCourierCost =
    cost > 0 ? returnUnits * returnCourierPerUnit : 0;

  const totalBatchCost =
    cost > 0
      ? totalPurchaseCost +
        totalAdsCost +
        totalPackagingCost +
        totalReturnCourierCost
      : 0;

  const breakEvenPrice =
    cost > 0 ? Math.ceil(totalBatchCost / deliveredUnits) : 0;

  // ২০% প্রফিটসহ সম্ভাব্য বিক্রয়মূল্য
  const profitMargin = 0.2;
  const suggestedPrice =
    cost > 0 ? Math.ceil(breakEvenPrice * (1 + profitMargin)) : 0;
  const profitPerDelivered = cost > 0 ? suggestedPrice - breakEvenPrice : 0;

  const breakdownRows = [
    {
      icon: CircleDollarSign,
      label: "মোট ক্রয়মূল্য (১০০টি পণ্য)",
      value: `${money(Math.round(cost))}/টি (মোট ${money(Math.round(totalPurchaseCost))})`,
    },
    {
      icon: ShoppingBag,
      label: "অর্ডার / বিক্রি হবে (৯০টি পণ্য)",
      value:
        cost > 0
          ? `${orderUnits} ইউনিট (${unsoldUnits}টি অবিক্রিত)`
          : "০ ইউনিট",
    },
    {
      icon: Truck,
      label: "সফল ডেলিভারি (৭৬টি পণ্য)",
      value: cost > 0 ? `${deliveredUnits} ইউনিট` : "০ ইউনিট",
    },
    {
      icon: RotateCcw,
      label: "রিটার্ন (১৪টি পণ্য)",
      value: cost > 0 ? `${returnUnits} ইউনিট` : "০ ইউনিট",
    },
    {
      icon: Tag,
      label: "অ্যাড খরচ (৯০টির, ২০% বা সর্বনিম্ন ১৫০৳)",
      value: `${money(Math.round(adsPerOrder))}/টি (মোট ${money(Math.round(totalAdsCost))})`,
    },
    {
      icon: Boxes,
      label: "প্যাকেজিং খরচ (৯০টির, ৫% বা সর্বনিম্ন ২০৳)",
      value: `${money(Math.round(packagingPerOrder))}/টি (মোট ${money(Math.round(totalPackagingCost))})`,
    },
    {
      icon: Activity,
      label: "রিটার্ন কুরিয়ার লস (১৪টি, ৬০% = ৫৭৳)",
      value: money(Math.round(totalReturnCourierCost)),
    },
    {
      icon: CircleDollarSign,
      label: "ব্রেক-ইভেন মূল্য (লাভ ০, ৭৬টি থেকে)",
      value: money(breakEvenPrice),
    },
    {
      icon: CircleDollarSign,
      label: "টার্গেট প্রফিট (২০%)",
      value: `${money(profitPerDelivered)}/টি`,
    },
  ];

  return (
    <div className="modal-backdrop">
      <section className="admin-modal price-calc-modal">
        <div className="admin-modal-header">
          <div>
            <span className="eyebrow">PRICE CALCULATOR</span>
            <h2>ক্রয় মূল্য থেকে সম্ভাব্য বিক্রয়মূল্য হিসাব করুন</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="বন্ধ">
            <X size={20} />
          </button>
        </div>

        <form className="price-calc-form" onSubmit={handleCalculate}>
          <div className="price-calc-input-row">
            <input
              type="number"
              min="0"
              step="any"
              value={costInput}
              onChange={(event) => {
                const nextValue = event.target.value;
                setCostInput(nextValue);
                if (nextValue.trim() === "") {
                  setSubmittedCost(0);
                  setError("");
                }
              }}
              placeholder="ক্রয় মূল্য লিখুন (টাকা)"
              aria-label="ক্রয় মূল্য"
            />
            <button
              type="submit"
              className="button-green price-calc-submit"
              aria-label="হিসাব করুন"
            >
              <Calculator size={18} />
            </button>
          </div>
          {error && <div className="form-error">{error}</div>}
        </form>

        <div className="price-calc-breakdown">
          {breakdownRows.map(({ icon: Icon, label, value }) => (
            <div className="price-calc-row" key={label}>
              <span className="price-calc-label">
                <Icon size={15} />
                {label}
              </span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>

        <div className="price-calc-result-banner">
          সম্ভাব্য বিক্রয় মূল্য{" "}
          {new Intl.NumberFormat("bn-BD").format(suggestedPrice)} টাকা
        </div>
      </section>
    </div>
  );
}
function OrderEditModal({
  order,
  products,
  onClose,
  onSave,
}: {
  order: Order;
  products: Product[];
  onClose: () => void;
  onSave: (nextOrder: Order) => Promise<void>;
}) {
  const [customer, setCustomer] = useState({ ...order.customer });
  const [lines, setLines] = useState(() => order.lines.map((l) => ({ ...l })));
  const [shipping, setShipping] = useState<number>(order.shipping ?? 0);
  const [discountType, setDiscountType] = useState<"amount" | "percent">(
    "amount",
  );
  const [discountValue, setDiscountValue] = useState<number>(
    Math.max(0, Number(order.discount ?? 0)),
  );
  const [addProductId, setAddProductId] = useState<string>(
    products[0]?.id ?? "",
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  const discountAmount =
    discountType === "percent"
      ? Math.min(
          subtotal,
          Math.round((subtotal * Math.max(0, discountValue)) / 100),
        )
      : Math.min(subtotal, Math.max(0, discountValue));
  const total = Math.max(0, subtotal - discountAmount + Math.max(0, shipping));

  const updateLineProduct = (index: number, nextProductId: string) => {
    const product = products.find((p) => p.id === nextProductId);
    if (!product) return;
    const firstSize = Object.keys(product.stock)[0] ?? "Free Size";
    setLines((prev) =>
      prev.map((item, idx) =>
        idx === index
          ? {
              ...item,
              productId: product.id,
              name: product.name,
              image: product.image,
              size: firstSize,
              unitPrice: product.price,
            }
          : item,
      ),
    );
  };

  const handleAddLine = () => {
    const product = products.find((p) => p.id === addProductId);
    if (!product) return;
    const firstSize = Object.keys(product.stock)[0] ?? "Free Size";
    setLines((prev) => [
      ...prev,
      {
        productId: product.id,
        name: product.name,
        image: product.image,
        size: firstSize,
        quantity: 1,
        unitPrice: product.price,
      },
    ]);
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!customer.name.trim() || !customer.phone.trim())
      return setError("নাম ও ফোন দিন।");
    if (!lines.length) return setError("অন্তত একটি পণ্য রাখুন।");
    setSaving(true);
    setError("");
    try {
      await onSave({
        ...order,
        customer: {
          name: customer.name.trim(),
          phone: customer.phone.trim(),
          district: customer.district.trim(),
          address: customer.address.trim(),
        },
        lines,
        subtotal,
        discount: discountAmount,
        shipping: Math.max(0, Number(shipping) || 0),
        total,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "সংরক্ষণ করা যায়নি।");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <section className="admin-modal product-editor-modal">
        <div className="admin-modal-header">
          <div>
            <span className="eyebrow">ORDER EDITOR</span>
            <h2>অর্ডার এডিট · #{order.id}</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="বন্ধ">
            <X size={20} />
          </button>
        </div>
        <form className="admin-editor-form" onSubmit={submit}>
          <div className="form-grid-2">
            <label>
              নাম
              <input
                required
                value={customer.name}
                onChange={(e) =>
                  setCustomer({ ...customer, name: e.target.value })
                }
              />
            </label>
            <label>
              ফোন
              <input
                required
                value={customer.phone}
                onChange={(e) =>
                  setCustomer({ ...customer, phone: e.target.value })
                }
              />
            </label>
          </div>
          <div className="form-grid-2">
            <label>
              জেলা
              <input
                required
                value={customer.district}
                onChange={(e) =>
                  setCustomer({ ...customer, district: e.target.value })
                }
              />
            </label>
            <label>
              ডেলিভারি চার্জ (৳)
              <input
                type="number"
                min="0"
                value={shipping}
                onChange={(e) => setShipping(Number(e.target.value) || 0)}
              />
            </label>
          </div>
          <label>
            ঠিকানা
            <input
              required
              value={customer.address}
              onChange={(e) =>
                setCustomer({ ...customer, address: e.target.value })
              }
            />
          </label>

          <div className="stock-editor">
            <div className="stock-editor-title">
              <strong>পণ্যসমূহ</strong>
              <span>পণ্য, সাইজ ও পরিমাণ</span>
            </div>
            <div style={{ display: "grid", gap: "8px", marginTop: "8px" }}>
              {lines.map((line, idx) => {
                const product = products.find((p) => p.id === line.productId);
                const sizeOptions = product
                  ? sortSizes(Object.keys(product.stock))
                  : [line.size];
                return (
                  <div
                    key={`${line.productId}-${idx}`}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1.6fr 0.9fr 0.7fr auto",
                      gap: "6px",
                      alignItems: "center",
                    }}
                  >
                    <select
                      value={line.productId}
                      onChange={(e) => updateLineProduct(idx, e.target.value)}
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={line.size}
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((it, i) =>
                            i === idx ? { ...it, size: e.target.value } : it,
                          ),
                        )
                      }
                    >
                      {sizeOptions.map((sz) => (
                        <option key={sz} value={sz}>
                          {sz}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="1"
                      value={line.quantity}
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((it, i) =>
                            i === idx
                              ? {
                                  ...it,
                                  quantity: Math.max(
                                    1,
                                    Number(e.target.value) || 1,
                                  ),
                                }
                              : it,
                          ),
                        )
                      }
                    />
                    <button
                      type="button"
                      className="delete-icon"
                      onClick={() =>
                        setLines((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="বাদ"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
            <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
              <select
                value={addProductId}
                onChange={(e) => setAddProductId(e.target.value)}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({money(p.price)})
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="add-size-button"
                onClick={handleAddLine}
              >
                + যোগ করুন
              </button>
            </div>
          </div>

          <div className="form-grid-2">
            <label>
              ডিসকাউন্ট ধরন
              <select
                value={discountType}
                onChange={(e) =>
                  setDiscountType(e.target.value as "amount" | "percent")
                }
              >
                <option value="amount">টাকা (৳)</option>
                <option value="percent">শতাংশ (%)</option>
              </select>
            </label>
            <label>
              ডিসকাউন্ট পরিমাণ
              <input
                type="number"
                min="0"
                value={discountValue}
                onChange={(e) =>
                  setDiscountValue(Math.max(0, Number(e.target.value) || 0))
                }
              />
            </label>
          </div>

          <div className="order-total-breakdown">
            <span>পণ্য {money(subtotal)}</span>
            <span>ডিসকাউন্ট -{money(discountAmount)}</span>
            <span>ডেলিভারি {money(shipping)}</span>
            <strong>মোট {money(total)}</strong>
          </div>
          {error && <div className="form-error">{error}</div>}
          <div className="editor-actions">
            <button type="button" className="button-outline" onClick={onClose}>
              বাতিল
            </button>
            <button type="submit" className="button-green" disabled={saving}>
              <Check size={16} /> {saving ? "সংরক্ষণ হচ্ছে..." : "সংরক্ষণ করুন"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
