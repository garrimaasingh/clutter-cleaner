"use client";

import {
  Activity,
  Archive,
  ArrowDownToLine,
  ArrowRight,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  FileImage,
  FileText,
  Filter,
  FolderOpen,
  ImagePlus,
  LayoutDashboard,
  Moon,
  MoreHorizontal,
  Plus,
  ReceiptText,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Sun,
  Ticket,
  Upload,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ChangeEvent,
  DragEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  categoryLabels,
  ClutterItem,
  initialItems,
  ItemCategory,
} from "@/lib/clutter-data";

type View = "vault" | "calendar" | "expenses" | "archive" | "activity";
type CategoryFilter = ItemCategory | "all";
type ActivityEntry = {
  id: string;
  title: string;
  detail: string;
  time: string;
  kind: "scan" | "action" | "archive";
  state?: "processing" | "done";
};

const navItems: { id: View; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "vault", label: "Smart vault", icon: LayoutDashboard },
  { id: "calendar", label: "Calendar sync", icon: CalendarDays },
  { id: "expenses", label: "Expense log", icon: Wallet },
  { id: "archive", label: "Auto-archive", icon: Archive },
  { id: "activity", label: "Activity", icon: Activity },
];

const filters: { id: CategoryFilter; label: string; icon: typeof FolderOpen }[] = [
  { id: "all", label: "Everything", icon: FolderOpen },
  { id: "receipt", label: "Receipts", icon: ReceiptText },
  { id: "ticket", label: "Tickets", icon: Ticket },
  { id: "event", label: "Events", icon: CalendarDays },
  { id: "temporary", label: "Temporary", icon: Clock3 },
];

const starterActivity: ActivityEntry[] = [
  {
    id: "activity-1",
    title: "Receipt logged",
    detail: "Bar Part Time · $68.40",
    time: "9:42 AM",
    kind: "action",
    state: "done",
  },
  {
    id: "activity-2",
    title: "Ticket added to calendar",
    detail: "Tokyo to Kyoto · Dec 12",
    time: "8:16 AM",
    kind: "action",
    state: "done",
  },
  {
    id: "activity-3",
    title: "New screenshot scanned",
    detail: "Winter Light Festival",
    time: "Yesterday",
    kind: "scan",
    state: "done",
  },
];

const sampleTitles: Record<ItemCategory, string[]> = {
  receipt: ["Corner Market receipt", "Lunch at Sora", "Hardware store invoice"],
  ticket: ["Seattle to Portland", "Museum entry pass", "Hotel booking confirmation"],
  event: ["Neighborhood night market", "Design week opening", "Live music Friday"],
  temporary: ["One-time sign-in code", "Parking meter QR", "Guest Wi-Fi details"],
};

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

function timeRemaining(expiresAt?: string) {
  if (!expiresAt) return "";
  const remaining = new Date(expiresAt).getTime() - Date.now();
  if (remaining <= 0) return "Ready to archive";
  const hours = Math.floor(remaining / 3_600_000);
  const minutes = Math.floor((remaining % 3_600_000) / 60_000);
  return `${hours}h ${minutes}m left`;
}

function makeItem(
  category: ItemCategory,
  title: string,
  imageUrl?: string,
): ClutterItem {
  const now = new Date();
  const future = new Date(now.getTime() + 48 * 60 * 60 * 1000);
  const keywords = title.toLowerCase().split(/[\s-]+/).filter(Boolean);

  return {
    id: `item-${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    source: `Upload · ${now.toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    })}`,
    category,
    receivedAt: now.toISOString(),
    confidence: Math.floor(92 + Math.random() * 7),
    metadata:
      category === "receipt"
        ? "Amount and merchant detected"
        : category === "ticket"
          ? "Travel details detected"
          : category === "event"
            ? "Date and venue detected"
            : "Temporary content detected",
    keywords,
    amount: category === "receipt" ? 24.8 : undefined,
    eventDate:
      category === "ticket" || category === "event"
        ? new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString()
        : undefined,
    expiresAt: category === "temporary" ? future.toISOString() : undefined,
    imageUrl,
    status: "active",
  };
}

function guessCategory(fileName: string): ItemCategory {
  const name = fileName.toLowerCase();
  if (/receipt|invoice|bill|order|payment|restaurant|shop/.test(name)) {
    return "receipt";
  }
  if (/ticket|boarding|flight|train|hotel|booking|pass/.test(name)) {
    return "ticket";
  }
  if (/event|flyer|festival|concert|meetup|calendar/.test(name)) {
    return "event";
  }
  if (/otp|code|qr|meme|wifi|temporary|verify/.test(name)) {
    return "temporary";
  }
  return "receipt";
}

function displayFileName(fileName: string) {
  return fileName
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase()) || "Uploaded screenshot";
}

function getSearchTerms(query: string) {
  const stopWords = new Set([
    "a",
    "an",
    "for",
    "from",
    "in",
    "last",
    "me",
    "month",
    "my",
    "of",
    "recent",
    "show",
    "the",
    "this",
    "to",
  ]);
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((term) => !stopWords.has(term))
    .map((term) =>
      term.length > 4 && term.endsWith("ies")
        ? `${term.slice(0, -3)}y`
        : term.length > 3 && term.endsWith("s") && !term.endsWith("ss")
          ? term.slice(0, -1)
          : term,
    );
}

function escapeCsv(value: string) {
  const safeValue = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safeValue.replace(/"/g, '""')}"`;
}

export default function Home() {
  const [view, setView] = useState<View>("vault");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<ClutterItem[]>(initialItems);
  const [activity, setActivity] = useState<ActivityEntry[]>(starterActivity);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [isDragging, setIsDragging] = useState(false);
  const [toast, setToast] = useState("");
  const [sampleMenuOpen, setSampleMenuOpen] = useState(false);
  const [rules, setRules] = useState({
    calendar: true,
    receipts: true,
    temporary: true,
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const imageUrlsRef = useRef<string[]>([]);
  const prefersReducedMotion = useReducedMotion();

  useEffect(
    () => () => {
      imageUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    },
    [],
  );

  useEffect(() => {
    function handleSearchShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    }

    window.addEventListener("keydown", handleSearchShortcut);
    return () => window.removeEventListener("keydown", handleSearchShortcut);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    function archiveExpiredItems() {
      const now = Date.now();
      setItems((current) =>
        current.map((item) =>
          item.status === "active" &&
          item.expiresAt &&
          new Date(item.expiresAt).getTime() <= now
            ? { ...item, status: "archived" }
            : item,
        ),
      );
    }

    archiveExpiredItems();
    const timer = window.setInterval(archiveExpiredItems, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const activeItems = useMemo(
    () => items.filter((item) => item.status === "active"),
    [items],
  );
  const archivedItems = useMemo(
    () => items.filter((item) => item.status === "archived"),
    [items],
  );
  const totalExpenses = useMemo(
    () =>
      activeItems.reduce(
        (total, item) =>
          item.category === "receipt" ? total + (item.amount ?? 0) : total,
        0,
      ),
    [activeItems],
  );
  const visibleItems = useMemo(() => {
    const source = view === "archive" ? archivedItems : activeItems;
    const searchTerms = getSearchTerms(query);
    return source.filter((item) => {
      const matchesCategory =
        categoryFilter === "all" || item.category === categoryFilter;
      const searchText = [
        item.title,
        item.source,
        item.metadata,
        ...item.keywords,
      ]
        .join(" ")
        .toLowerCase();
      return (
        matchesCategory &&
        searchTerms.every((term) => searchText.includes(term))
      );
    });
  }, [activeItems, archivedItems, categoryFilter, query, view]);

  function updateActivity(id: string, updates: Partial<ActivityEntry>) {
    setActivity((current) =>
      current.map((entry) => (entry.id === id ? { ...entry, ...updates } : entry)),
    );
  }

  async function processIncoming(
    category: ItemCategory,
    title: string,
    imageUrl?: string,
  ) {
    const id = `activity-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newItem = makeItem(category, title, imageUrl);
    const shouldAutomate =
      category === "receipt"
        ? rules.receipts
        : category === "temporary"
          ? rules.temporary
          : rules.calendar;
    if (category === "temporary" && !rules.temporary) {
      newItem.expiresAt = undefined;
    }
    const nowLabel = new Date().toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });
    setActivity((current) => [
      {
        id,
        title: "Scanning new file",
        detail: title,
        time: nowLabel,
        kind: "scan",
        state: "processing",
      },
      ...current,
    ]);

    await new Promise((resolve) => window.setTimeout(resolve, 650));
    updateActivity(id, {
      title: "Metadata extracted",
      detail: `${categoryLabels[category]} · ${newItem.confidence}% confidence`,
    });
    await new Promise((resolve) => window.setTimeout(resolve, 650));

    setItems((current) => [newItem, ...current]);
    updateActivity(id, {
      title: shouldAutomate
        ? category === "receipt"
          ? "Receipt added to expenses"
          : category === "temporary"
            ? "Auto-archive scheduled"
            : "Calendar action ready"
        : "File sorted into your vault",
      detail:
        shouldAutomate && category === "receipt"
          ? `${title} · ${formatCurrency(newItem.amount ?? 0)}`
          : shouldAutomate && category === "temporary"
            ? `${title} · archives in 48 hours`
            : shouldAutomate
              ? `${title} · calendar details found`
              : `${title} · no automation applied`,
      kind: shouldAutomate ? "action" : "scan",
      state: "done",
    });
    setToast(`${categoryLabels[category]} processed and added to your vault.`);
  }

  function handleFiles(files: FileList | File[]) {
    Array.from(files).forEach((file) => {
      const category = guessCategory(file.name);
      const imageUrl = file.type.startsWith("image/")
        ? URL.createObjectURL(file)
        : undefined;
      if (imageUrl) imageUrlsRef.current.push(imageUrl);
      void processIncoming(category, displayFileName(file.name), imageUrl);
    });
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    if (event.target.files?.length) handleFiles(event.target.files);
    event.target.value = "";
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (event.dataTransfer.files.length) handleFiles(event.dataTransfer.files);
  }

  function addSample(category: ItemCategory) {
    const choices = sampleTitles[category];
    const title = choices[Math.floor(Math.random() * choices.length)];
    void processIncoming(category, title);
  }

  function archiveItem(item: ClutterItem) {
    setItems((current) =>
      current.map((currentItem) =>
        currentItem.id === item.id
          ? { ...currentItem, status: "archived" }
          : currentItem,
      ),
    );
    setActivity((current) => [
      {
        id: `archive-${Date.now()}`,
        title: "Item archived",
        detail: item.title,
        time: "Just now",
        kind: "archive",
        state: "done",
      },
      ...current,
    ]);
    setToast(`${item.title} moved to your archive.`);
  }

  function restoreItem(item: ClutterItem) {
    setItems((current) =>
      current.map((currentItem) =>
        currentItem.id === item.id
          ? { ...currentItem, status: "active" }
          : currentItem,
      ),
    );
    setToast(`${item.title} restored to your vault.`);
  }

  function exportExpenses() {
    const rows = activeItems.filter(
      (item) => item.category === "receipt" && item.amount !== undefined,
    );
    const csv = [
      ["Merchant", "Amount", "Date", "Source"].map(escapeCsv).join(","),
      ...rows.map((item) =>
        [
          item.title,
          (item.amount ?? 0).toFixed(2),
          new Date(item.receivedAt).toLocaleDateString(),
          item.source,
        ]
          .map(escapeCsv)
          .join(","),
      ),
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "clutter-cleaner-expenses.csv";
    link.click();
    URL.revokeObjectURL(url);
    setToast("Expense log exported as CSV.");
  }

  function toggleRule(rule: keyof typeof rules) {
    setRules((current) => ({ ...current, [rule]: !current[rule] }));
  }

  const pageTitle =
    view === "vault"
      ? "Your smart vault"
      : view === "calendar"
        ? "Calendar sync"
        : view === "expenses"
          ? "Expense log"
          : view === "archive"
            ? "Auto-archive"
            : "Activity";

  return (
    <div className={`app-shell theme-${theme}`}>
      <aside className="sidebar">
        <a
          className="brand"
          href="#home"
          onClick={(event) => {
            event.preventDefault();
            setView("vault");
          }}
          aria-label="Clutter Cleaner home"
        >
          <span className="brand-mark">
            <Sparkles size={18} strokeWidth={2.2} />
          </span>
          <span>
            <strong>Clutter Cleaner</strong>
            <small>Personal space, sorted</small>
          </span>
        </a>

        <div className="workspace-label">WORKSPACE</div>
        <nav className="primary-nav" aria-label="Main navigation">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              className={`nav-link ${view === id ? "is-active" : ""}`}
              key={id}
              aria-label={label}
              onClick={() => {
                setView(id);
                setCategoryFilter("all");
              }}
              aria-current={view === id ? "page" : undefined}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{label}</span>
              {id === "archive" && (
                <span className="nav-count">{archivedItems.length}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-rule" />
        <div className="workspace-label">AUTOMATIONS</div>
        <div className="rule-shortcut">
          <span className="rule-icon"><CalendarDays size={16} /></span>
          <span>
            <strong>Calendar events</strong>
            <small>On · tickets and flyers</small>
          </span>
          <span className="tiny-check"><Check size={12} /></span>
        </div>
        <div className="rule-shortcut">
          <span className="rule-icon rule-icon-orange"><ReceiptText size={16} /></span>
          <span>
            <strong>Expense tracking</strong>
            <small>On · receipts and bills</small>
          </span>
          <span className="tiny-check"><Check size={12} /></span>
        </div>

        <div className="sidebar-bottom">
          <div className="storage-card">
            <div className="storage-head">
              <span><ShieldCheck size={15} /> Vault health</span>
              <span>Good</span>
            </div>
            <div className="storage-track"><span /></div>
            <p>1.8 GB of clutter cleared this month</p>
          </div>
          <button className="profile-button" onClick={() => setToast("Settings are ready for your next step.")}>
            <span className="profile-avatar">JD</span>
            <span className="profile-copy"><strong>Jamie Davis</strong><small>Personal plan</small></span>
            <MoreHorizontal size={18} />
          </button>
        </div>
      </aside>

      <main className="main-panel" id="home">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span><span className="breadcrumb-slash">/</span><strong>{pageTitle}</strong>
          </div>
          <div className="topbar-actions">
            <label className="search-field">
              <Search size={16} />
              <input
                ref={searchInputRef}
                aria-label="Search your files"
                placeholder="Search anything..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              {query && (
                <button className="clear-search" onClick={() => setQuery("")} aria-label="Clear search">
                  <X size={14} />
                </button>
              )}
              {!query && <kbd>⌘ K</kbd>}
            </label>
            <button
              className="icon-button theme-toggle"
              onClick={() => setTheme((current) => (current === "light" ? "dark" : "light"))}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
              title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            >
              {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
            </button>
            <button className="icon-button notification-button" aria-label="Notifications" onClick={() => setToast("You’re all caught up.")}>
              <Bell size={17} /><span />
            </button>
            <button className="top-upload" onClick={() => fileInputRef.current?.click()}>
              <Plus size={16} /> Add files
            </button>
          </div>
        </header>

        <input
          ref={fileInputRef}
          className="visually-hidden"
          type="file"
          accept="image/*,.pdf"
          multiple
          onChange={onFileChange}
          aria-label="Choose screenshots or downloads to process"
        />

        <div className="content-wrap">
          {view === "vault" ? (
            <>
              <section className="welcome-row">
                <div>
                  <p className="eyebrow"><span className="eyebrow-mark"><Sparkles size={12} /></span> FRIDAY, DECEMBER 5</p>
                  <h1>A little less clutter.<br /><span>A lot more found.</span></h1>
                  <p className="welcome-copy">Your screenshots and downloads, sorted before you have to think about them.</p>
                </div>
                <div
                  className={`drop-card ${isDragging ? "is-dragging" : ""}`}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={onDrop}
                >
                  <button className="drop-card-button" onClick={() => fileInputRef.current?.click()}>
                    <span className="drop-icon"><ImagePlus size={19} /></span>
                    <span className="drop-copy"><strong>{isDragging ? "Drop to start sorting" : "Drop in a screenshot"}</strong><small>or browse from your device</small></span>
                    <ArrowRight size={17} className="drop-arrow" />
                  </button>
                </div>
              </section>

              <section className="stats-grid" aria-label="Vault overview">
                <StatCard
                  icon={<FileImage size={17} />}
                  label="Items organized"
                  value={String(items.length + 28)}
                  note="+8 this week"
                  tone="mint"
                />
                <StatCard
                  icon={<ArrowDownToLine size={17} />}
                  label="Space cleared"
                  value="1.8 GB"
                  note="Across 34 files"
                  tone="blue"
                />
                <StatCard
                  icon={<Zap size={17} />}
                  label="Auto-actions"
                  value="3 running"
                  note="No setup needed"
                  tone="orange"
                />
                <StatCard
                  icon={<Clock3 size={17} />}
                  label="Expiring soon"
                  value={String(activeItems.filter((item) => item.category === "temporary").length).padStart(2, "0")}
                  note="Temporary items"
                  tone="lavender"
                />
              </section>

              <section className="quick-search-row">
                <div className="quick-search-label"><Sparkles size={14} /> Try a search</div>
                {["flight tickets", "recent receipts", "QR codes"].map((term) => (
                  <button className="suggestion-pill" key={term} onClick={() => setQuery(term)}>{term}<ArrowRight size={12} /></button>
                ))}
                <span className="privacy-note"><ShieldCheck size={14} /> Files stay on this device</span>
              </section>

              <section className="vault-section">
                <div className="section-heading">
                  <div>
                    <div className="section-title-row"><h2>Recent files</h2><span className="count-badge">{activeItems.length}</span></div>
                    <p>Everything you saved, already in the right place.</p>
                  </div>
                  <button className="text-button" onClick={() => setView("activity")}>View activity <ArrowRight size={14} /></button>
                </div>

                <div className="filter-row" role="tablist" aria-label="Filter files by category">
                  {filters.map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      role="tab"
                      aria-selected={categoryFilter === id}
                      className={`filter-tab ${categoryFilter === id ? "is-selected" : ""}`}
                      onClick={() => setCategoryFilter(id)}
                    >
                      <Icon size={15} />{label}
                      {id === "temporary" && <span className="filter-count">{activeItems.filter((item) => item.category === "temporary").length}</span>}
                    </button>
                  ))}
                  <button className="filter-icon-button" aria-label="Filters" onClick={() => setToast("Showing your newest files first.")}><Filter size={16} /></button>
                </div>

                {visibleItems.length ? (
                  <div className="file-grid">
                    {visibleItems.slice(0, 4).map((item, index) => (
                      <FileCard
                        key={item.id}
                        item={item}
                        index={index}
                        onArchive={archiveItem}
                        onRestore={restoreItem}
                        onOpen={() => setToast(`${item.title} is selected.`)}
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyState query={query} onClear={() => { setQuery(""); setCategoryFilter("all"); }} />
                )}
              </section>

              <section
                className={`ingestion-strip ${isDragging ? "is-dragging" : ""}`}
                onDragOver={(event) => { event.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={onDrop}
              >
                <div className="ingestion-copy">
                  <span className="ingestion-icon"><Upload size={17} /></span>
                  <div><strong>Let the sorter do its thing</strong><p>Drop screenshots, PDFs, or downloads here. Your next find is one less search away.</p></div>
                </div>
                <div className="ingestion-actions">
                  <button className="secondary-button" onClick={() => fileInputRef.current?.click()}><Upload size={15} /> Choose files</button>
                  <div className="sample-control">
                    <button className="sample-menu" aria-expanded={sampleMenuOpen} onClick={() => setSampleMenuOpen((open) => !open)}><Plus size={14} /> Try a sample <ChevronDown size={13} /></button>
                    {sampleMenuOpen && (
                      <div className="sample-popover" role="menu" aria-label="Choose a sample file">
                        {filters.filter((filter) => filter.id !== "all").map((filter) => (
                          <button key={filter.id} role="menuitem" onClick={() => { addSample(filter.id as ItemCategory); setSampleMenuOpen(false); }}>
                            <filter.icon size={14} /> Sample {filter.label.toLowerCase()}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </section>
            </>
          ) : view === "calendar" ? (
            <CalendarView items={activeItems} rules={rules} onToggleRule={toggleRule} onUpload={() => fileInputRef.current?.click()} />
          ) : view === "expenses" ? (
            <ExpensesView items={activeItems} total={totalExpenses} onExport={exportExpenses} />
          ) : view === "archive" ? (
            <ArchiveView items={visibleItems} onRestore={restoreItem} query={query} onClear={() => setQuery("")} />
          ) : (
            <ActivityView activity={activity} onUpload={() => fileInputRef.current?.click()} />
          )}
        </div>
      </main>

      <AnimatePresence>
        {toast && (
          <motion.div
            className="toast"
            role="status"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: 8 }}
            transition={{ duration: 0.18 }}
          >
            <CheckCircle2 size={17} /><span>{toast}</span><button aria-label="Dismiss notification" onClick={() => setToast("")}><X size={15} /></button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  note,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  note: string;
  tone: string;
}) {
  return (
    <div className="stat-card">
      <div className="stat-top"><span className={`stat-icon ${tone}`}>{icon}</span><span className="stat-label">{label}</span></div>
      <div className="stat-value">{value}</div>
      <div className="stat-note">{note}</div>
    </div>
  );
}

function FileCard({
  item,
  index,
  onArchive,
  onRestore,
  onOpen,
}: {
  item: ClutterItem;
  index: number;
  onArchive: (item: ClutterItem) => void;
  onRestore: (item: ClutterItem) => void;
  onOpen: () => void;
}) {
  const Icon =
    item.category === "receipt"
      ? ReceiptText
      : item.category === "ticket"
        ? Ticket
        : item.category === "event"
          ? CalendarDays
          : Clock3;

  return (
    <motion.article
      className="file-card"
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.045 }}
    >
      <div className={`file-preview preview-${item.category}`}>
        {item.imageUrl ? (
          // Uploaded previews use object URLs and are revoked when the dashboard unmounts.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.imageUrl} alt={`Preview of ${item.title}`} />
        ) : (
          <DocumentPreview item={item} />
        )}
        <span className={`category-badge badge-${item.category}`}><Icon size={12} />{categoryLabels[item.category]}</span>
        <button className="card-more" aria-label={`More actions for ${item.title}`} onClick={onOpen}><MoreHorizontal size={17} /></button>
      </div>
      <div className="file-card-content">
        <div className="file-title-row">
          <div className="file-name-wrap"><h3>{item.title}</h3><span>{item.source}</span></div>
          <button className="file-action" aria-label={item.status === "archived" ? `Restore ${item.title}` : `Archive ${item.title}`} onClick={() => item.status === "archived" ? onRestore(item) : onArchive(item)}>
            {item.status === "archived" ? <ArrowDownToLine size={15} /> : <Archive size={15} />}
          </button>
        </div>
        <div className="metadata-row">
          <span className="metadata-text">{item.metadata}</span>
          {item.category === "receipt" && item.amount !== undefined && <strong className="metadata-amount">{formatCurrency(item.amount)}</strong>}
          {item.category === "temporary" && item.status === "active" && <span className="expiry-label"><Clock3 size={12} />{timeRemaining(item.expiresAt)}</span>}
          {item.category === "ticket" && item.eventDate && <span className="metadata-date">{new Date(item.eventDate).toLocaleDateString([], { month: "short", day: "numeric" })}</span>}
          {item.category === "event" && item.eventDate && <span className="metadata-date">{new Date(item.eventDate).toLocaleDateString([], { month: "short", day: "numeric" })}</span>}
        </div>
      </div>
    </motion.article>
  );
}

function DocumentPreview({ item }: { item: ClutterItem }) {
  if (item.category === "ticket") {
    return (
      <div className="ticket-preview">
        <div className="ticket-brand"><span className="ticket-brand-mark"><Ticket size={13} /></span><span>TRAVEL PASS</span><span className="ticket-perforation" /></div>
        <div className="ticket-route"><span><small>FROM</small><strong>TYO</strong></span><ArrowRight size={16} /><span><small>TO</small><strong>KYO</strong></span></div>
        <div className="ticket-meta"><span>DEC 12 <small>DATE</small></span><span>10:03 <small>DEPARTS</small></span><span>12A <small>SEAT</small></span></div>
        <div className="barcode" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>
      </div>
    );
  }
  if (item.category === "event") {
    return (
      <div className="event-preview">
        <div className="event-orbit orbit-one" /><div className="event-orbit orbit-two" />
        <span className="event-kicker">YOU’RE INVITED</span>
        <strong>{item.title}</strong>
        <span className="event-date">{item.eventDate ? new Date(item.eventDate).toLocaleDateString([], { month: "short", day: "numeric" }) : "Coming up"} <i /> San Francisco</span>
      </div>
    );
  }
  if (item.category === "temporary") {
    return (
      <div className="temporary-preview">
        <div className="otp-mark"><ShieldCheck size={18} /></div>
        <span>{item.title.toLowerCase().includes("code") ? "YOUR SIGN-IN CODE" : "TEMPORARY FILE"}</span>
        <strong>{item.title.toLowerCase().includes("code") ? "•• •• 48" : "••••••••"}</strong>
        <small>Available for a limited time</small>
      </div>
    );
  }
  return (
    <div className="receipt-preview">
      <div className="receipt-top"><span className="receipt-mark"><ReceiptText size={14} /></span><div><strong>{item.title}</strong><small>PAYMENT RECEIPT</small></div></div>
      <div className="receipt-lines"><i /><i /><i /></div>
      <div className="receipt-total"><span>TOTAL</span><strong>{formatCurrency(item.amount ?? 68.4)}</strong></div>
      <div className="receipt-footer"><span>•••• 2048</span><span>APPROVED</span></div>
    </div>
  );
}

function EmptyState({ query, onClear }: { query: string; onClear: () => void }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Search size={20} /></span>
      <h3>{query ? "Nothing matched that search" : "Nothing in this folder yet"}</h3>
      <p>{query ? "Try a shorter phrase or search another category." : "New files will show up here once they are sorted."}</p>
      {query && <button className="secondary-button" onClick={onClear}>Clear search</button>}
    </div>
  );
}

function PageIntro({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <section className="page-intro">
      <div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="welcome-copy">{description}</p></div>
      {action}
    </section>
  );
}

function CalendarView({
  items,
  rules,
  onToggleRule,
  onUpload,
}: {
  items: ClutterItem[];
  rules: { calendar: boolean; receipts: boolean; temporary: boolean };
  onToggleRule: (key: keyof typeof rules) => void;
  onUpload: () => void;
}) {
  const events = items.filter((item) => (item.category === "ticket" || item.category === "event") && item.eventDate);
  return (
    <>
      <PageIntro eyebrow="CONNECTED ACTIONS" title="Calendar sync" description="Tickets and event flyers become reminders you can actually use." action={<button className="top-upload" onClick={onUpload}><Plus size={16} /> Add files</button>} />
      <div className="action-layout">
        <section className="surface-panel">
          <div className="panel-heading"><div><h2>Upcoming</h2><p>{events.length} items ready for your calendar</p></div><span className="sync-status"><span /> Connected</span></div>
          {events.length ? (
            <div className="event-list">
              {events.map((item) => (
                <div className="event-row" key={item.id}>
                  <div className="event-date-block"><strong>{item.eventDate ? new Date(item.eventDate).getDate() : "TBD"}</strong><span>{item.eventDate ? new Date(item.eventDate).toLocaleDateString([], { month: "short" }).toUpperCase() : "SOON"}</span></div>
                  <div className="event-row-copy"><strong>{item.title}</strong><span>{item.metadata}</span></div>
                  <div className="event-row-time">{item.eventDate ? new Date(item.eventDate).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "Time TBD"}</div>
                  <span className="synced-tag"><Check size={12} /> Synced</span>
                </div>
              ))}
            </div>
          ) : <EmptyState query="" onClear={() => undefined} />}
        </section>
        <section className="surface-panel automation-panel">
          <div className="panel-heading"><div><h2>Automation rules</h2><p>Choose what the sorter handles</p></div><Settings2 size={18} /></div>
          <RuleToggle label="Add tickets and flyers to calendar" detail="Event dates and travel times" checked={rules.calendar} onChange={() => onToggleRule("calendar")} />
          <RuleToggle label="Log receipt totals" detail="Merchant, date, and amount" checked={rules.receipts} onChange={() => onToggleRule("receipts")} />
          <RuleToggle label="Archive temporary files" detail="After 48 hours" checked={rules.temporary} onChange={() => onToggleRule("temporary")} />
          <div className="automation-note"><ShieldCheck size={15} /><span>Actions are simulated locally in this demo. No account is connected.</span></div>
        </section>
      </div>
    </>
  );
}

function RuleToggle({ label, detail, checked, onChange }: { label: string; detail: string; checked: boolean; onChange: () => void }) {
  return (
    <div className="rule-toggle-row">
      <span className="rule-toggle-copy"><strong>{label}</strong><small>{detail}</small></span>
      <button className={`switch ${checked ? "is-on" : ""}`} role="switch" aria-checked={checked} aria-label={label} onClick={onChange}><span /></button>
    </div>
  );
}

function ExpensesView({ items, total, onExport }: { items: ClutterItem[]; total: number; onExport: () => void }) {
  const receipts = items.filter((item) => item.category === "receipt");
  return (
    <>
      <PageIntro
        eyebrow="SPENDING, SORTED"
        title="Expense log"
        description="Receipts land here with the useful details already pulled out."
        action={<button className="top-upload" onClick={onExport}><ArrowDownToLine size={16} /> Export CSV</button>}
      />
      <section className="expense-summary">
        <div><span className="summary-label">Tracked receipts</span><strong>{receipts.length}</strong><small>Added from your vault</small></div>
        <div><span className="summary-label">Total captured</span><strong>{formatCurrency(total)}</strong><small>Across active receipts</small></div>
        <div className="summary-illustration"><Wallet size={29} /><span>Everything accounted for.</span></div>
      </section>
      <section className="surface-panel expense-panel">
        <div className="panel-heading"><div><h2>Recent expenses</h2><p>Sorted by the latest receipt</p></div><span className="count-badge">{receipts.length}</span></div>
        {receipts.length ? (
          <div className="expense-table">
            <div className="expense-table-head"><span>MERCHANT</span><span>DATE ADDED</span><span>DETAILS</span><span>AMOUNT</span></div>
            {receipts.map((item) => (
              <div className="expense-table-row" key={item.id}>
                <span className="merchant-name"><span className="merchant-icon"><ReceiptText size={16} /></span><strong>{item.title}</strong></span>
                <span>{new Date(item.receivedAt).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}</span>
                <span className="expense-detail">{item.metadata}</span>
                <strong className="expense-value">{formatCurrency(item.amount ?? 0)}</strong>
              </div>
            ))}
          </div>
        ) : <EmptyState query="" onClear={() => undefined} />}
      </section>
    </>
  );
}

function ArchiveView({ items, onRestore, query, onClear }: { items: ClutterItem[]; onRestore: (item: ClutterItem) => void; query: string; onClear: () => void }) {
  return (
    <>
      <PageIntro eyebrow="OUT OF THE WAY" title="Auto-archive" description="Temporary screenshots leave your inbox after 48 hours. Restore anything you still need." />
      <div className="archive-note"><Clock3 size={17} /><span><strong>48-hour cleanup window</strong><small>Codes, QR screenshots, and other one-time files get archived automatically.</small></span><span className="archive-rule-pill"><span /> Rule on</span></div>
      <section className="surface-panel archive-panel">
        <div className="panel-heading"><div><h2>Archived files</h2><p>Still here if you need to bring them back.</p></div><span className="count-badge">{items.length}</span></div>
        {items.length ? (
          <div className="archive-list">
            {items.map((item) => (
              <div className="archive-row" key={item.id}>
                <span className="archive-file-icon"><FileText size={18} /></span>
                <span className="archive-row-copy"><strong>{item.title}</strong><small>{item.metadata} · {item.source}</small></span>
                <span className="archive-age">{item.expiresAt ? timeRemaining(item.expiresAt) : "Archived"}</span>
                <button className="secondary-button compact" onClick={() => onRestore(item)}><ArrowDownToLine size={14} /> Restore</button>
              </div>
            ))}
          </div>
        ) : <EmptyState query={query} onClear={onClear} />}
      </section>
    </>
  );
}

function ActivityView({ activity, onUpload }: { activity: ActivityEntry[]; onUpload: () => void }) {
  return (
    <>
      <PageIntro eyebrow="THE LATEST" title="Activity" description="A clear trail of what the sorter found and where it put everything." action={<button className="top-upload" onClick={onUpload}><Plus size={16} /> Add files</button>} />
      <section className="surface-panel activity-panel">
        <div className="panel-heading"><div><h2>Recent actions</h2><p>Your files stay private on this device.</p></div><span className="live-tag"><span /> Live</span></div>
        <div className="activity-list">
          {activity.map((entry) => (
            <div className="activity-row" key={entry.id}>
              <span className={`activity-icon activity-${entry.kind}`}>{entry.state === "processing" ? <Sparkles size={16} /> : entry.kind === "archive" ? <Archive size={16} /> : entry.kind === "action" ? <CheckCircle2 size={16} /> : <FileImage size={16} />}</span>
              <span className="activity-copy"><strong>{entry.title}</strong><small>{entry.detail}</small></span>
              <span className="activity-time">{entry.time}</span>
              {entry.state === "processing" ? <span className="processing-label">Working</span> : <span className="done-check"><Check size={13} /></span>}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
