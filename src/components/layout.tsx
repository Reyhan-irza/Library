import { Suspense, useState, useEffect, useRef } from "react";
import { ActivityIndicator } from "@/components/launch-screen";
import VIREON_LOGO from "@/assets/logo";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence, useDragControls, useReducedMotion, type PanInfo } from "framer-motion";
import { feedback } from "@/lib/feedback";
import {
  LayoutDashboard, BookOpen, ArrowLeftRight, Users, FolderOpen,
  Archive, UserCog, Heart, User, BarChart3, LogOut, Moon, Sun,
  Bell, X, ChevronRight, Search, ChevronDown, Library, MoreHorizontal,
  AlertTriangle, Clock3, RefreshCw, ArrowRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/theme-provider";
import { useGetNotifications, useGlobalSearch, useLogout } from "@/hooks/api";
import { getUser } from "@/lib/auth";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface NavItem {
  to: string;
  icon: React.ElementType;
  label: string;
  badge?: number;
}

interface NavSection {
  title?: string;
  items: NavItem[];
}

interface LayoutProps {
  children: React.ReactNode;
}

function useNavSections(): NavSection[] {
  const { data: notifications } = useGetNotifications();
  const unread = (notifications ?? []).filter(n => !n.read).length;
  return [
    {
      items: [
        { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
      ],
    },
    {
      title: "DATA",
      items: [
        { to: "/books",      icon: BookOpen,       label: "Buku" },
        { to: "/members",    icon: Users,           label: "Anggota" },
        { to: "/borrowings", icon: ArrowLeftRight,  label: "Peminjaman", badge: unread > 0 ? unread : undefined },
        { to: "/categories", icon: FolderOpen,      label: "Kategori" },
        { to: "/racks",      icon: Archive,         label: "Rak Buku" },
      ],
    },
    {
      title: "LAPORAN",
      items: [
        { to: "/reports",    icon: BarChart3, label: "Laporan" },
        { to: "/favorites",  icon: Heart,     label: "Favorit" },
      ],
    },
    {
      title: "PENGATURAN",
      items: [
        { to: "/staff",   icon: UserCog, label: "Staff" },
        { to: "/profile", icon: User,    label: "Profil" },
      ],
    },
  ];
}

function NavLink({ item, active, onClick }: { item: NavItem; active: boolean; onClick?: () => void }) {
  const Icon = item.icon;
  return (
    <Link href={item.to} onClick={onClick}>
      <motion.div
        whileTap={{ scale: 0.97 }}
        className={cn(
          "flex items-center gap-3 px-3 py-2 rounded-xl cursor-pointer relative group transition-colors duration-150",
          active
            ? "text-primary"
            : "text-sidebar-foreground/75 hover:bg-sidebar-foreground/[0.05] hover:text-sidebar-foreground",
        )}
      >
        {active && (
          <motion.div
            layoutId="sidebar-pill"
            className="absolute inset-0 rounded-xl bg-primary/[0.12]"
            transition={{ type: "spring", stiffness: 420, damping: 36 }}
          />
        )}
        <Icon size={17} strokeWidth={active ? 2.2 : 1.8} className={cn("flex-shrink-0 relative z-10", active ? "text-primary" : "text-sidebar-foreground/55")} />
        <span className={cn("text-[14px] relative z-10 leading-none tracking-[-0.01em]", active ? "font-semibold" : "font-medium")}>{item.label}</span>
        {item.badge ? (
          <span className="ml-auto text-[10px] font-bold bg-[#ff3b30] text-white rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 relative z-10">
            {item.badge}
          </span>
        ) : null}
      </motion.div>
    </Link>
  );
}

function Sidebar({ onClose }: { onClose?: () => void }) {
  const [location] = useLocation();
  const navSections = useNavSections();
  const logout = useLogout();
  const user = getUser();

  function handleLogout() {
    logout.mutate(undefined, {
      onSuccess: () => { window.location.href = "/"; },
    });
  }

  return (
    <div className="h-full flex flex-col">
      {/* Brand header */}
      <div className="px-5 pt-5 pb-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="ios-app-icon !w-10 !h-10 flex-shrink-0 p-1.5">
            <img src={VIREON_LOGO} alt="Vireon" className="w-full h-full object-contain" loading="eager" fetchPriority="high" decoding="sync" />
          </div>
          <div className="leading-tight">
            <p className="text-[15px] font-semibold text-sidebar-foreground tracking-[-0.01em]">VIREON</p>
            <p className="text-[12px] text-sidebar-foreground/50">Library</p>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-sidebar-accent transition-colors md:hidden">
            <X size={15} className="text-sidebar-foreground/50" />
          </button>
        )}
      </div>

      <div className="px-3 pt-4">
        <div className="rounded-2xl bg-sidebar-foreground/[0.04] px-3.5 py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-sidebar-foreground/45">Ruang admin</span>
            <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.12em] text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              Aktif
            </span>
          </div>
          <p className="mt-1.5 text-[11px] font-semibold text-sidebar-foreground">Kelola perpustakaan</p>
          <p className="mt-0.5 text-[10px] leading-relaxed text-sidebar-foreground/45">Koleksi, anggota, dan peminjaman dalam satu ruang.</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-0.5">
        {navSections.map((section, si) => (
          <div key={si} className={si > 0 ? "pt-2" : ""}>
            {section.title && (
              <p className="px-3 pb-1.5 pt-1 text-[12px] font-semibold text-sidebar-foreground/45 select-none">
                {section.title}
              </p>
            )}
            {section.items.map(item => (
              <NavLink
                key={item.to}
                item={item}
                active={location === item.to || location.startsWith(item.to + "/")}
                onClick={onClose}
              />
            ))}
          </div>
        ))}
      </nav>

      {/* Bottom — workspace / logout */}
      <div className="p-3">
        <div className="flex items-center gap-2.5 rounded-2xl px-3 py-3 bg-sidebar-foreground/[0.04]">
          <div className="w-8 h-8 rounded-full bg-primary/12 flex items-center justify-center flex-shrink-0">
            <Library size={13} className="text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-semibold text-sidebar-foreground truncate">Vireon Library</p>
            <p className="text-[10px] text-sidebar-foreground/45 truncate">{user?.name ?? "Admin"} · {user?.role ?? "Administrator"}</p>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 rounded-xl hover:bg-rose-500/10 hover:text-rose-500 text-sidebar-foreground/40 transition-colors flex-shrink-0"
            title="Keluar"
            aria-label="Keluar dari akun"
            data-testid="button-logout-sidebar"
          >
            <LogOut size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Desktop + mobile Header ────────────────────────────────────────────── */
const pageLabels: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/books": "Koleksi Buku",
  "/members": "Anggota",
  "/borrowings": "Peminjaman",
  "/categories": "Kategori",
  "/racks": "Rak Buku",
  "/reports": "Laporan",
  "/favorites": "Favorit",
  "/staff": "Staff",
  "/profile": "Profil",
};

function Header() {
  const [location, setLocation] = useLocation();
  const {
    data: notifications,
    isLoading: notificationsLoading,
    isError: notificationsError,
    refetch: refetchNotifications,
  } = useGetNotifications();
  const unread = (notifications ?? []).filter(n => !n.read).length;
  const { theme, toggleTheme } = useTheme();
  const user = getUser();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const normalizedSearch = searchTerm.trim().replace(/\s+/g, " ").slice(0, 80);
  const waitingForSearch = normalizedSearch.length >= 2 && normalizedSearch !== debouncedSearch;
  const {
    data: searchResults,
    isFetching: searchLoading,
    isError: searchFailed,
    refetch: refetchSearch,
  } = useGlobalSearch(debouncedSearch, searchOpen);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(normalizedSearch), 250);
    return () => window.clearTimeout(timer);
  }, [normalizedSearch]);

  useEffect(() => {
    function openSearchWithShortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    }
    document.addEventListener("keydown", openSearchWithShortcut);
    return () => document.removeEventListener("keydown", openSearchWithShortcut);
  }, []);

  useEffect(() => {
    if (!notificationsOpen) return;

    function closeOnOutsideClick(event: MouseEvent) {
      if (!notificationsRef.current?.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setNotificationsOpen(false);
    }

    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [notificationsOpen]);

  function openSearchResult(path: string, value: string) {
    setLocation(`${path}?search=${encodeURIComponent(value)}`);
    setSearchOpen(false);
    setSearchTerm("");
    setDebouncedSearch("");
  }

  return (
    <>
    <header className="liquid-glass h-14 min-w-0 sticky top-0 z-20 flex items-center gap-3 px-4 md:top-3 md:mx-3 md:mt-3 md:rounded-[22px] md:px-5">
      {/* Mobile logo */}
      <div className="flex shrink-0 items-center gap-2 md:hidden">
        <div className="w-8 h-8 flex-shrink-0">
          <img src={VIREON_LOGO} alt="Vireon" className="w-full h-full object-contain" loading="eager" fetchPriority="high" decoding="sync" />
        </div>
        <span className="text-sm font-bold gradient-text font-heading tracking-wide">VIREON</span>
      </div>

      {/* Desktop page context */}
      <div className="hidden md:flex items-center gap-2 shrink-0">
        <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/60">Workspace</span>
        <ChevronRight size={12} className="text-muted-foreground/40" />
        <span className="text-sm font-semibold text-foreground">{pageLabels[location] ?? "Vireon Library"}</span>
      </div>

      {/* Search bar (desktop stretches, mobile hidden) */}
      <div className="hidden lg:flex flex-1 max-w-md ml-3">
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label="Cari buku, anggota, atau kategori"
          aria-haspopup="dialog"
          aria-expanded={searchOpen}
          data-testid="button-global-search-desktop"
          className="relative w-full h-9 pl-9 pr-14 rounded-xl border border-border bg-muted/40 text-left text-[13px] text-foreground/80 hover:border-primary/40 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-all duration-150"
        >
          <Search size={13} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <span className="block truncate">Cari buku, anggota, atau kategori...</span>
          <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground/60 font-mono bg-muted px-1.5 py-0.5 rounded-md border border-border/60">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Right actions */}
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label="Cari buku, anggota, atau kategori"
          aria-haspopup="dialog"
          aria-expanded={searchOpen}
          data-testid="button-global-search-mobile"
          className="lg:hidden p-2 rounded-md hover:bg-accent transition-colors text-foreground/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Search size={16} aria-hidden="true" />
        </button>

        {/* Notifications */}
        <div ref={notificationsRef} className="relative">
          <button
            type="button"
            onClick={() => setNotificationsOpen(open => !open)}
             className="relative p-2 rounded-md hover:bg-accent transition-colors text-foreground/70 hover:text-foreground"
            aria-label={`Notifikasi${unread > 0 ? `, ${unread} belum dibaca` : ""}`}
            aria-expanded={notificationsOpen}
            aria-haspopup="dialog"
            data-testid="button-notifications"
          >
            <Bell size={16} aria-hidden="true" />
            {unread > 0 && (
              <span
                className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 flex items-center justify-center bg-rose-500 text-white text-[9px] font-bold rounded-full ring-2 ring-background"
                data-testid="status-notifications-unread"
              >
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </button>

          <AnimatePresence>
            {notificationsOpen && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.16 }}
                role="dialog"
                aria-label="Notifikasi"
                className="absolute right-0 top-full mt-2 z-50 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border/70 bg-card shadow-2xl"
                data-testid="dialog-notifications"
              >
                <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
                  <div>
                    <p className="text-sm font-bold text-foreground">Notifikasi</p>
                    <p className="mt-0.5 text-[10px] text-muted-foreground">
                      Pengingat peminjaman yang perlu ditindaklanjuti
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void refetchNotifications()}
                    disabled={notificationsLoading}
                    className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
                    aria-label="Segarkan notifikasi"
                    title="Segarkan"
                    data-testid="button-refresh-notifications"
                  >
                    <RefreshCw size={14} className={notificationsLoading ? "animate-spin" : ""} aria-hidden="true" />
                  </button>
                </div>

                <div className="max-h-[min(360px,60vh)] overflow-y-auto p-2">
                  {notificationsLoading && unread === 0 ? (
                    <div
                      className="flex items-center justify-center gap-2 px-3 py-8 text-xs text-muted-foreground"
                      data-testid="status-notifications-loading"
                    >
                      <RefreshCw size={14} className="animate-spin" aria-hidden="true" />
                      Memuat notifikasi…
                    </div>
                  ) : notificationsError ? (
                    <div className="px-3 py-8 text-center" data-testid="status-notifications-error">
                      <AlertTriangle size={18} className="mx-auto mb-2 text-amber-500" aria-hidden="true" />
                      <p className="text-xs font-semibold text-foreground">Notifikasi belum dapat dimuat</p>
                      <p className="mt-1 text-[10px] text-muted-foreground">Coba segarkan kembali.</p>
                    </div>
                  ) : notifications?.length ? (
                    notifications.map(notification => {
                      const isOverdue = notification.type === "overdue";
                      return (
                        <Link
                          key={notification.id}
                          href="/borrowings"
                          onClick={() => setNotificationsOpen(false)}
                          className="flex items-start gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-muted"
                          data-testid={`link-notification-${notification.id}`}
                        >
                          <span className={cn(
                            "mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl",
                            isOverdue ? "bg-rose-500/12 text-rose-500" : "bg-amber-500/12 text-amber-500",
                          )}>
                            {isOverdue ? (
                              <AlertTriangle size={15} aria-hidden="true" />
                            ) : (
                              <Clock3 size={15} aria-hidden="true" />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-xs font-semibold text-foreground">{notification.title}</span>
                            <span className="mt-0.5 block text-[11px] leading-relaxed text-muted-foreground">
                              {notification.message}
                            </span>
                          </span>
                          <ArrowRight size={13} className="mt-1 flex-shrink-0 text-muted-foreground/60" aria-hidden="true" />
                        </Link>
                      );
                    })
                  ) : (
                    <div className="px-3 py-8 text-center" data-testid="status-notifications-empty">
                      <Bell size={20} className="mx-auto mb-2 text-emerald-500/70" aria-hidden="true" />
                      <p className="text-xs font-semibold text-foreground">Tidak ada notifikasi</p>
                      <p className="mt-1 text-[10px] text-muted-foreground">Semua peminjaman masih aman.</p>
                    </div>
                  )}
                </div>

                <div className="border-t border-border/60 px-4 py-2.5">
                  <Link
                    href="/borrowings"
                    onClick={() => setNotificationsOpen(false)}
                    className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-primary transition-colors hover:text-primary/80"
                    data-testid="link-notifications-borrowings"
                  >
                    Buka semua peminjaman
                    <ArrowRight size={12} aria-hidden="true" />
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
           className="p-2 rounded-md hover:bg-accent transition-colors text-foreground/70 hover:text-foreground"
          title={theme === "dark" ? "Mode Terang" : "Mode Gelap"}
        >
          {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        {/* Separator */}
        <div className="w-px h-6 bg-border/60 mx-1 hidden md:block" />

        {/* User avatar */}
        <div className="flex items-center gap-2 pl-1 cursor-default">
          <div className="w-8 h-8 rounded-xl bg-primary/15 flex items-center justify-center flex-shrink-0">
            <User size={14} className="text-primary" />
          </div>
          <div className="hidden md:block min-w-0">
            <p className="text-[12px] font-semibold text-foreground leading-tight truncate max-w-[100px]">
              {user?.name ?? "Admin"}
            </p>
            <p className="text-[10px] text-muted-foreground capitalize leading-tight">
              {user?.role ?? "Administrator"}
            </p>
          </div>
          <ChevronDown size={12} className="text-muted-foreground hidden md:block" />
        </div>
      </div>
    </header>
    <Dialog
      open={searchOpen}
      onOpenChange={open => {
        setSearchOpen(open);
        if (!open) {
          setSearchTerm("");
          setDebouncedSearch("");
        }
      }}
    >
      <DialogContent className="w-[calc(100vw-1.5rem)] max-w-2xl gap-0 overflow-hidden rounded-2xl border-border/80 bg-card p-0 shadow-2xl">
        <DialogHeader className="border-b border-border/70 bg-muted/20 px-5 py-4 pr-14 text-left sm:px-6 sm:py-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-primary">Pencarian global</p>
          <DialogTitle className="mt-1 text-lg font-bold tracking-tight text-foreground">
            Temukan data perpustakaan
          </DialogTitle>
          <DialogDescription className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Cari buku lewat judul, penulis, atau ISBN; anggota lewat nama atau nomor; dan kategori.
          </DialogDescription>
        </DialogHeader>
        <Command
          shouldFilter={false}
          className="rounded-none bg-transparent [&_[cmdk-input-wrapper]]:border-b-0"
        >
          <div className="mx-4 mt-4 flex h-12 items-center rounded-xl border border-border bg-background/80 px-1 transition-colors focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/10 sm:mx-5">
            <CommandInput
              autoFocus
              value={searchTerm}
              onValueChange={value => setSearchTerm(value.slice(0, 80))}
              placeholder="Ketik nama, judul, ISBN, atau NIS/NISN..."
              aria-label="Cari buku, anggota, atau kategori"
              data-testid="input-global-search"
              className="h-11 text-sm placeholder:text-muted-foreground/70"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                aria-label="Hapus kata pencarian"
                className="mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
          <CommandList className="max-h-[min(60vh,28rem)] px-3 py-3">
            {normalizedSearch.length < 2 ? (
              <div className="flex flex-col items-center px-4 py-9 text-center">
                <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Search size={17} aria-hidden="true" />
                </span>
                <p className="text-sm font-semibold text-foreground">Mulai dengan mengetik</p>
                <p className="mt-1 text-xs text-muted-foreground">Masukkan minimal 2 karakter untuk mencari.</p>
              </div>
            ) : waitingForSearch || searchLoading ? (
              <div className="flex items-center justify-center gap-2 px-4 py-9 text-sm text-muted-foreground" role="status">
                <RefreshCw size={14} className="animate-spin" aria-hidden="true" />
                Mencari di buku, anggota, dan kategori...
              </div>
            ) : searchFailed ? (
              <div className="px-4 py-8 text-center" role="alert">
                <span className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600">
                  <AlertTriangle size={17} aria-hidden="true" />
                </span>
                <p className="text-sm font-semibold text-foreground">Pencarian belum dapat dimuat</p>
                <p className="mt-1 text-xs text-muted-foreground">Periksa koneksi lalu coba lagi.</p>
                <button
                  type="button"
                  onClick={() => void refetchSearch()}
                  className="mt-3 rounded-lg px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  Coba lagi
                </button>
              </div>
            ) : !searchResults || (
              searchResults.books.length === 0
              && searchResults.members.length === 0
              && searchResults.categories.length === 0
            ) ? (
              <CommandEmpty className="px-4 py-8 text-sm text-muted-foreground">
                Tidak ada hasil untuk “{normalizedSearch}”.
              </CommandEmpty>
            ) : (
              <>
                {searchResults.books.length > 0 && (
                  <CommandGroup
                    heading="Buku"
                    className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.14em]"
                  >
                    {searchResults.books.map(book => (
                      <CommandItem
                        key={`book-${book.id}`}
                        value={`book-${book.id}`}
                        onSelect={() => openSearchResult("/books", book.title)}
                        className="group min-h-14 gap-3 rounded-xl px-3 py-2.5 transition-colors data-[selected=true]:bg-primary/8"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-data-[selected=true]:bg-primary/15">
                          <BookOpen size={16} aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{book.title}</span>
                          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                            {book.author}{book.isbn ? ` · ISBN ${book.isbn}` : ""}
                          </span>
                        </span>
                        <ArrowRight size={14} className="shrink-0 text-muted-foreground/50 transition-transform group-data-[selected=true]:translate-x-0.5 group-data-[selected=true]:text-primary" aria-hidden="true" />
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
                {searchResults.members.length > 0 && (
                  <CommandGroup
                    heading="Anggota"
                    className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.14em]"
                  >
                    {searchResults.members.map(member => (
                      <CommandItem
                        key={`member-${member.id}`}
                        value={`member-${member.id}`}
                        onSelect={() => openSearchResult("/members", member.name)}
                        className="group min-h-14 gap-3 rounded-xl px-3 py-2.5 transition-colors data-[selected=true]:bg-primary/8"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 transition-colors dark:text-emerald-400 group-data-[selected=true]:bg-emerald-500/15">
                          <Users size={16} aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{member.name}</span>
                          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                            {member.memberNumber}{member.className ? ` · ${member.className}` : ""}
                          </span>
                        </span>
                        <ArrowRight size={14} className="shrink-0 text-muted-foreground/50 transition-transform group-data-[selected=true]:translate-x-0.5 group-data-[selected=true]:text-primary" aria-hidden="true" />
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
                {searchResults.categories.length > 0 && (
                  <CommandGroup
                    heading="Kategori"
                    className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.14em]"
                  >
                    {searchResults.categories.map(category => (
                      <CommandItem
                        key={`category-${category.id}`}
                        value={`category-${category.id}`}
                        onSelect={() => openSearchResult("/categories", category.name)}
                        className="group min-h-14 gap-3 rounded-xl px-3 py-2.5 transition-colors data-[selected=true]:bg-primary/8"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-700 transition-colors dark:text-amber-400 group-data-[selected=true]:bg-amber-500/15">
                          <FolderOpen size={16} aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1 truncate font-semibold">{category.name}</span>
                        <ArrowRight size={14} className="shrink-0 text-muted-foreground/50 transition-transform group-data-[selected=true]:translate-x-0.5 group-data-[selected=true]:text-primary" aria-hidden="true" />
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
              </>
            )}
          </CommandList>
          <div className="flex items-center justify-between gap-3 border-t border-border/70 bg-muted/10 px-4 py-3 text-[10px] text-muted-foreground sm:px-5">
            <span>Hasil buku, anggota, dan kategori</span>
            <span className="shrink-0">
              <kbd className="rounded border border-border bg-background px-1.5 py-0.5 font-mono">↑</kbd>{" "}
              <kbd className="rounded border border-border bg-background px-1.5 py-0.5 font-mono">↓</kbd>
              <span className="mx-1">pilih</span>
              <kbd className="rounded border border-border bg-background px-1.5 py-0.5 font-mono">Enter</kbd>
              <span className="mx-1">buka</span>
              <kbd className="rounded border border-border bg-background px-1.5 py-0.5 font-mono">Esc</kbd>
              <span className="ml-1">tutup</span>
            </span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
    </>
  );
}

const mobilePrimaryRoutes = ["/dashboard", "/books", "/borrowings", "/members"];

/** Floating liquid-glass tab bar, iOS 26 style. */
function MobileBottomNav({ onMenuClick }: { onMenuClick: () => void }) {
  const [location] = useLocation();
  const navSections = useNavSections();
  const allItems = navSections.flatMap(section => section.items);
  const primaryItems = mobilePrimaryRoutes
    .map(route => allItems.find(item => item.to === route))
    .filter((item): item is NavItem => Boolean(item));

  return (
    <nav
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-4 md:hidden"
      style={{ paddingBottom: "max(env(safe-area-inset-bottom), 12px)" }}
      aria-label="Navigasi utama"
      data-testid="nav-mobile-bottom"
    >
      <div className="liquid-glass pointer-events-auto mx-auto flex h-[62px] max-w-md items-center gap-1 rounded-full px-1.5">
        {primaryItems.map(item => {
          const Icon = item.icon;
          const active = location === item.to || location.startsWith(item.to + "/");
          return (
            <Link
              key={item.to}
              href={item.to}
              onClick={() => !active && feedback("select")}
              className={cn(
                "relative flex h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[10px] font-semibold transition-colors",
                active ? "text-primary" : "text-foreground/70",
              )}
              aria-current={active ? "page" : undefined}
              data-testid={`link-mobile-${item.to.slice(1)}`}
            >
              {active && (
                <motion.span
                  layoutId="tab-pill"
                  className="absolute inset-0 rounded-full bg-foreground/[0.07]"
                  transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  aria-hidden="true"
                />
              )}
              <Icon size={20} strokeWidth={active ? 2.2 : 1.8} className="relative" aria-hidden="true" />
              <span className="relative max-w-full truncate">{item.label}</span>
              {item.badge ? (
                <span className="absolute right-1/2 top-1 min-w-4 translate-x-[150%] rounded-full bg-[#ff3b30] px-1 text-[9px] font-bold leading-4 text-white">
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => {
            feedback("tap");
            onMenuClick();
          }}
          className="relative flex h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[10px] font-semibold text-foreground/70"
          aria-label="Buka menu lainnya"
          data-testid="button-mobile-menu"
        >
          <MoreHorizontal size={20} aria-hidden="true" />
          <span>Menu</span>
        </button>
      </div>
    </nav>
  );
}

/** Glass bottom sheet with a grabber; drag down (or tap outside) to close. */
function MobileMenuSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [location] = useLocation();
  const navSections = useNavSections();
  const logout = useLogout();
  const user = getUser();
  const reduced = useReducedMotion();
  const dragControls = useDragControls();

  function handleLogout() {
    logout.mutate(undefined, {
      onSuccess: () => { window.location.href = "/"; },
    });
  }

  function handleDragEnd(_: unknown, info: PanInfo) {
    if (info.offset.y > 110 || info.velocity.y > 600) onClose();
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/25 md:hidden"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.section
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 38 }}
            drag={reduced ? false : "y"}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.7 }}
            onDragEnd={handleDragEnd}
            className="liquid-glass liquid-glass-strong fixed inset-x-2 bottom-2 z-50 max-h-[82vh] overflow-y-auto overscroll-contain rounded-[32px] md:hidden"
            style={{ marginBottom: "env(safe-area-inset-bottom)" }}
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi"
            data-testid="sheet-mobile-menu"
          >
            <div className="mx-auto w-full max-w-lg px-5 pb-6">
              {/* Drag handle area: pull down here to dismiss. */}
              <div className="touch-none cursor-grab pt-2.5 active:cursor-grabbing" onPointerDown={(e) => dragControls.start(e)}>
              <div className="mx-auto mb-4 h-[5px] w-9 rounded-full bg-foreground/20" aria-hidden="true" />
              <div className="mb-5 flex items-center justify-between gap-4">
                <h2 className="text-[20px] font-bold tracking-[-0.02em] text-foreground">Menu</h2>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-foreground/[0.07] text-foreground/60"
                  aria-label="Tutup menu"
                  data-testid="button-close-mobile-menu"
                >
                  <X size={16} strokeWidth={2.4} />
                </button>
              </div>
              </div>

              <div className="overflow-hidden rounded-[18px] bg-card/80">
                {navSections.flatMap(section => section.items).map((item, i) => {
                  const Icon = item.icon;
                  const active = location === item.to || location.startsWith(item.to + "/");
                  return (
                    <Link
                      key={item.to}
                      href={item.to}
                      onClick={() => {
                        feedback("select");
                        onClose();
                      }}
                      className={cn(
                        "flex items-center gap-3 px-4 py-3 text-[15px] transition-colors active:bg-foreground/[0.06]",
                        i > 0 && "border-t border-border/60",
                        active ? "font-semibold text-primary" : "text-foreground",
                      )}
                      aria-current={active ? "page" : undefined}
                      data-testid={`link-mobile-menu-${item.to.slice(1)}`}
                    >
                      <span className={cn("flex h-7 w-7 items-center justify-center rounded-[8px]", active ? "bg-primary text-white" : "bg-foreground/[0.07] text-foreground/70")}>
                        <Icon size={15} aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {item.badge ? (
                        <span className="rounded-full bg-[#ff3b30] px-1.5 text-[11px] leading-5 text-white">{item.badge}</span>
                      ) : (
                        <ChevronRight size={16} className="text-foreground/25" aria-hidden="true" />
                      )}
                    </Link>
                  );
                })}
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-[18px] bg-card/80 p-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/12">
                  <User size={17} className="text-primary" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold text-foreground">{user?.name ?? "Admin"}</p>
                  <p className="truncate text-[13px] capitalize text-muted-foreground">{user?.role ?? "Administrator"}</p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-full px-3 py-2 text-[15px] font-medium text-[#ff3b30] active:bg-[#ff3b30]/10"
                  aria-label="Keluar dari akun"
                  data-testid="button-logout-mobile-menu"
                >
                  Keluar
                </button>
              </div>
            </div>
          </motion.section>
        </>
      )}
    </AnimatePresence>
  );
}

export default function Layout({ children }: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [location] = useLocation();
  const reduced = useReducedMotion();

  useEffect(() => { setMobileMenuOpen(false); }, [location]);

  return (
    <div className="vireon-workspace min-h-screen bg-background flex">
      {/* Desktop sidebar: floating glass panel */}
      <aside className="liquid-glass hidden md:flex flex-col w-60 fixed left-3 top-3 bottom-3 z-30 overflow-hidden rounded-[26px]">
        <Sidebar />
      </aside>

      {/* Main area */}
      <main className="min-w-0 flex-1 md:ml-[16.25rem] min-h-screen flex flex-col">
        <Header />

        {/* iOS-style push: the new page slides in, the old one eases away. */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={location}
            initial={reduced ? { opacity: 0 } : { opacity: 0, x: 28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduced ? { opacity: 0, transition: { duration: 0.08 } } : { opacity: 0, x: -12, transition: { duration: 0.1 } }}
            transition={
              reduced
                ? { duration: 0.12 }
                : { x: { type: "spring", stiffness: 520, damping: 44 }, opacity: { duration: 0.14 } }
            }
            className="min-w-0 flex-1 p-4 pb-28 md:px-8 md:py-7"
          >
            {/* Pages load as separate chunks; keep the shell on screen meanwhile. */}
            <Suspense
              fallback={
                <div className="grid min-h-[50vh] place-items-center" role="status" aria-label="Memuat halaman">
                  <ActivityIndicator />
                </div>
              }
            >
              {children}
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </main>
      <MobileBottomNav onMenuClick={() => setMobileMenuOpen(true)} />
      <MobileMenuSheet open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
    </div>
  );
}
