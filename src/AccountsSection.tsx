import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { Download, Pencil, Plus, Trash2, X } from "lucide-react";
import { isSupabaseConfigured, supabase } from "./supabase";
import type { AccountEntry, AccountEntryType } from "./types";

const TABLE_NAME = "accounts_ledger";

const money = (value: number) =>
  `৳${new Intl.NumberFormat("en-BD", { maximumFractionDigits: 2 }).format(value)}`;

const todayISO = () => new Date().toISOString().slice(0, 10);

function escapeXml(raw: string | number): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function sanitizeSpreadsheetText(raw: string): string {
  const trimmed = String(raw ?? "");
  return /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
}

function downloadAccountsExcelReport(
  entries: AccountEntry[],
  totals: { income: number; expense: number; balance: number },
  fromDate: string,
  toDate: string,
  typeFilter: "all" | AccountEntryType,
) {
  const filterLabel =
    typeFilter === "all"
      ? "সকল (আয় ও ব্যয়)"
      : typeFilter === "income"
        ? "শুধু আয়"
        : "শুধু ব্যয়";

  const dateRangeLabel = `${fromDate || "শুরু"} থেকে ${toDate || "আজ"}`;

  const ledgerRowsXml = entries
    .map((item, idx) => {
      const isExpense = item.entry_type === "expense";
      const typeLabel = isExpense ? "ব্যয়" : "আয়";
      const safeCategory = sanitizeSpreadsheetText(item.category);
      const signedAmount = isExpense
        ? -Math.abs(Number(item.amount))
        : Math.abs(Number(item.amount));
      const numStyle = isExpense ? "ExpenseNum" : "IncomeNum";

      return `<Row ss:Height="22">
        <Cell ss:StyleID="Center"><Data ss:Type="Number">${idx + 1}</Data></Cell>
        <Cell ss:StyleID="Center"><Data ss:Type="String">${escapeXml(item.entry_date)}</Data></Cell>
        <Cell ss:StyleID="Center"><Data ss:Type="String">${escapeXml(typeLabel)}</Data></Cell>
        <Cell ss:StyleID="Body"><Data ss:Type="String">${escapeXml(safeCategory)}</Data></Cell>
        <Cell ss:StyleID="${numStyle}"><Data ss:Type="Number">${signedAmount}</Data></Cell>
      </Row>`;
    })
    .join("");

  const lastRow = 1 + entries.length;
  const totalRowXml =
    entries.length > 0
      ? `<Row ss:Height="24">
          <Cell ss:StyleID="TotalLabel"><Data ss:Type="String"></Data></Cell>
          <Cell ss:StyleID="TotalLabel"><Data ss:Type="String">মোট</Data></Cell>
          <Cell ss:StyleID="TotalLabel"><Data ss:Type="String"></Data></Cell>
          <Cell ss:StyleID="TotalLabel"><Data ss:Type="String"></Data></Cell>
          <Cell ss:StyleID="TotalMoney" ss:Formula="=SUM(R2C5:R${lastRow}C5)"><Data ss:Type="Number">${totals.balance}</Data></Cell>
        </Row>`
      : "";

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="Default" ss:Name="Normal">
      <Alignment ss:Vertical="Center"/>
      <Font ss:FontName="Noto Sans Bengali" ss:Size="10" ss:Color="#173429"/>
    </Style>
    <Style ss:ID="Title">
      <Font ss:FontName="Noto Sans Bengali" ss:Size="13" ss:Bold="1" ss:Color="#E8C77D"/>
      <Interior ss:Color="#0D2B20" ss:Pattern="Solid"/>
      <Alignment ss:Vertical="Center" ss:Indent="1"/>
    </Style>
    <Style ss:ID="Header">
      <Font ss:FontName="Noto Sans Bengali" ss:Size="10" ss:Bold="1" ss:Color="#F7F5ED"/>
      <Interior ss:Color="#0D2B20" ss:Pattern="Solid"/>
      <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
    </Style>
    <Style ss:ID="Label">
      <Font ss:FontName="Noto Sans Bengali" ss:Size="10" ss:Bold="1" ss:Color="#173429"/>
      <Interior ss:Color="#F2F0E7" ss:Pattern="Solid"/>
    </Style>
    <Style ss:ID="Body">
      <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E7E5DC"/></Borders>
    </Style>
    <Style ss:ID="Center">
      <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
      <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E7E5DC"/></Borders>
    </Style>
    <Style ss:ID="IncomeNum">
      <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
      <NumberFormat ss:Format="&quot;৳&quot;#,##0.##"/>
      <Font ss:FontName="Noto Sans Bengali" ss:Size="10" ss:Bold="1" ss:Color="#2D6A4F"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E7E5DC"/></Borders>
    </Style>
    <Style ss:ID="ExpenseNum">
      <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
      <NumberFormat ss:Format="&quot;৳&quot;#,##0.##"/>
      <Font ss:FontName="Noto Sans Bengali" ss:Size="10" ss:Bold="1" ss:Color="#A34D36"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E7E5DC"/></Borders>
    </Style>
    <Style ss:ID="TotalLabel">
      <Font ss:FontName="Noto Sans Bengali" ss:Size="10" ss:Bold="1" ss:Color="#0D2B20"/>
      <Interior ss:Color="#F4F0E3" ss:Pattern="Solid"/>
    </Style>
    <Style ss:ID="TotalMoney">
      <Font ss:FontName="Noto Sans Bengali" ss:Size="10" ss:Bold="1" ss:Color="#0D2B20"/>
      <Interior ss:Color="#F4F0E3" ss:Pattern="Solid"/>
      <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
      <NumberFormat ss:Format="&quot;৳&quot;#,##0.##"/>
    </Style>
  </Styles>

  <Worksheet ss:Name="Summary">
    <Table>
      <Column ss:Width="180"/>
      <Column ss:Width="180"/>
      <Row ss:Height="30">
        <Cell ss:MergeAcross="1" ss:StyleID="Title">
          <Data ss:Type="String">ACCOUNTS SUMMARY REPORT</Data>
        </Cell>
      </Row>
      <Row ss:Height="22">
        <Cell ss:StyleID="Label"><Data ss:Type="String">তারিখের পরিসর</Data></Cell>
        <Cell ss:StyleID="Body"><Data ss:Type="String">${escapeXml(dateRangeLabel)}</Data></Cell>
      </Row>
      <Row ss:Height="22">
        <Cell ss:StyleID="Label"><Data ss:Type="String">ধরণ ফিল্টার</Data></Cell>
        <Cell ss:StyleID="Body"><Data ss:Type="String">${escapeXml(filterLabel)}</Data></Cell>
      </Row>
      <Row ss:Height="22">
        <Cell ss:StyleID="Label"><Data ss:Type="String">মোট এন্ট্রি</Data></Cell>
        <Cell ss:StyleID="Body"><Data ss:Type="Number">${entries.length}</Data></Cell>
      </Row>
      <Row ss:Height="22">
        <Cell ss:StyleID="Label"><Data ss:Type="String">মোট আয়</Data></Cell>
        <Cell ss:StyleID="IncomeNum"><Data ss:Type="Number">${totals.income}</Data></Cell>
      </Row>
      <Row ss:Height="22">
        <Cell ss:StyleID="Label"><Data ss:Type="String">মোট ব্যয়</Data></Cell>
        <Cell ss:StyleID="ExpenseNum"><Data ss:Type="Number">${totals.expense}</Data></Cell>
      </Row>
      <Row ss:Height="24">
        <Cell ss:StyleID="TotalLabel"><Data ss:Type="String">নিট ব্যালেন্স</Data></Cell>
        <Cell ss:StyleID="TotalMoney"><Data ss:Type="Number">${totals.balance}</Data></Cell>
      </Row>
    </Table>
  </Worksheet>

  <Worksheet ss:Name="Ledger">
    <Table>
      <Column ss:Width="60"/>
      <Column ss:Width="115"/>
      <Column ss:Width="95"/>
      <Column ss:Width="240"/>
      <Column ss:Width="130"/>
      <Row ss:Height="26">
        <Cell ss:StyleID="Header"><Data ss:Type="String">ক্রম</Data></Cell>
        <Cell ss:StyleID="Header"><Data ss:Type="String">তারিখ</Data></Cell>
        <Cell ss:StyleID="Header"><Data ss:Type="String">ধরণ</Data></Cell>
        <Cell ss:StyleID="Header"><Data ss:Type="String">খাত</Data></Cell>
        <Cell ss:StyleID="Header"><Data ss:Type="String">পরিমাণ</Data></Cell>
      </Row>
      ${ledgerRowsXml}
      ${totalRowXml}
    </Table>
  </Worksheet>
</Workbook>`;

  const blob = new Blob(["\uFEFF", xml], {
    type: "application/vnd.ms-excel;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `accounts-report-${fromDate || "all"}-to-${toDate || "all"}.xls`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function AccountsSection() {
  const [entries, setEntries] = useState<AccountEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pageError, setPageError] = useState("");

  const [typeFilter, setTypeFilter] = useState<"all" | AccountEntryType>("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [entryType, setEntryType] = useState<AccountEntryType>("income");
  const [entryDate, setEntryDate] = useState(todayISO());
  const [category, setCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [formError, setFormError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<AccountEntry | null>(null);

  const loadEntries = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setPageError("Supabase সংযুক্ত নয়।");
      setEntries([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setPageError("");

    let query = supabase
      .from(TABLE_NAME)
      .select("id, entry_date, entry_type, category, amount, created_at")
      .order("entry_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (typeFilter !== "all") {
      query = query.eq("entry_type", typeFilter);
    }
    if (fromDate) {
      query = query.gte("entry_date", fromDate);
    }
    if (toDate) {
      query = query.lte("entry_date", toDate);
    }

    const { data, error } = await query;
    if (error) {
      setPageError(error.message || "একাউন্টস ডেটা লোড করা যায়নি।");
      setEntries([]);
    } else {
      setEntries(
        (data ?? []).map((row) => ({
          id: String(row.id),
          entry_date: String(row.entry_date),
          entry_type: row.entry_type === "expense" ? "expense" : "income",
          category: String(row.category),
          amount: Number(row.amount),
          created_at: String(row.created_at),
        })),
      );
    }
    setLoading(false);
  }, [typeFilter, fromDate, toDate]);

  useEffect(() => {
    void loadEntries();
  }, [loadEntries]);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const item of entries) {
      if (item.entry_type === "income") income += item.amount;
      else expense += item.amount;
    }
    return { income, expense, balance: income - expense };
  }, [entries]);

  const openCreateModal = () => {
    setEditingId(null);
    setEntryType("income");
    setEntryDate(todayISO());
    setCategory("");
    setAmount("");
    setFormError("");
    setIsModalOpen(true);
  };

  const openEditModal = (entry: AccountEntry) => {
    setEditingId(entry.id);
    setEntryType(entry.entry_type);
    setEntryDate(entry.entry_date);
    setCategory(entry.category);
    setAmount(String(entry.amount));
    setFormError("");
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!supabase) {
      setFormError("Supabase সংযুক্ত নয়।");
      return;
    }

    const cleanCategory = category.trim();
    const numericAmount = Number(amount);

    if (!cleanCategory) {
      setFormError("খাত লিখুন।");
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setFormError("সঠিক পরিমাণ লিখুন।");
      return;
    }
    if (!entryDate) {
      setFormError("তারিখ নির্বাচন করুন।");
      return;
    }

    setSaving(true);
    setFormError("");

    const payload = {
      entry_type: entryType,
      entry_date: entryDate,
      category: cleanCategory,
      amount: numericAmount,
    };

    const { error } = editingId
      ? await supabase.from(TABLE_NAME).update(payload).eq("id", editingId)
      : await supabase.from(TABLE_NAME).insert(payload);

    setSaving(false);
    if (error) {
      setFormError(error.message || "সেভ করা যায়নি।");
      return;
    }

    setIsModalOpen(false);
    await loadEntries();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !supabase) return;
    setDeleting(true);
    const { error } = await supabase
      .from(TABLE_NAME)
      .delete()
      .eq("id", deleteTarget.id);
    setDeleting(false);

    if (error) {
      setPageError(error.message || "ডিলেট করা যায়নি।");
      return;
    }

    setDeleteTarget(null);
    await loadEntries();
  };

  return (
    <section className="accounts-section">
      <div className="admin-page-heading">
        <div>
          <span className="eyebrow">ACCOUNTS LEDGER</span>
          <h1>
            একাউন্টস <span>{entries.length}</span>
          </h1>
          <p>প্রতিদিনের আয় ও ব্যয়ের হিসাব (আলাদা Supabase টেবিল)।</p>
        </div>
        <button
          type="button"
          className="button-green"
          onClick={openCreateModal}
        >
          <Plus size={16} /> নতুন এন্ট্রি
        </button>
      </div>

      {pageError && <div className="form-error">{pageError}</div>}

      <div className="stat-grid accounts-summary-grid">
        <div className="stat-card">
          <small>মোট আয়</small>
          <strong className="accounts-income-text">
            {money(totals.income)}
          </strong>
        </div>
        <div className="stat-card">
          <small>মোট ব্যয়</small>
          <strong className="accounts-expense-text">
            {money(totals.expense)}
          </strong>
        </div>
        <div className="stat-card stat-accent">
          <small>নিট ব্যালেন্স</small>
          <strong>{money(totals.balance)}</strong>
        </div>
      </div>

      <div className="orders-toolbar accounts-toolbar">
        <div className="orders-toolbar-controls accounts-toolbar-controls">
          <select
            className="table-status-filter"
            aria-label="আয় বা ব্যয় ফিল্টার"
            value={typeFilter}
            onChange={(e) =>
              setTypeFilter(e.target.value as "all" | AccountEntryType)
            }
          >
            <option value="all">সকল (আয় ও ব্যয়)</option>
            <option value="income">শুধু আয়</option>
            <option value="expense">শুধু ব্যয়</option>
          </select>
          <input
            type="date"
            className="table-status-filter"
            aria-label="শুরুর তারিখ"
            value={fromDate}
            max={toDate || undefined}
            onChange={(e) => setFromDate(e.target.value)}
          />
          <input
            type="date"
            className="table-status-filter"
            aria-label="শেষের তারিখ"
            value={toDate}
            min={fromDate || undefined}
            onChange={(e) => setToDate(e.target.value)}
          />
          <button
            type="button"
            className="button-outline"
            disabled={entries.length === 0}
            onClick={() =>
              downloadAccountsExcelReport(
                entries,
                totals,
                fromDate,
                toDate,
                typeFilter,
              )
            }
          >
            <span>রিপোর্ট</span>
            <Download size={16} aria-hidden="true" />
          </button>
        </div>
        <span>{entries.length}টি এন্ট্রি</span>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>তারিখ</th>
              <th>ধরণ</th>
              <th>খাত</th>
              <th>পরিমাণ</th>
              <th>অ্যাকশন</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="table-empty">
                  লোড হচ্ছে...
                </td>
              </tr>
            ) : entries.length === 0 ? (
              <tr>
                <td colSpan={5} className="table-empty">
                  কোনো এন্ট্রি পাওয়া যায়নি।
                </td>
              </tr>
            ) : (
              entries.map((item) => (
                <tr key={item.id}>
                  <td data-label="তারিখ">{item.entry_date}</td>
                  <td data-label="ধরণ">
                    <span
                      className={`order-status ${
                        item.entry_type === "income"
                          ? "status-delivered"
                          : "status-cancelled"
                      }`}
                    >
                      {item.entry_type === "income" ? "আয়" : "ব্যয়"}
                    </span>
                  </td>
                  <td data-label="খাত">{item.category}</td>
                  <td data-label="পরিমাণ">
                    <strong>{money(item.amount)}</strong>
                  </td>
                  <td data-label="অ্যাকশন">
                    <div className="table-actions">
                      <button type="button" onClick={() => openEditModal(item)}>
                        <Pencil size={12} /> এডিট
                      </button>
                      <button
                        type="button"
                        className="delete-icon"
                        onClick={() => setDeleteTarget(item)}
                        aria-label="ডিলেট করুন"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => !saving && setIsModalOpen(false)}
        >
          <div
            className="admin-modal accounts-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-modal-header">
              <div>
                <span className="eyebrow">ACCOUNTS ENTRY</span>
                <h2>{editingId ? "এন্ট্রি এডিট করুন" : "নতুন আয় / ব্যয়"}</h2>
              </div>
              <button
                type="button"
                className="icon-button"
                disabled={saving}
                onClick={() => setIsModalOpen(false)}
                aria-label="বন্ধ করুন"
              >
                <X size={20} />
              </button>
            </div>
            <form className="admin-editor-form" onSubmit={handleSubmit}>
              <div className="form-grid-2">
                <label>
                  ধরণ
                  <select
                    value={entryType}
                    onChange={(e) =>
                      setEntryType(e.target.value as AccountEntryType)
                    }
                  >
                    <option value="income">আয়</option>
                    <option value="expense">ব্যয়</option>
                  </select>
                </label>
                <label>
                  তারিখ
                  <input
                    type="date"
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    required
                  />
                </label>
              </div>
              <label>
                খাত
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="যেমন: প্যাকিং বক্স, ফেসবুক অ্যাড, সেল"
                  required
                />
              </label>
              <label>
                পরিমাণ (৳)
                <input
                  type="number"
                  min="0.01"
                  step="any"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </label>
              {formError && <div className="form-error">{formError}</div>}
              <div className="editor-actions">
                <button
                  type="button"
                  className="button-outline"
                  disabled={saving}
                  onClick={() => setIsModalOpen(false)}
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="button-green"
                  disabled={saving}
                >
                  {saving
                    ? "সেভ হচ্ছে..."
                    : editingId
                      ? "আপডেট করুন"
                      : "সেভ করুন"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div
          className="modal-backdrop"
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div
            className="admin-modal accounts-confirm-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-modal-header">
              <div>
                <span className="eyebrow">CONFIRM DELETE</span>
                <h2>ডিলেট নিশ্চিত করুন</h2>
              </div>
              <button
                type="button"
                className="icon-button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                aria-label="বন্ধ করুন"
              >
                <X size={20} />
              </button>
            </div>
            <div className="admin-editor-form">
              <p className="editor-help">
                আপনি কি নিশ্চিতভাবে <strong>{deleteTarget.category}</strong> (
                {money(deleteTarget.amount)}) এন্ট্রিটি মুছে ফেলতে চান?
              </p>
              <div className="editor-actions">
                <button
                  type="button"
                  className="button-outline"
                  disabled={deleting}
                  onClick={() => setDeleteTarget(null)}
                >
                  না, রাখুন
                </button>
                <button
                  type="button"
                  className="button-green accounts-delete-confirm"
                  disabled={deleting}
                  onClick={() => void handleConfirmDelete()}
                >
                  {deleting ? "ডিলেট হচ্ছে..." : "হ্যাঁ, ডিলেট করুন"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
