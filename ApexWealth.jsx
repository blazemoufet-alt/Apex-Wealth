import React, { useState, useEffect, useMemo, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  ResponsiveContainer, ComposedChart, Bar, Area, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell,
} from "recharts";
import {
  LayoutDashboard, Wallet, ArrowLeftRight, CalendarClock, Target, Plus, Eye, EyeOff, ChevronLeft, ChevronRight,
  Home, ShoppingCart, Utensils, Car, Film, ShoppingBag, HeartPulse, Repeat, Zap, Briefcase, Laptop, CircleDollarSign,
  Plane, PiggyBank, Gift, PawPrint, GraduationCap, Baby, Shield, Wrench, Coffee, Dumbbell, Calculator, X, Search,
  Download, Pencil, Trash2, Check, RotateCcw, Sparkles, AlertTriangle, TrendingUp, TrendingDown, Minus,
} from "lucide-react";

/* ---------- constants ---------- */
const TODAY = "2026-12-26"; // the sample data is anchored to this date
const STORE = "apex-wealth-v1";
const ICONS = {
  home: Home, cart: ShoppingCart, food: Utensils, car: Car, film: Film, bag: ShoppingBag, health: HeartPulse,
  repeat: Repeat, zap: Zap, work: Briefcase, laptop: Laptop, money: CircleDollarSign, plane: Plane, piggy: PiggyBank,
  gift: Gift, pet: PawPrint, school: GraduationCap, baby: Baby, shield: Shield, wrench: Wrench, coffee: Coffee, gym: Dumbbell,
};
const INCOME_CATS = [
  { id: "salary", name: "Salary", icon: "work" },
  { id: "freelance", name: "Freelance", icon: "laptop" },
  { id: "otherinc", name: "Other income", icon: "money" },
];
const DONUT = ["#10B981", "#34D399", "#00E58F", "#6EE7B7", "#059669", "#A7F3D0", "#047857", "#5EEAD4", "#14B8A6", "#94A39D"];
const TABS = [
  { id: "overview", label: "Overview", short: "Overview", Icon: LayoutDashboard },
  { id: "budgets", label: "Budgets", short: "Budgets", Icon: Wallet },
  { id: "transactions", label: "Transactions", short: "Ledger", Icon: ArrowLeftRight },
  { id: "bills", label: "Bills & Subs", short: "Bills", Icon: CalendarClock },
  { id: "goals", label: "Goals", short: "Goals", Icon: Target },
];

/* ---------- helpers ---------- */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const cents = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const sum = (arr, f) => cents(arr.reduce((a, x) => a + f(x), 0));
const pad = (n) => String(n).padStart(2, "0");
const monthOf = (d) => d.slice(0, 7);
const shiftMonth = (m, by) => { const [y, mo] = m.split("-").map(Number); const d = new Date(y, mo - 1 + by, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const daysIn = (m) => { const [y, mo] = m.split("-").map(Number); return new Date(y, mo, 0).getDate(); };
const toDate = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const dayDiff = (a, b) => Math.round((toDate(b) - toDate(a)) / 86400000);
const monthLabel = (m, style = "long") => toDate(m + "-01").toLocaleDateString("en-US", { month: style, year: style === "long" ? "numeric" : undefined });
const dateLabel = (s, year) => toDate(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: year ? "numeric" : undefined });
const fmt = (n) => (n < 0 ? "-" : "") + "$" + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(cents(n)) ? 0 : 2, maximumFractionDigits: 2 });
const parseAmt = (v) => { const s = String(v).trim(); if (!/^\d+(\.\d{0,2})?$|^\.\d{1,2}$/.test(s)) return NaN; return Number(s); };
const amountError = (v, { zero = false } = {}) => {
  if (String(v).trim() === "") return "Enter an amount.";
  const n = parseAmt(v);
  if (Number.isNaN(n)) return "Use a positive number with up to 2 decimals.";
  if (!zero && n <= 0) return "Amount must be more than 0.";
  if (n > 100000000) return "That amount is too large.";
  return "";
};
const barColor = (pct) => (pct > 100 ? "#F43F5E" : pct >= 80 ? "#F59E0B" : "#10B981");
const pctOf = (a, b) => (b > 0 ? (a / b) * 100 : a > 0 ? 999 : 0);

/* ---------- sample data ---------- */
function seed() {
  const categories = [
    { id: "housing", name: "Housing / Rent", icon: "home", limit: 1850, group: "needs", fixed: true },
    { id: "utilities", name: "Utilities", icon: "zap", limit: 220, group: "needs", fixed: true },
    { id: "groceries", name: "Groceries", icon: "cart", limit: 520, group: "needs" },
    { id: "dining", name: "Dining Out", icon: "food", limit: 260, group: "wants" },
    { id: "transport", name: "Transport", icon: "car", limit: 280, group: "needs" },
    { id: "entertainment", name: "Entertainment", icon: "film", limit: 150, group: "wants" },
    { id: "shopping", name: "Shopping", icon: "bag", limit: 350, group: "wants" },
    { id: "health", name: "Health", icon: "health", limit: 180, group: "needs" },
    { id: "subscriptions", name: "Subscriptions", icon: "repeat", limit: 60, group: "wants", fixed: true },
  ];
  const b = (id, name, amount, freq, dueDay, category, dueMonth = 1) => ({ id, name, amount, freq, dueDay, dueMonth, category });
  const bills = [
    b("rent", "Rent", 1850, "monthly", 1, "housing"),
    b("gym", "Gym membership", 45, "monthly", 2, "health"),
    b("hydro", "Hydro", 82, "monthly", 8, "utilities"),
    b("phone", "Phone plan", 55, "monthly", 12, "utilities"),
    b("internet", "Home internet", 70, "monthly", 18, "utilities"),
    b("music", "Music streaming", 11.99, "monthly", 28, "subscriptions"),
    b("cloud", "Cloud storage", 3.99, "monthly", 29, "subscriptions"),
    b("video", "Video streaming", 18.99, "monthly", 30, "subscriptions"),
    b("shopmember", "Shopping membership", 99, "yearly", 1, "subscriptions", 1),
    b("domain", "Domain renewal", 24, "yearly", 14, "subscriptions", 3),
  ];
  const tx = [];
  let n = 0;
  const add = (date, type, amount, title, category, note = "", extra = {}) => tx.push({ id: "s" + ++n, date, type, amount: cents(amount), title, category, note, ...extra });
  const months = ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11"];
  const freelance = [310, 0, 450, 220, 280];
  const scale = [1.04, 1.1, 0.93, 0.98, 1.06];
  const spread = [
    ["groceries", [["Loblaws", 6, 138], ["Farm Boy", 14, 96], ["Costco", 23, 184]]],
    ["dining", [["Pai Northern Thai", 7, 72], ["Balzac's Coffee", 16, 24], ["Pizzeria Libretto", 24, 88]]],
    ["transport", [["PRESTO reload", 3, 100], ["Petro-Canada", 19, 84]]],
    ["entertainment", [["Cineplex", 11, 46], ["Concert tickets", 21, 78]]],
    ["shopping", [["Uniqlo", 9, 112], ["Indigo", 20, 64], ["Canadian Tire", 26, 95]]],
    ["health", [["Shoppers Drug Mart", 15, 38]]],
  ];
  months.forEach((m, i) => {
    add(`${m}-01`, "income", 2600, "Payroll deposit", "salary");
    add(`${m}-15`, "income", 2600, "Payroll deposit", "salary");
    if (freelance[i]) add(`${m}-20`, "income", freelance[i], "Design invoice", "freelance");
    bills.filter((x) => x.freq === "monthly").forEach((x) =>
      add(`${m}-${pad(x.dueDay)}`, "expense", x.amount, x.name, x.category, "Recurring bill", { billId: x.id, billMonth: m }));
    spread.forEach(([cat, list], c) => list.forEach(([title, day, amt], j) =>
      add(`${m}-${pad(day)}`, "expense", amt * scale[(i + c + j) % 5], title, cat)));
  });
  add("2026-07-28", "expense", 640, "Cottage weekend", "entertainment", "Summer trip");
  add("2026-08-27", "expense", 1180, "Flights to Halifax", "transport", "Family visit");
  add("2026-09-04", "expense", 265, "Course materials", "shopping");
  add("2026-10-17", "expense", 420, "Dental cleaning and filling", "health");
  add("2026-11-27", "expense", 735, "Black Friday monitor", "shopping");
  const d = "2026-12";
  add(`${d}-01`, "income", 2600, "Payroll deposit", "salary");
  add(`${d}-15`, "income", 2600, "Payroll deposit", "salary");
  add(`${d}-19`, "income", 420, "Design invoice", "freelance", "Holiday poster project");
  bills.filter((x) => x.freq === "monthly" && x.dueDay <= 18).forEach((x) =>
    add(`${d}-${pad(x.dueDay)}`, "expense", x.amount, x.name, x.category, "Recurring bill", { billId: x.id, billMonth: d }));
  [
    [3, 100, "PRESTO reload", "transport"], [4, 126.4, "Loblaws", "groceries"], [5, 64.5, "Pai Northern Thai", "dining"],
    [6, 129, "Uniqlo", "shopping", "Winter layers"], [9, 46, "Cineplex", "entertainment"], [10, 88.2, "Farm Boy", "groceries"],
    [11, 21.75, "Balzac's Coffee", "dining"], [13, 164.99, "Best Buy", "shopping", "Gift for Mom"], [14, 68, "Petro-Canada", "transport"],
    [16, 112.6, "Costco", "groceries"], [17, 38.4, "Shoppers Drug Mart", "health"], [19, 92.75, "Pizzeria Libretto", "dining", "Team dinner"],
    [20, 50, "Holiday market", "entertainment"], [22, 84.8, "Loblaws", "groceries", "Holiday dinner"], [23, 94.01, "Indigo", "shopping", "Books and wrapping"],
    [24, 49.8, "LCBO and bakery", "dining"],
  ].forEach(([day, amt, title, cat, note]) => add(`${d}-${pad(day)}`, "expense", amt, title, cat, note || ""));

  const goal = (id, name, icon, saved, target, date) => ({ id, name, icon, saved, target, date, log: [{ id: id + "0", date: "2026-12-01", amount: saved, note: "Starting balance" }] });
  return {
    income: 5600, savingsPlan: 1500, categories, bills, transactions: tx,
    goals: [
      goal("emergency", "Emergency Fund", "shield", 8400, 15000, "2027-12-31"),
      goal("vacation", "Japan Vacation", "plane", 2150, 4500, "2027-09-15"),
      goal("laptop", "New Laptop", "laptop", 1300, 2200, "2027-04-30"),
      goal("car", "Car Maintenance", "wrench", 420, 900, "2027-06-30"),
    ],
  };
}

function load() {
  try {
    const d = JSON.parse(window.localStorage.getItem(STORE));
    if (d && Array.isArray(d.transactions) && Array.isArray(d.categories) && Array.isArray(d.bills) && Array.isArray(d.goals)) return d;
  } catch (e) { /* storage unavailable or corrupt: start from sample data */ }
  return seed();
}

/* ---------- calculations ---------- */
function stats(data, month) {
  const list = data.transactions.filter((t) => monthOf(t.date) === month);
  const income = sum(list.filter((t) => t.type === "income"), (t) => t.amount);
  const expenses = list.filter((t) => t.type === "expense");
  const spent = sum(expenses, (t) => t.amount);
  const byCat = {};
  expenses.forEach((t) => { byCat[t.category] = cents((byCat[t.category] || 0) + t.amount); });
  const fixedIds = new Set(data.categories.filter((c) => c.fixed).map((c) => c.id));
  const fixed = sum(expenses.filter((t) => t.billId || fixedIds.has(t.category)), (t) => t.amount);
  const limits = sum(data.categories, (c) => c.limit);
  return {
    list, income, spent, byCat, fixed, variable: cents(spent - fixed), limits,
    remaining: cents(limits - spent), savings: cents(income - spent),
    rate: income > 0 ? ((income - spent) / income) * 100 : null, count: list.length,
  };
}
const billDue = (bill, month) => {
  if (bill.freq === "yearly" && Number(month.slice(5)) !== bill.dueMonth) return null;
  return `${month}-${pad(Math.min(bill.dueDay, daysIn(month)))}`;
};
const paidTx = (data, billId, month) => data.transactions.find((t) => t.billId === billId && t.billMonth === month);
function dueSoon(data) {
  const out = [];
  [monthOf(TODAY), shiftMonth(monthOf(TODAY), 1)].forEach((m) => data.bills.forEach((b) => {
    const due = billDue(b, m);
    if (!due || paidTx(data, b.id, m)) return;
    const days = dayDiff(TODAY, due);
    if (days <= 7) out.push({ bill: b, month: m, due, days });
  }));
  return out.sort((a, b) => a.due.localeCompare(b.due));
}
const monthsLeft = (date) => {
  const a = toDate(TODAY), b = toDate(date);
  return Math.max(1, (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth());
};

/* ---------- small components ---------- */
const PrivacyCtx = React.createContext(false);
function $({ v, sign }) {
  const hidden = React.useContext(PrivacyCtx);
  const text = (sign && v > 0 ? "+" : "") + fmt(v);
  return hidden ? <span className="money hidden-money" aria-label="hidden amount">$•••••</span> : <span className="money">{text}</span>;
}
const Logo = ({ size = 30 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <path d="M2 27 L13 7 L18.5 17 L22 11.5 L30 27" fill="none" stroke="#00E58F" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" />
    <path d="M9.5 13.5 L13 7 L16.4 13.2" fill="none" stroke="#34D399" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M18 5 H24 V11" fill="none" stroke="#00E58F" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Card = ({ children, className = "" }) => <section className={"card " + className}>{children}</section>;
const Title = ({ children, right }) => (
  <div className="flex items-center justify-between gap-3 mb-4 flex-wrap"><h2 className="text-[15px] font-bold text-ink">{children}</h2>{right}</div>
);
const CatIcon = ({ icon, tone = "#34D399", size = 18 }) => {
  const I = ICONS[icon] || CircleDollarSign;
  return <span className="grid place-items-center w-10 h-10 rounded-xl bg-nest shrink-0" style={{ color: tone }}><I size={size} /></span>;
};
const Progress = ({ pct, color }) => (
  <div className="h-2 rounded-full bg-nest overflow-hidden" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin="0" aria-valuemax="100">
    <div className="h-full rounded-full transition-all duration-700" style={{ width: Math.min(100, pct) + "%", background: color, boxShadow: `0 0 12px ${color}88` }} />
  </div>
);
const Empty = ({ title, children, action }) => (
  <div className="text-center py-10 px-4">
    <div className="mx-auto mb-3 w-12 h-12 grid place-items-center rounded-2xl bg-nest text-sage"><Search size={20} /></div>
    <p className="font-semibold text-ink">{title}</p>
    <p className="text-sage text-sm mt-1">{children}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);
const Field = ({ label, error, children }) => (
  <label className="block">
    <span className="block text-xs font-semibold text-sage mb-1.5">{label}</span>
    {children}
    {error && <span className="block text-xs text-coral mt-1" role="alert">{error}</span>}
  </label>
);

function Modal({ title, onClose, children, side }) {
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className={"fixed inset-0 z-50 flex bg-black/70 backdrop-blur-sm " + (side ? "justify-end" : "items-end sm:items-center justify-center sm:p-4")}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title}
        className={"bg-panel border border-line overflow-y-auto sheet " + (side ? "w-full max-w-md h-full slide-in" : "w-full sm:max-w-md max-h-[92%] rounded-t-3xl sm:rounded-3xl rise")}>
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
          <h2 className="font-bold text-lg text-ink">{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="px-5 pb-6">{children}</div>
      </div>
    </div>
  );
}
const IconPicker = ({ value, onChange }) => (
  <div>
    <span className="block text-xs font-semibold text-sage mb-1.5">Icon</span>
    <div className="flex flex-wrap gap-1.5">
      {Object.entries(ICONS).map(([k, I]) => (
        <button type="button" key={k} onClick={() => onChange(k)} aria-label={k + " icon"} aria-pressed={value === k}
          className={"w-9 h-9 grid place-items-center rounded-lg border " + (value === k ? "border-emerald bg-emerald/15 text-mint" : "border-line bg-nest text-sage")}><I size={16} /></button>
      ))}
    </div>
  </div>
);
const Segmented = ({ value, onChange, options, label }) => (
  <div className="inline-flex bg-nest rounded-xl p-1 gap-1" role="group" aria-label={label}>
    {options.map(([v, l]) => (
      <button type="button" key={v} onClick={() => onChange(v)} aria-pressed={value === v}
        className={"px-3 py-1.5 rounded-lg text-sm font-semibold transition " + (value === v ? "bg-emerald text-onaccent" : "text-sage hover:text-ink")}>{l}</button>
    ))}
  </div>
);
/* two-tap delete so nothing needs a browser dialog */
function ConfirmDelete({ onConfirm, label }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(false), 3500); return () => clearTimeout(t); }, [armed]);
  return armed
    ? <button type="button" className="px-2 h-9 rounded-lg bg-coral/15 text-coral text-xs font-bold" onClick={onConfirm}>Delete?</button>
    : <button type="button" className="icon-btn hover:!text-coral" onClick={() => setArmed(true)} aria-label={"Delete " + label}><Trash2 size={15} /></button>;
}

/* ---------- forms ---------- */
function TxForm({ initial, categories, defaultDate, onSave, onClose }) {
  const [f, setF] = useState(() => initial ? { ...initial, amount: String(initial.amount) } :
    { type: "expense", amount: "", title: "", category: "", date: defaultDate, note: "" });
  const [tried, setTried] = useState(false);
  const cats = f.type === "income" ? INCOME_CATS : categories;
  const errors = {
    amount: amountError(f.amount), title: f.title.trim() ? "" : "Enter a merchant or title.",
    category: cats.some((c) => c.id === f.category) ? "" : "Choose a category.", date: f.date ? "" : "Pick a date.",
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = (e) => {
    e.preventDefault(); setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    const out = { ...f, id: f.id || uid(), amount: parseAmt(f.amount), title: f.title.trim(), note: (f.note || "").trim() };
    if (out.type === "income") { delete out.billId; delete out.billMonth; }
    onSave(out);
  };
  return (
    <Modal title={initial ? "Edit transaction" : "Add transaction"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Segmented label="Type" value={f.type} onChange={(type) => setF({ ...f, type, category: "" })} options={[["expense", "Expense"], ["income", "Income"]]} />
        <Field label="Amount ($)" error={tried && errors.amount}><input autoFocus className="input money-input text-2xl font-bold" inputMode="decimal" placeholder="0.00" value={f.amount} onChange={set("amount")} /></Field>
        <Field label="Merchant / title" error={tried && errors.title}><input className="input" value={f.title} onChange={set("title")} maxLength={60} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Category" error={tried && errors.category}>
            <select className="input" value={f.category} onChange={set("category")}>
              <option value="">Choose…</option>
              {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Date" error={tried && errors.date}><input type="date" className="input" value={f.date} onChange={set("date")} /></Field>
        </div>
        <Field label="Note (optional)"><input className="input" value={f.note || ""} onChange={set("note")} maxLength={120} /></Field>
        <button className="btn-primary w-full">{initial ? "Save changes" : "Add transaction"}</button>
      </form>
    </Modal>
  );
}

function CategoryForm({ categories, onSave, onClose }) {
  const [f, setF] = useState({ name: "", limit: "", icon: "gift", group: "wants" });
  const [tried, setTried] = useState(false);
  const dup = categories.some((c) => c.name.toLowerCase() === f.name.trim().toLowerCase());
  const errors = { name: !f.name.trim() ? "Enter a name." : dup ? "A category with this name already exists." : "", limit: amountError(f.limit, { zero: true }) };
  return (
    <Modal title="Add category" onClose={onClose}>
      <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); setTried(true); if (errors.name || errors.limit) return; onSave({ id: uid(), name: f.name.trim(), limit: parseAmt(f.limit), icon: f.icon, group: f.group, custom: true }); }}>
        <Field label="Name" error={tried && errors.name}><input autoFocus className="input" value={f.name} maxLength={28} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Monthly limit ($)" error={tried && errors.limit}><input className="input money-input" inputMode="decimal" value={f.limit} onChange={(e) => setF({ ...f, limit: e.target.value })} /></Field>
        <div><span className="block text-xs font-semibold text-sage mb-1.5">50/30/20 group</span>
          <Segmented label="Group" value={f.group} onChange={(group) => setF({ ...f, group })} options={[["needs", "Need"], ["wants", "Want"]]} /></div>
        <IconPicker value={f.icon} onChange={(icon) => setF({ ...f, icon })} />
        <button className="btn-primary w-full">Add category</button>
      </form>
    </Modal>
  );
}

function BillForm({ initial, categories, onSave, onClose }) {
  const [f, setF] = useState(() => initial ? { ...initial, amount: String(initial.amount), dueDay: String(initial.dueDay) } :
    { name: "", amount: "", freq: "monthly", dueDay: "", dueMonth: 1, category: "subscriptions" });
  const [tried, setTried] = useState(false);
  const day = Number(f.dueDay);
  const errors = {
    name: f.name.trim() ? "" : "Enter a name.", amount: amountError(f.amount),
    dueDay: Number.isInteger(day) && day >= 1 && day <= 31 ? "" : "Enter a day from 1 to 31.",
    category: categories.some((c) => c.id === f.category) ? "" : "Choose a category.",
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <Modal title={initial ? "Edit recurring bill" : "Add recurring bill"} onClose={onClose}>
      <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); setTried(true); if (Object.values(errors).some(Boolean)) return; onSave({ ...f, id: f.id || uid(), name: f.name.trim(), amount: parseAmt(f.amount), dueDay: day, dueMonth: Number(f.dueMonth) }); }}>
        <Field label="Name" error={tried && errors.name}><input autoFocus className="input" value={f.name} maxLength={40} onChange={set("name")} /></Field>
        <Field label="Amount ($)" error={tried && errors.amount}><input className="input money-input" inputMode="decimal" value={f.amount} onChange={set("amount")} /></Field>
        <div><span className="block text-xs font-semibold text-sage mb-1.5">Billing frequency</span>
          <Segmented label="Frequency" value={f.freq} onChange={(freq) => setF({ ...f, freq })} options={[["monthly", "Monthly"], ["yearly", "Yearly"]]} /></div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Due day of month" error={tried && errors.dueDay}><input className="input" inputMode="numeric" value={f.dueDay} onChange={set("dueDay")} /></Field>
          {f.freq === "yearly" && <Field label="Due month"><select className="input" value={f.dueMonth} onChange={set("dueMonth")}>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{monthLabel(`2027-${pad(i + 1)}`, "long").split(" ")[0]}</option>)}</select></Field>}
        </div>
        <Field label="Category" error={tried && errors.category}><select className="input" value={f.category} onChange={set("category")}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <button className="btn-primary w-full">{initial ? "Save changes" : "Add bill"}</button>
      </form>
    </Modal>
  );
}

function GoalForm({ onSave, onClose }) {
  const [f, setF] = useState({ name: "", target: "", saved: "0", date: "2027-12-31", icon: "piggy" });
  const [tried, setTried] = useState(false);
  const errors = {
    name: f.name.trim() ? "" : "Enter a name.", target: amountError(f.target), saved: amountError(f.saved, { zero: true }),
    date: f.date && f.date > TODAY ? "" : "Pick a date after " + dateLabel(TODAY, true) + ".",
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <Modal title="New goal" onClose={onClose}>
      <form noValidate className="space-y-4" onSubmit={(e) => {
        e.preventDefault(); setTried(true); if (Object.values(errors).some(Boolean)) return;
        const saved = parseAmt(f.saved);
        onSave({ id: uid(), name: f.name.trim(), icon: f.icon, target: parseAmt(f.target), saved, date: f.date, log: saved ? [{ id: uid(), date: TODAY, amount: saved, note: "Starting balance" }] : [] });
      }}>
        <Field label="Goal name" error={tried && errors.name}><input autoFocus className="input" value={f.name} maxLength={30} onChange={set("name")} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Target ($)" error={tried && errors.target}><input className="input money-input" inputMode="decimal" value={f.target} onChange={set("target")} /></Field>
          <Field label="Already saved ($)" error={tried && errors.saved}><input className="input money-input" inputMode="decimal" value={f.saved} onChange={set("saved")} /></Field>
        </div>
        <Field label="Target date" error={tried && errors.date}><input type="date" className="input" value={f.date} onChange={set("date")} /></Field>
        <IconPicker value={f.icon} onChange={(icon) => setF({ ...f, icon })} />
        <button className="btn-primary w-full">Create goal</button>
      </form>
    </Modal>
  );
}

function MoveForm({ goal, mode, onSave, onClose }) {
  const [amount, setAmount] = useState("");
  const [tried, setTried] = useState(false);
  const out = mode === "withdraw";
  const error = amountError(amount) || (out && parseAmt(amount) > goal.saved ? `You can withdraw up to ${fmt(goal.saved)}.` : "");
  return (
    <Modal title={(out ? "Withdraw from " : "Contribute to ") + goal.name} onClose={onClose}>
      <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); setTried(true); if (!error) onSave(out ? -parseAmt(amount) : parseAmt(amount)); }}>
        <p className="text-sm text-sage">Saved now: <b className="text-ink"><$ v={goal.saved} /></b> of <$ v={goal.target} /></p>
        <Field label="Amount ($)" error={tried && error}><input autoFocus className="input money-input text-2xl font-bold" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        <div className="flex gap-2">{[50, 100, 250, 500].map((q) => <button type="button" key={q} className="btn-ghost flex-1 !px-2" onClick={() => setAmount(String(q))}>${q}</button>)}</div>
        <button className="btn-primary w-full">{out ? "Withdraw" : "Contribute"}</button>
      </form>
    </Modal>
  );
}

/* ---------- calculator slide-over ---------- */
function plan5030(income, categories) {
  const out = {};
  [["needs", 0.5], ["wants", 0.3]].forEach(([group, share]) => {
    const cats = categories.filter((c) => c.group === group);
    const pool = Math.round(income * share);
    const current = sum(cats, (c) => c.limit);
    let used = 0;
    cats.forEach((c, i) => {
      const v = i === cats.length - 1 ? cents(pool - used) : Math.floor(pool * (current > 0 ? c.limit / current : 1 / cats.length));
      used += v; out[c.id] = Math.max(0, v);
    });
  });
  return out;
}
function CalcPanel({ data, onApply, onClose }) {
  const [tool, setTool] = useState("rule");
  const [income, setIncome] = useState(String(data.income));
  const [bill, setBill] = useState(""); const [tip, setTip] = useState("18"); const [people, setPeople] = useState("2");
  const err = amountError(income);
  const value = err ? 0 : parseAmt(income);
  const preview = plan5030(value, data.categories);
  const billErr = bill ? amountError(bill) : "";
  const tipErr = amountError(tip, { zero: true });
  const n = Number(people);
  const peopleErr = Number.isInteger(n) && n >= 1 && n <= 100 ? "" : "Enter 1 to 100 people.";
  const total = bill && !billErr && !tipErr ? parseAmt(bill) * (1 + parseAmt(tip) / 100) : 0;
  return (
    <Modal title="Quick calculator" onClose={onClose} side>
      <Segmented label="Tool" value={tool} onChange={setTool} options={[["rule", "50/30/20 rule"], ["split", "Split a bill"]]} />
      {tool === "rule" ? (
        <div className="mt-4 space-y-4">
          <Field label="Monthly take-home income ($)" error={err}><input className="input money-input text-xl font-bold" inputMode="decimal" value={income} onChange={(e) => setIncome(e.target.value)} /></Field>
          <div className="grid grid-cols-3 gap-2">
            {[["Needs", 50], ["Wants", 30], ["Savings", 20]].map(([l, p]) => (
              <div key={l} className="bg-nest rounded-xl p-3"><div className="text-xs text-sage">{l} {p}%</div><div className="font-bold text-ink mt-1 break-all"><$ v={Math.round(value * p / 100)} /></div></div>
            ))}
          </div>
          <div>
            <p className="text-xs font-semibold text-sage mb-2">New limits, split in proportion to your current ones</p>
            <ul className="divide-y divide-line">
              {data.categories.map((c) => (
                <li key={c.id} className="flex justify-between gap-2 py-1.5 text-sm"><span className="text-ink">{c.name}</span><span className="text-sage"><$ v={c.limit} /> → <b className="text-mint"><$ v={preview[c.id] ?? c.limit} /></b></span></li>
              ))}
            </ul>
          </div>
          <button type="button" className="btn-primary w-full" disabled={!!err} onClick={() => onApply(value, preview)}>Apply to my budgets</button>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <Field label="Bill total ($)" error={billErr}><input className="input money-input text-xl font-bold" inputMode="decimal" value={bill} onChange={(e) => setBill(e.target.value)} placeholder="0.00" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tip (%)" error={tipErr}><input className="input" inputMode="decimal" value={tip} onChange={(e) => setTip(e.target.value)} /></Field>
            <Field label="People" error={peopleErr}><input className="input" inputMode="numeric" value={people} onChange={(e) => setPeople(e.target.value)} /></Field>
          </div>
          <div className="bg-nest rounded-2xl p-5 text-center">
            <div className="text-xs text-sage">Each person pays</div>
            <div className="text-4xl font-extrabold text-neon my-1"><$ v={peopleErr ? 0 : Math.ceil((total / n) * 100 - 1e-6) / 100} /></div>
            <div className="text-xs text-sage">Total with tip <$ v={cents(total)} /> (shares round up to the cent)</div>
          </div>
        </div>
      )}
    </Modal>
  );
}

/* ---------- tabs ---------- */
function TxRow({ t, cats, actions }) {
  const c = cats[t.category] || { name: "Uncategorized", icon: "money" };
  const inc = t.type === "income";
  return (
    <li className="flex items-center gap-3 py-3">
      <CatIcon icon={c.icon} tone={inc ? "#00E58F" : "#94A39D"} />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-ink truncate">{t.title}</p>
        <p className="text-xs text-sage truncate">{c.name} · {dateLabel(t.date)}{t.note ? " · " + t.note : ""}</p>
      </div>
      <span className={"font-bold whitespace-nowrap " + (inc ? "text-neon" : "text-ink")}>{inc ? "+" : "-"}<$ v={t.amount} /></span>
      {actions && <div className="flex shrink-0">{actions}</div>}
    </li>
  );
}

function Tag({ diff, goodWhenUp = true, unit = "money", none }) {
  if (none) return <span className="text-xs text-sage">No data for last month</span>;
  const flat = Math.abs(diff) < 0.05;
  const good = flat || (diff > 0) === goodWhenUp;
  const I = flat ? Minus : diff > 0 ? TrendingUp : TrendingDown;
  return (
    <span className={"inline-flex items-center gap-1 text-xs font-semibold " + (flat ? "text-sage" : good ? "text-mint" : "text-coral")}>
      <I size={13} />{unit === "pts" ? `${diff > 0 ? "+" : ""}${diff.toFixed(1)} pts` : <$ v={cents(diff)} sign />} vs last month
    </span>
  );
}

function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-nest border border-line rounded-xl px-3 py-2 text-xs shadow-xl">
      {label && <p className="font-bold text-ink mb-1">{label}</p>}
      {payload.map((p) => <p key={p.name} className="text-sage flex gap-3 justify-between"><span>{p.name}</span><b className="text-ink"><$ v={p.value} /></b></p>)}
    </div>
  );
}

function Overview({ data, month, cats, go }) {
  const hidden = React.useContext(PrivacyCtx);
  const s = stats(data, month);
  const p = stats(data, shiftMonth(month, -1));
  const [slice, setSlice] = useState(null);
  const flow = Array.from({ length: 6 }, (_, i) => { const m = shiftMonth(month, i - 5); const x = stats(data, m); return { name: monthLabel(m, "short"), Income: x.income, Expenses: x.spent }; });
  const pie = Object.entries(s.byCat).map(([id, value]) => ({ id, name: cats[id]?.name || "Uncategorized", value })).sort((a, b) => b.value - a.value);
  const active = pie.find((x) => x.id === slice);
  const base = Math.max(s.income, s.spent, 1);
  const leftover = Math.max(0, s.savings);
  const current = month === monthOf(TODAY);
  const daysRemaining = current ? daysIn(month) - Number(TODAY.slice(8)) + 1 : 0;
  const unpaid = data.bills.filter((b) => { const d = billDue(b, month); return d && !paidTx(data, b.id, month); });
  const unpaidTotal = sum(unpaid, (b) => b.amount);

  const insights = [];
  if (s.income > 0) {
    const projected = cents(s.savings - (month >= monthOf(TODAY) ? unpaidTotal : 0));
    insights.push(projected >= 0
      ? { good: true, body: <>{month < monthOf(TODAY) ? "You saved " : "You're on track to save "}<b><$ v={projected} /></b>{month >= monthOf(TODAY) && unpaidTotal > 0 ? " after the bills still unpaid." : " this month."}</> }
      : { bad: true, body: <>Spending is set to exceed income by <b><$ v={-projected} /></b>.</> });
  }
  const ratios = data.categories.map((c) => ({ c, spent: s.byCat[c.id] || 0, pct: pctOf(s.byCat[c.id] || 0, c.limit) }));
  ratios.filter((r) => r.pct > 100).sort((a, b) => b.pct - a.pct).slice(0, 2).forEach((r) => insights.push({ bad: true, body: <>{r.c.name} is over budget by <b><$ v={cents(r.spent - r.c.limit)} /></b>.</> }));
  ratios.filter((r) => !r.c.fixed && r.pct >= 80 && r.pct <= 100).sort((a, b) => b.pct - a.pct).slice(0, 2).forEach((r) => insights.push({ warn: true, body: <>{r.c.name} is at <b>{Math.round(r.pct)}%</b> of its budget.</> }));
  if (unpaid.length && current) insights.push({ warn: true, body: <>{unpaid.length} bill{unpaid.length > 1 ? "s" : ""} still unpaid this month, totalling <b><$ v={unpaidTotal} /></b>.</> });
  if (s.spent > 0 && p.spent > 0) insights.push({ good: s.spent <= p.spent, body: <>Spending is <b><$ v={Math.abs(cents(s.spent - p.spent))} /></b> {s.spent <= p.spent ? "lower" : "higher"} than {monthLabel(shiftMonth(month, -1))}.</> });

  const recent = [...s.list].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  const noPrev = p.count === 0;
  const statCards = [
    ["Monthly income", <$ v={s.income} />, <Tag diff={s.income - p.income} none={noPrev} />, <>Planned <$ v={data.income} /></>],
    ["Total spent", <$ v={s.spent} />, <Tag diff={s.spent - p.spent} goodWhenUp={false} none={noPrev} />, <>Limits total <$ v={s.limits} /></>],
    ["Remaining budget", <span className={s.remaining < 0 ? "text-coral" : "text-neon"}><$ v={s.remaining} /></span>, <Tag diff={s.remaining - p.remaining} none={noPrev} />, <>{s.limits ? Math.round(pctOf(s.spent, s.limits)) : 0}% of budget used</>],
    ["Savings rate", <span className={s.rate < 0 ? "text-coral" : ""}>{s.rate === null ? "—" : s.rate.toFixed(1) + "%"}</span>, <Tag diff={(s.rate ?? 0) - (p.rate ?? 0)} unit="pts" none={p.rate === null || s.rate === null} />, <>Saved <$ v={s.savings} /></>],
  ];

  return (
    <div className="space-y-4">
      <section className="hero">
        <div className="flex flex-wrap justify-between gap-4 items-end">
          <div className="min-w-0">
            <p className="text-sage text-sm font-semibold">Safe to spend in {monthLabel(month)}</p>
            <p className={"text-5xl sm:text-6xl font-extrabold tracking-tight mt-1 " + (s.remaining < 0 ? "text-coral" : "text-neon")}><$ v={s.remaining} /></p>
            <p className="text-sage text-sm mt-2">{s.remaining < 0 ? "You're over your total budget." : current ? <>About <b className="text-ink"><$ v={Math.floor(s.remaining / daysRemaining)} /></b> a day for the last {daysRemaining} days</> : <>Left from <$ v={s.limits} /> in budget limits</>}</p>
          </div>
          <div className="bg-nest/80 rounded-2xl px-4 py-3">
            <p className="text-xs text-sage">Income saved</p>
            <p className="text-2xl font-extrabold text-mint">{s.rate === null ? "—" : Math.round(s.rate) + "%"}</p>
          </div>
        </div>
        <div className="mt-6">
          <p className="text-xs font-semibold text-sage mb-2">Monthly budget health</p>
          {s.count === 0 ? <p className="text-sm text-sage">No transactions in this month yet.</p> : (
            <>
              <div className="flex h-4 rounded-full overflow-hidden bg-nest gap-0.5">
                <div title="Fixed bills" style={{ width: (s.fixed / base) * 100 + "%", background: "#047857" }} className="transition-all duration-700" />
                <div title="Variable spending" style={{ width: (s.variable / base) * 100 + "%", background: s.savings < 0 ? "#F43F5E" : "#10B981" }} className="transition-all duration-700" />
                <div title="Leftover" style={{ width: (leftover / base) * 100 + "%", background: "#00E58F", boxShadow: "0 0 14px #00E58F" }} className="transition-all duration-700" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
                {[["Total income", s.income, "#F3F7F5"], ["Fixed bills", s.fixed, "#047857"], ["Variable spending", s.variable, s.savings < 0 ? "#F43F5E" : "#10B981"], [s.savings < 0 ? "Shortfall" : "Leftover", s.savings, s.savings < 0 ? "#F43F5E" : "#00E58F"]].map(([l, v, c]) => (
                  <div key={l}><p className="text-xs text-sage flex items-center gap-1.5"><i className="w-2 h-2 rounded-full" style={{ background: c }} />{l}</p><p className="font-bold text-ink mt-0.5"><$ v={v} /></p></div>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {statCards.map(([l, v, tag, sub]) => (
          <Card key={l} className="!p-4 min-w-0"><p className="text-xs text-sage font-semibold">{l}</p><p className="text-xl sm:text-2xl font-extrabold text-ink my-1 break-words">{v}</p><div>{tag}</div><p className="text-xs text-sage mt-1">{sub}</p></Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-5 gap-4">
        <Card className="lg:col-span-3 min-w-0">
          <Title right={<span className="flex gap-3 text-xs text-sage"><span><i className="dot bg-emerald" />Income</span><span><i className="dot bg-coral" />Expenses</span></span>}>Cash flow, last 6 months</Title>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={flow} margin={{ top: 5, right: 5, left: -8, bottom: 0 }}>
                <defs><linearGradient id="exp" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#F43F5E" stopOpacity=".35" /><stop offset="100%" stopColor="#F43F5E" stopOpacity="0" /></linearGradient></defs>
                <CartesianGrid stroke="#10B98118" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: "#94A39D", fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#94A39D", fontSize: 11 }} axisLine={false} tickLine={false} width={52} tickFormatter={(v) => (hidden ? "•••" : v >= 1000 ? "$" + v / 1000 + "k" : "$" + v)} />
                <Tooltip content={<ChartTip />} cursor={{ fill: "#10B98112" }} />
                <Bar dataKey="Income" fill="#10B981" radius={[6, 6, 0, 0]} maxBarSize={30} />
                <Area dataKey="Expenses" type="monotone" stroke="#F43F5E" strokeWidth={2.5} fill="url(#exp)" dot={{ r: 3, fill: "#F43F5E" }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="lg:col-span-2 min-w-0">
          <Title>Top spending categories</Title>
          {pie.length === 0 ? <Empty title="No spending yet">Expenses for this month will show here.</Empty> : (
            <>
              <div className="h-44 relative">
                <div className="absolute inset-0 grid place-content-center text-center pointer-events-none">
                  <p className="text-[11px] text-sage max-w-[90px] leading-tight">{active ? active.name : "Total spent"}</p>
                  <p className="font-extrabold text-ink"><$ v={active ? active.value : s.spent} /></p>
                  {active && <p className="text-[11px] text-mint">{Math.round((active.value / s.spent) * 100)}%</p>}
                </div>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pie} dataKey="value" nameKey="name" innerRadius="68%" outerRadius="98%" paddingAngle={2} stroke="none" onMouseEnter={(d) => setSlice(d.id)} onClick={(d) => setSlice(d.id)} onMouseLeave={() => setSlice(null)}>
                      {pie.map((x, i) => <Cell key={x.id} fill={DONUT[i % DONUT.length]} opacity={slice && slice !== x.id ? 0.35 : 1} style={{ cursor: "pointer" }} />)}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-3 space-y-0.5">
                {pie.slice(0, 5).map((x, i) => (
                  <li key={x.id}><button className={"w-full flex justify-between gap-2 text-sm px-2 py-1 rounded-lg " + (slice === x.id ? "bg-nest" : "")} onClick={() => setSlice(slice === x.id ? null : x.id)} aria-pressed={slice === x.id}>
                    <span className="text-ink truncate"><i className="dot" style={{ background: DONUT[i] }} />{x.name}</span><span className="text-sage"><$ v={x.value} /></span></button></li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </div>

      <div className="grid lg:grid-cols-5 gap-4">
        <Card className="lg:col-span-2">
          <Title right={<Sparkles size={16} className="text-mint" />}>Quick insights</Title>
          {insights.length === 0 ? <p className="text-sm text-sage">Add transactions to see insights for this month.</p> : (
            <ul className="space-y-2">
              {insights.map((x, i) => {
                const I = x.bad || x.warn ? AlertTriangle : x.good ? Check : TrendingUp;
                return <li key={i} className="flex gap-2.5 bg-nest rounded-xl p-3 text-sm text-ink"><I size={16} className={"shrink-0 mt-0.5 " + (x.bad ? "text-coral" : x.warn ? "text-amber" : "text-mint")} /><span>{x.body}</span></li>;
              })}
            </ul>
          )}
        </Card>
        <Card className="lg:col-span-3 min-w-0">
          <Title right={<button className="link" onClick={() => go("transactions")}>View all</button>}>Recent activity</Title>
          {recent.length === 0 ? <Empty title="Nothing here yet">Use Add Transaction to record one.</Empty> : <ul className="divide-y divide-line">{recent.map((t) => <TxRow key={t.id} t={t} cats={cats} />)}</ul>}
        </Card>
      </div>
    </div>
  );
}

function MoneyEdit({ value, onSave, label }) {
  const [draft, setDraft] = useState(null);
  const hidden = React.useContext(PrivacyCtx);
  const error = draft === null ? "" : amountError(draft, { zero: true });
  if (draft === null) return (
    <button type="button" className="link inline-flex items-center gap-1" onClick={() => setDraft(hidden ? "" : String(value))}><Pencil size={12} />{label}</button>
  );
  return (
    <form noValidate className="w-full mt-2" onSubmit={(e) => { e.preventDefault(); if (!error) { onSave(parseAmt(draft)); setDraft(null); } }}>
      <div className="flex gap-2">
        <input autoFocus aria-label={label} className="input money-input !py-1.5 min-w-0" inputMode="decimal" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setDraft(null)} />
        <button className="btn-primary !px-3 !py-1.5" aria-label="Save"><Check size={16} /></button>
        <button type="button" className="icon-btn" onClick={() => setDraft(null)} aria-label="Cancel"><X size={16} /></button>
      </div>
      {error && <p className="text-xs text-coral mt-1">{error}</p>}
    </form>
  );
}

function Budgets({ data, month, patch, openCat }) {
  const s = stats(data, month);
  const [draft, setDraft] = useState(String(data.income));
  useEffect(() => setDraft(String(data.income)), [data.income]);
  const error = amountError(draft, { zero: true });
  const assigned = cents(s.limits + data.savingsPlan);
  const free = cents(data.income - assigned);
  const commit = () => { if (!error) patch({ income: parseAmt(draft) }); };
  return (
    <div className="space-y-4">
      <Card>
        <div className="grid md:grid-cols-2 gap-5">
          <Field label="Monthly income ($)" error={error}>
            <input className="input money-input text-3xl font-extrabold" inputMode="decimal" value={draft}
              onChange={(e) => { setDraft(e.target.value); if (!amountError(e.target.value, { zero: true })) patch({ income: parseAmt(e.target.value) }); }} onBlur={commit} />
            <span className="block text-xs text-sage mt-1.5">Your planned income. Logged this month: <$ v={s.income} /></span>
          </Field>
          <div>
            <p className="text-xs font-semibold text-sage">Zero-based budget</p>
            <div className="flex justify-between gap-3 mt-2 flex-wrap">
              <div><p className="text-xs text-sage">Assigned</p><p className="text-2xl font-extrabold text-ink"><$ v={assigned} /></p></div>
              <div className="text-right"><p className="text-xs text-sage">{free < 0 ? "Over-assigned" : "Unassigned"}</p><p className={"text-2xl font-extrabold " + (free < 0 ? "text-coral" : "text-neon")}><$ v={Math.abs(free)} /></p></div>
            </div>
            <div className="mt-2"><Progress pct={pctOf(assigned, data.income)} color={free < 0 ? "#F43F5E" : "#10B981"} /></div>
            <p className="text-xs text-sage mt-2">{free === 0 ? "Every dollar has a job." : free > 0 ? "Give each remaining dollar a job." : "Lower some limits or raise income."}</p>
            <div className="flex flex-wrap items-center justify-between gap-2 mt-3 bg-nest rounded-xl px-3 py-2 text-sm">
              <span className="text-ink flex items-center gap-2"><PiggyBank size={15} className="text-mint" />Set aside for savings <b><$ v={data.savingsPlan} /></b></span>
              <MoneyEdit value={data.savingsPlan} label="Edit savings" onSave={(savingsPlan) => patch({ savingsPlan })} />
            </div>
          </div>
        </div>
      </Card>
      <div className="flex justify-between items-center gap-3 flex-wrap">
        <div><h2 className="font-bold text-ink">Category envelopes</h2><p className="text-xs text-sage">Spending for {monthLabel(month)}. Limits apply to every month.</p></div>
        <button className="btn-primary" onClick={openCat}><Plus size={16} />Add Category</button>
      </div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {data.categories.map((c) => {
          const spent = s.byCat[c.id] || 0, pct = pctOf(spent, c.limit), color = barColor(pct), left = cents(c.limit - spent);
          const unused = c.custom && !data.transactions.some((t) => t.category === c.id) && !data.bills.some((b) => b.category === c.id);
          return (
            <Card key={c.id} className="!p-4">
              <div className="flex items-center gap-3">
                <CatIcon icon={c.icon} tone={color} />
                <div className="min-w-0 flex-1"><p className="font-bold text-ink truncate">{c.name}</p><p className="text-xs text-sage"><$ v={spent} /> of <$ v={c.limit} /></p></div>
                <span className="text-sm font-bold" style={{ color }}>{pct >= 999 ? "Over" : Math.round(pct) + "%"}</span>
                {unused && <ConfirmDelete label={c.name} onConfirm={() => patch({ categories: data.categories.filter((x) => x.id !== c.id) })} />}
              </div>
              <div className="my-3"><Progress pct={pct} color={color} /></div>
              <div className="flex flex-wrap justify-between items-center gap-2">
                <span className={"text-sm font-semibold " + (left < 0 ? "text-coral" : "text-mint")}><$ v={Math.abs(left)} /> {left < 0 ? "over" : "left"}</span>
                <MoneyEdit value={c.limit} label="Edit Limit" onSave={(limit) => patch({ categories: data.categories.map((x) => (x.id === c.id ? { ...x, limit } : x)) })} />
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function csvCell(v) {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // keep spreadsheet apps from running it as a formula
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function Transactions({ data, month, cats, onEdit, onDelete, onAdd, notify }) {
  const [q, setQ] = useState(""); const [type, setType] = useState("all"); const [cat, setCat] = useState("all");
  const [sort, setSort] = useState("date-desc"); const [scope, setScope] = useState("month");
  const rows = data.transactions
    .filter((t) => scope === "all" || monthOf(t.date) === month)
    .filter((t) => type === "all" || t.type === type)
    .filter((t) => cat === "all" || t.category === cat)
    .filter((t) => (t.title + " " + (t.note || "")).toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => {
      const [k, d] = sort.split("-"); const r = k === "date" ? a.date.localeCompare(b.date) : a.amount - b.amount;
      return d === "asc" ? r : -r;
    });
  const inc = sum(rows.filter((t) => t.type === "income"), (t) => t.amount);
  const exp = sum(rows.filter((t) => t.type === "expense"), (t) => t.amount);

  const exportCsv = async () => {
    const csv = [["Date", "Type", "Merchant", "Category", "Amount", "Note"], ...rows.map((t) => [t.date, t.type, t.title, cats[t.category]?.name || "Uncategorized", (t.type === "expense" ? -t.amount : t.amount).toFixed(2), t.note])]
      .map((r, i) => r.map((v, j) => (i > 0 && j === 4 ? v : csvCell(v))).join(",")).join("\r\n");
    const filename = `apex-wealth-transactions-${scope === "all" ? "all" : month}.csv`;
    try {
      const downloads = window.claude?.use ? await window.claude.use("downloads") : null;
      if (downloads) { await downloads.save({ filename, data: csv }); notify("CSV saved."); return; }
      if (window.claude?.use) { notify("Downloads aren't available in this view."); return; }
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const a = document.createElement("a"); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000); notify("CSV downloaded.");
    } catch (e) { notify("The CSV wasn't saved. Try Export again."); }
  };
  const reset = () => { setQ(""); setType("all"); setCat("all"); };

  return (
    <Card>
      <Title right={<div className="flex gap-2"><button className="btn-ghost" onClick={exportCsv} disabled={!rows.length}><Download size={15} />Export CSV</button><button className="btn-primary" onClick={onAdd}><Plus size={15} />Add</button></div>}>Ledger</Title>
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-2 mb-3">
        <label className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-sage" /><input aria-label="Search merchant or note" className="input !pl-9" placeholder="Search merchant or note" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <select aria-label="Category filter" className="input" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="all">All categories</option>
          {[...data.categories, ...INCOME_CATS].map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select aria-label="Sort" className="input" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="date-desc">Date: newest first</option><option value="date-asc">Date: oldest first</option>
          <option value="amount-desc">Amount: high to low</option><option value="amount-asc">Amount: low to high</option>
        </select>
        <select aria-label="Period" className="input" value={scope} onChange={(e) => setScope(e.target.value)}>
          <option value="month">{monthLabel(month)} only</option><option value="all">All months</option>
        </select>
      </div>
      <div className="flex flex-wrap justify-between items-center gap-2 mb-1">
        <Segmented label="Type filter" value={type} onChange={setType} options={[["all", "All"], ["income", "Income"], ["expense", "Expense"]]} />
        <p className="text-xs text-sage">{rows.length} shown · In <b className="text-neon"><$ v={inc} /></b> · Out <b className="text-ink"><$ v={exp} /></b></p>
      </div>
      {rows.length === 0 ? (
        <Empty title="No matching transactions" action={<button className="btn-ghost" onClick={reset}>Clear filters</button>}>Try another search, filter or period.</Empty>
      ) : (
        <ul className="divide-y divide-line">
          {rows.map((t) => <TxRow key={t.id} t={t} cats={cats} actions={<>
            <button className="icon-btn" onClick={() => onEdit(t)} aria-label={"Edit " + t.title}><Pencil size={15} /></button>
            <ConfirmDelete label={t.title} onConfirm={() => onDelete(t.id)} />
          </>} />)}
        </ul>
      )}
    </Card>
  );
}

function Bills({ data, month, cats, patch, toggle, onAdd, onEdit }) {
  const monthlyCost = sum(data.bills, (b) => (b.freq === "monthly" ? b.amount : b.amount / 12));
  const annualSubs = sum(data.bills.filter((b) => b.category === "subscriptions"), (b) => (b.freq === "monthly" ? b.amount * 12 : b.amount));
  const soon = dueSoon(data);
  const [day, setDay] = useState(null);
  useEffect(() => setDay(null), [month]);
  const offset = toDate(month + "-01").getDay();
  const dueOn = {};
  data.bills.forEach((b) => { const d = billDue(b, month); if (d) (dueOn[Number(d.slice(8))] ||= []).push(b); });
  const list = data.bills.map((b) => ({ b, due: billDue(b, month) })).filter((x) => day === null || (x.due && Number(x.due.slice(8)) === day))
    .sort((a, b) => (a.due || "z").localeCompare(b.due || "z"));
  const paidCount = data.bills.filter((b) => billDue(b, month) && paidTx(data, b.id, month)).length;
  const dueCount = data.bills.filter((b) => billDue(b, month)).length;
  return (
    <div className="space-y-4">
      <div className="grid md:grid-cols-3 gap-3">
        <Card><p className="text-xs text-sage font-semibold">Monthly fixed cost</p><p className="text-3xl font-extrabold text-ink mt-1"><$ v={monthlyCost} /></p><p className="text-xs text-sage mt-1">Yearly bills spread over 12 months</p></Card>
        <Card><p className="text-xs text-sage font-semibold">Subscriptions per year</p><p className="text-3xl font-extrabold text-mint mt-1"><$ v={annualSubs} /></p><p className="text-xs text-sage mt-1">{data.bills.filter((b) => b.category === "subscriptions").length} subscriptions</p></Card>
        <Card><p className="text-xs text-sage font-semibold">Upcoming due soon (next 7 days)</p>
          {soon.length === 0 ? <p className="text-sm text-mint mt-2 flex gap-1.5 items-center"><Check size={15} />Nothing due this week.</p> : (
            <ul className="mt-2 space-y-1.5">{soon.map((x) => (
              <li key={x.bill.id + x.month} className="flex justify-between gap-2 text-sm"><span className="text-ink truncate">{x.bill.name}</span><span className="whitespace-nowrap text-sage"><span className={x.days < 0 ? "text-coral" : "text-amber"}>{x.days < 0 ? "Overdue" : x.days === 0 ? "Today" : dateLabel(x.due)}</span> · <b className="text-ink"><$ v={x.bill.amount} /></b></span></li>
            ))}</ul>
          )}
        </Card>
      </div>
      <div className="grid lg:grid-cols-5 gap-4 items-start">
        <Card className="lg:col-span-3 min-w-0">
          <Title right={<button className="btn-primary" onClick={onAdd}><Plus size={15} />Add Recurring Bill</button>}>
            {day === null ? "Recurring bills" : `Due ${monthLabel(month, "short")} ${day}`} <span className="text-sage font-medium text-xs">{paidCount}/{dueCount} paid</span>
          </Title>
          {day !== null && <button className="link mb-2" onClick={() => setDay(null)}>Show all bills</button>}
          {list.length === 0 ? <Empty title="No bills">Add a recurring bill to track it here.</Empty> : (
            <ul className="divide-y divide-line">{list.map(({ b, due }) => {
              const paid = due && !!paidTx(data, b.id, month);
              return (
                <li key={b.id} className="py-3 flex items-center gap-3">
                  <CatIcon icon={cats[b.category]?.icon} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink truncate">{b.name}</p>
                    <p className="text-xs text-sage">{b.freq === "monthly" ? "Monthly" : "Yearly"} · {due ? "Due " + dateLabel(due) : "Due " + monthLabel(`2027-${pad(b.dueMonth)}`, "short") + " " + b.dueDay}</p>
                    <p className="font-bold text-ink text-sm mt-0.5"><$ v={b.amount} /></p>
                  </div>
                  {due ? (
                    <div className="flex flex-col items-center gap-1">
                      <button role="switch" aria-checked={paid} aria-label={b.name + " paid"} onClick={() => toggle(b, month)} className={"w-11 h-6 rounded-full p-0.5 transition " + (paid ? "bg-emerald" : "bg-nest border border-line")}>
                        <span className={"block w-5 h-5 rounded-full bg-ink transition-transform " + (paid ? "translate-x-5" : "")} />
                      </button>
                      <span className={"text-[11px] font-semibold " + (paid ? "text-mint" : "text-sage")}>{paid ? "Paid" : "Unpaid"}</span>
                    </div>
                  ) : <span className="text-[11px] text-sage w-11 text-center">Not due</span>}
                  <div className="flex flex-col sm:flex-row">
                    <button className="icon-btn" onClick={() => onEdit(b)} aria-label={"Edit " + b.name}><Pencil size={15} /></button>
                    <ConfirmDelete label={b.name} onConfirm={() => patch({ bills: data.bills.filter((x) => x.id !== b.id) })} />
                  </div>
                </li>
              );
            })}</ul>
          )}
          <p className="text-xs text-sage mt-3">Marking a bill paid adds it to Transactions. Marking it unpaid removes that entry.</p>
        </Card>
        <Card className="lg:col-span-2">
          <Title>{monthLabel(month)} calendar</Title>
          <div className="grid grid-cols-7 gap-1 text-center">
            {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <span key={i} className="text-[11px] text-sage font-bold">{d}</span>)}
            {Array.from({ length: offset }, (_, i) => <span key={"b" + i} />)}
            {Array.from({ length: daysIn(month) }, (_, i) => {
              const d = i + 1, due = dueOn[d], isToday = `${month}-${pad(d)}` === TODAY;
              const allPaid = due && due.every((b) => paidTx(data, b.id, month));
              return (
                <button key={d} disabled={!due} onClick={() => setDay(day === d ? null : d)} aria-label={`Day ${d}${due ? ", " + due.length + " due" : ""}`}
                  className={"aspect-square rounded-lg text-xs flex flex-col items-center justify-center gap-0.5 " + (day === d ? "bg-emerald text-onaccent font-bold" : due ? "bg-nest text-ink font-bold hover:ring-1 ring-emerald" : "text-sage") + (isToday ? " ring-1 !ring-neon" : "")}>
                  {d}{due && <i className={"w-1.5 h-1.5 rounded-full " + (allPaid ? "bg-mint" : "bg-amber")} />}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-sage mt-3"><i className="dot bg-mint" />Paid <i className="dot bg-amber ml-3" />Unpaid. Tap a marked day to filter.</p>
        </Card>
      </div>
    </div>
  );
}

function Goals({ data, patch, onNew, onMove }) {
  const [open, setOpen] = useState(null);
  const saved = sum(data.goals, (g) => g.saved), target = sum(data.goals, (g) => g.target);
  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap justify-between items-center gap-4">
        <div><p className="text-xs text-sage font-semibold">Saved across all goals</p><p className="text-3xl font-extrabold text-neon mt-1"><$ v={saved} /></p><p className="text-xs text-sage">of <$ v={target} /> target</p></div>
        <button className="btn-primary" onClick={onNew}><Plus size={16} />New Goal</button>
      </Card>
      {data.goals.length === 0 && <Card><Empty title="No goals yet">Create your first savings target.</Empty></Card>}
      <div className="grid md:grid-cols-2 gap-3">
        {data.goals.map((g) => {
          const pct = pctOf(g.saved, g.target), left = Math.max(0, cents(g.target - g.saved)), m = monthsLeft(g.date);
          return (
            <Card key={g.id}>
              <div className="flex items-center gap-3">
                <CatIcon icon={g.icon} />
                <div className="min-w-0 flex-1"><p className="font-bold text-ink truncate">{g.name}</p><p className="text-xs text-sage">Target date {dateLabel(g.date, true)}</p></div>
                <span className="font-extrabold text-mint">{Math.floor(pct)}%</span>
                <ConfirmDelete label={g.name} onConfirm={() => patch({ goals: data.goals.filter((x) => x.id !== g.id) })} />
              </div>
              <p className="mt-4 mb-2"><b className="text-2xl text-ink"><$ v={g.saved} /></b> <span className="text-sage text-sm">of <$ v={g.target} /></span></p>
              <Progress pct={pct} color="#10B981" />
              <p className="text-sm mt-3 text-ink bg-nest rounded-xl px-3 py-2">
                {left === 0 ? <span className="text-neon font-semibold">Goal reached.</span>
                  : g.date < TODAY ? <span className="text-amber">Target date has passed. <$ v={left} /> still to save.</span>
                    : <>Save <b className="text-mint"><$ v={Math.ceil(left / m)} />/month</b> to hit goal on time.</>}
              </p>
              <div className="flex gap-2 mt-3">
                <button className="btn-primary flex-1" onClick={() => onMove(g, "contribute")}><Plus size={15} />Contribute</button>
                <button className="btn-ghost flex-1" disabled={g.saved <= 0} onClick={() => onMove(g, "withdraw")}><Minus size={15} />Withdraw</button>
              </div>
              <button className="link mt-3" aria-expanded={open === g.id} onClick={() => setOpen(open === g.id ? null : g.id)}>{open === g.id ? "Hide history" : `History (${g.log.length})`}</button>
              {open === g.id && (
                <ul className="mt-2 divide-y divide-line text-sm">
                  {g.log.length === 0 && <li className="py-2 text-sage">No activity yet.</li>}
                  {[...g.log].reverse().map((l) => <li key={l.id} className="py-1.5 flex justify-between gap-2"><span className="text-sage">{dateLabel(l.date)} · {l.note}</span><b className={l.amount < 0 ? "text-coral" : "text-mint"}><$ v={l.amount} sign /></b></li>)}
                </ul>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- app ---------- */
function App() {
  const [data, setData] = useState(load);
  const [tab, setTab] = useState("overview");
  const [month, setMonth] = useState(monthOf(TODAY));
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem(STORE + "-private") === "1"; } catch (e) { return false; } });
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState("");
  const [armReset, setArmReset] = useState(false);
  const top = useRef(null);

  useEffect(() => { try { localStorage.setItem(STORE, JSON.stringify(data)); } catch (e) { /* private window: keep in memory */ } }, [data]);
  useEffect(() => { try { localStorage.setItem(STORE + "-private", hidden ? "1" : "0"); } catch (e) { /* ignore */ } }, [hidden]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 2600); return () => clearTimeout(t); }, [toast]);
  useEffect(() => { if (!armReset) return; const t = setTimeout(() => setArmReset(false), 3500); return () => clearTimeout(t); }, [armReset]);

  const cats = useMemo(() => Object.fromEntries([...data.categories, ...INCOME_CATS].map((c) => [c.id, c])), [data.categories]);
  const patch = (p) => setData((d) => ({ ...d, ...p }));
  const close = React.useCallback(() => setModal(null), []);
  const go = (id) => { setTab(id); window.scrollTo(0, 0); };
  const defaultDate = month === monthOf(TODAY) ? TODAY : month + "-01";
  const addTx = () => setModal({ kind: "tx" });

  const saveTx = (t) => {
    setData((d) => ({ ...d, transactions: d.transactions.some((x) => x.id === t.id) ? d.transactions.map((x) => (x.id === t.id ? t : x)) : [...d.transactions, t] }));
    setMonth(monthOf(t.date)); setModal(null); setToast("Transaction saved.");
  };
  const toggleBill = (bill, m) => setData((d) => {
    if (d.transactions.some((t) => t.billId === bill.id && t.billMonth === m)) return { ...d, transactions: d.transactions.filter((t) => !(t.billId === bill.id && t.billMonth === m)) };
    const due = billDue(bill, m);
    const date = due > TODAY && m === monthOf(TODAY) ? TODAY : due;
    return { ...d, transactions: [...d.transactions, { id: uid(), date, type: "expense", amount: bill.amount, title: bill.name, category: bill.category, note: "Recurring bill", billId: bill.id, billMonth: m }] };
  });
  const move = (goal, amount) => {
    patch({ goals: data.goals.map((g) => (g.id === goal.id ? { ...g, saved: cents(g.saved + amount), log: [...g.log, { id: uid(), date: TODAY, amount, note: amount > 0 ? "Contribution" : "Withdrawal" }] } : g)) });
    setModal(null); setToast(amount > 0 ? "Contribution added." : "Withdrawal recorded.");
  };
  const reset = () => {
    if (!armReset) { setArmReset(true); return; }
    setData(seed()); setMonth(monthOf(TODAY)); setArmReset(false); setToast("Sample data restored.");
  };
  const resetButton = (cls) => <button className={"inline-flex items-center gap-1.5 text-xs font-semibold " + (armReset ? "text-amber " : "text-sage hover:text-ink ") + cls} onClick={reset}><RotateCcw size={13} />{armReset ? "Tap again to reset" : "Reset Sample Data"}</button>;
  const current = TABS.find((t) => t.id === tab);

  return (
    <PrivacyCtx.Provider value={hidden}>
      <div className={"app " + (hidden ? "private" : "")} ref={top}>
        <aside className="hidden md:flex fixed inset-y-0 left-0 w-60 flex-col border-r border-line bg-panel px-3 py-5 z-20">
          <div className="flex items-center gap-2.5 px-2 mb-7"><Logo /><span className="font-extrabold text-lg text-ink tracking-tight">Apex Wealth</span></div>
          <nav className="space-y-1">
            {TABS.map(({ id, label, Icon }) => (
              <button key={id} onClick={() => go(id)} aria-current={tab === id ? "page" : undefined}
                className={"w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition " + (tab === id ? "bg-emerald/15 text-mint" : "text-sage hover:bg-nest hover:text-ink")}><Icon size={18} />{label}</button>
            ))}
            <button onClick={() => setModal({ kind: "calc" })} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-sage hover:bg-nest hover:text-ink"><Calculator size={18} />Calculator</button>
          </nav>
          <div className="mt-auto px-2">{resetButton("")}</div>
        </aside>

        <div className="md:pl-60">
          <div className="wrap max-w-6xl mx-auto pt-4 pb-32 md:pb-8">
            <header className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="md:hidden"><Logo size={28} /></span>
                <div><h1 className="text-xl sm:text-2xl font-extrabold text-ink tracking-tight">{current.label}</h1><p className="text-xs text-sage">Happy holidays. Here's your money at a glance.</p></div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center bg-panel border border-line rounded-xl">
                  <button className="icon-btn" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Previous month"><ChevronLeft size={17} /></button>
                  <span className="text-sm font-bold text-ink w-[118px] text-center">{monthLabel(month)}</span>
                  <button className="icon-btn" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Next month"><ChevronRight size={17} /></button>
                </div>
                <button className="icon-btn border border-line bg-panel" onClick={() => setHidden(!hidden)} aria-pressed={hidden} aria-label={hidden ? "Show amounts" : "Hide amounts"}>{hidden ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                <button className="icon-btn border border-line bg-panel md:hidden" onClick={() => setModal({ kind: "calc" })} aria-label="Calculator"><Calculator size={17} /></button>
                <button className="btn-primary hidden sm:inline-flex" onClick={addTx}><Plus size={16} />Add Transaction</button>
              </div>
            </header>

            <main key={tab} className="rise">
              {tab === "overview" && <Overview data={data} month={month} cats={cats} go={go} />}
              {tab === "budgets" && <Budgets data={data} month={month} patch={patch} openCat={() => setModal({ kind: "cat" })} />}
              {tab === "transactions" && <Transactions data={data} month={month} cats={cats} onAdd={addTx} notify={setToast}
                onEdit={(t) => setModal({ kind: "tx", item: t })} onDelete={(id) => { patch({ transactions: data.transactions.filter((t) => t.id !== id) }); setToast("Transaction deleted."); }} />}
              {tab === "bills" && <Bills data={data} month={month} cats={cats} patch={patch} toggle={toggleBill} onAdd={() => setModal({ kind: "bill" })} onEdit={(b) => setModal({ kind: "bill", item: b })} />}
              {tab === "goals" && <Goals data={data} patch={patch} onNew={() => setModal({ kind: "goal" })} onMove={(goal, mode) => setModal({ kind: "move", item: goal, mode })} />}
            </main>

            <footer className="mt-8 flex flex-wrap justify-between items-center gap-3 text-xs text-sage">
              <span className="border border-line rounded-full px-2.5 py-1 font-bold text-[10px] tracking-widest">SAMPLE DATA</span>
              <span>Fictional figures, dated as of {dateLabel(TODAY, true)}. Changes stay in this browser.</span>
              {resetButton("md:hidden")}
            </footer>
          </div>
        </div>

        <button className="sm:hidden fab btn-primary !rounded-full !p-0 w-14 h-14" onClick={addTx} aria-label="Add Transaction"><Plus size={24} /></button>
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-panel/95 backdrop-blur border-t border-line grid grid-cols-5 bottom-nav">
          {TABS.map(({ id, short, Icon }) => (
            <button key={id} onClick={() => go(id)} aria-current={tab === id ? "page" : undefined} className={"flex flex-col items-center gap-1 py-2 text-[11px] font-semibold " + (tab === id ? "text-neon" : "text-sage")}><Icon size={19} />{short}</button>
          ))}
        </nav>

        {toast && <div role="status" className="toast">{toast}</div>}
        {modal?.kind === "tx" && <TxForm initial={modal.item} categories={data.categories} defaultDate={defaultDate} onSave={saveTx} onClose={close} />}
        {modal?.kind === "cat" && <CategoryForm categories={data.categories} onClose={close} onSave={(c) => { patch({ categories: [...data.categories, c] }); setModal(null); setToast("Category added."); }} />}
        {modal?.kind === "bill" && <BillForm initial={modal.item} categories={data.categories} onClose={close} onSave={(b) => { patch({ bills: data.bills.some((x) => x.id === b.id) ? data.bills.map((x) => (x.id === b.id ? b : x)) : [...data.bills, b] }); setModal(null); setToast("Bill saved."); }} />}
        {modal?.kind === "goal" && <GoalForm onClose={close} onSave={(g) => { patch({ goals: [...data.goals, g] }); setModal(null); setToast("Goal created."); }} />}
        {modal?.kind === "move" && <MoveForm goal={modal.item} mode={modal.mode} onClose={close} onSave={(a) => move(modal.item, a)} />}
        {modal?.kind === "calc" && <CalcPanel data={data} onClose={close} onApply={(income, limits) => {
          patch({ income, savingsPlan: cents(income - Math.round(income * 0.5) - Math.round(income * 0.3)), categories: data.categories.map((c) => ({ ...c, limit: limits[c.id] ?? c.limit })) });
          setModal(null); go("budgets"); setToast("50/30/20 limits applied.");
        }} />}
      </div>
    </PrivacyCtx.Provider>
  );
}

createRoot(document.getElementById("root")).render(<App />);
