import { lazy, Suspense, useEffect, useState } from "react";
import { Route, Switch, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@/components/theme-provider";
import { isAuthenticated, initAuth } from "@/lib/auth";
import { supabase, supabaseConfigured } from "@/lib/supabase";
import { AnimatePresence } from "framer-motion";
import { isNativeApp } from "@/lib/native";
import { LaunchScreen, MissingConfigScreen } from "@/components/launch-screen";
import { AppToaster } from "@/components/app-toaster";

import { NativeGuestShell } from "@/components/guest-tab-bar";
import { ActivityIndicator } from "@/components/launch-screen";

// Every page is its own chunk: the app only downloads and parses the screen
// it is showing (the Android app never needs the landing page or GSAP).
const LandingPage = lazy(() => import("@/pages/landing"));
const LoginPage = lazy(() => import("@/pages/login"));
const DashboardPage = lazy(() => import("@/pages/dashboard"));
const BooksPage = lazy(() => import("@/pages/books"));
const BorrowingsPage = lazy(() => import("@/pages/borrowings"));
const MembersPage = lazy(() => import("@/pages/members"));
const CategoriesPage = lazy(() => import("@/pages/categories"));
const RacksPage = lazy(() => import("@/pages/racks"));
const StaffPage = lazy(() => import("@/pages/staff"));
const FavoritesPage = lazy(() => import("@/pages/favorites"));
const ProfilePage = lazy(() => import("@/pages/profile"));
const ReportsPage = lazy(() => import("@/pages/reports"));
const CatalogPage = lazy(() => import("@/pages/catalog"));
const RequestStatusPage = lazy(() => import("@/pages/request-status"));
const DownloadPage = lazy(() => import("@/pages/download"));
const NotFoundPage = lazy(() => import("@/pages/not-found"));
const Layout = lazy(() => import("@/components/layout"));

/**
 * Start downloading the first screen while the launch screen is still up, so
 * the two overlap instead of running one after the other.
 */
function preloadFirstScreen() {
  if (isAuthenticated()) {
    void import("@/components/layout");
    void import("@/pages/dashboard");
  } else if (isNativeApp) {
    void import("@/pages/catalog");
  }
}

/** Warm the chunks the user is most likely to open next, when the CPU is idle. */
function prefetchLikelyPages() {
  const idle = (cb: () => void) => {
    if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(cb, { timeout: 3000 });
    else setTimeout(cb, 1500);
  };
  idle(() => {
    if (isAuthenticated()) {
      void import("@/components/layout");
      void import("@/pages/dashboard");
      void import("@/pages/books");
      void import("@/pages/borrowings");
      void import("@/pages/members");
    } else if (isNativeApp) {
      void import("@/pages/request-status");
      void import("@/pages/login");
    }
  });
}

function RouteFallback() {
  return (
    <div className="grid min-h-[60vh] place-items-center" role="status" aria-label="Memuat halaman">
      <ActivityIndicator />
    </div>
  );
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,
      retry: 1,
    },
  },
});

// ── Route guards ─────────────────────────────────────────────────────────────

/**
 * PrivateRoute: redirects to /login when not authenticated.
 * Wraps the component in the shared Layout (sidebar + bottom nav).
 */
function PrivateRoute({ component: Component }: { component: React.ComponentType }) {
  if (!isAuthenticated()) return <Redirect to="/login" />;
  return (
    <Layout>
      <Component />
    </Layout>
  );
}

/**
 * PublicRoute: redirects to /dashboard when already authenticated.
 * Used for /login and / so authenticated users are never shown the
 * public-facing pages — eliminates any "flash of login page".
 */
function PublicRoute({ component: Component }: { component: React.ComponentType }) {
  if (isAuthenticated()) return <Redirect to="/dashboard" />;
  return <Component />;
}

// ── Routes ───────────────────────────────────────────────────────────────────

function AppRoutes() {
  return (
    <Switch>
      {/* Public landing page — bypass if authenticated */}
      {/* The marketing pages are for the web; the app opens on the catalog. */}
      <Route path="/">
        {() => (isNativeApp && !isAuthenticated() ? <Redirect to="/catalog" /> : <PublicRoute component={LandingPage} />)}
      </Route>

      {/* Cache-busted public share URL for social previews */}
      <Route path="/share-v2">
        {() => <PublicRoute component={LandingPage} />}
      </Route>

      {/* Login — bypass if already authenticated */}
      <Route path="/login">
        {() => <NativeGuestShell><PublicRoute component={LoginPage} /></NativeGuestShell>}
      </Route>

      {/* Public catalog and request status — intentionally outside PrivateRoute */}
      <Route path="/catalog">
        {() => <NativeGuestShell><CatalogPage /></NativeGuestShell>}
      </Route>
      <Route path="/request-status">
        {() => <NativeGuestShell><RequestStatusPage /></NativeGuestShell>}
      </Route>
      <Route path="/download">
        {() => (isNativeApp ? <Redirect to="/catalog" /> : <DownloadPage />)}
      </Route>

      {/* Protected routes */}
      <Route path="/dashboard">
        {() => <PrivateRoute component={DashboardPage} />}
      </Route>
      <Route path="/books">
        {() => <PrivateRoute component={BooksPage} />}
      </Route>
      <Route path="/borrowings">
        {() => <PrivateRoute component={BorrowingsPage} />}
      </Route>
      <Route path="/members">
        {() => <PrivateRoute component={MembersPage} />}
      </Route>
      <Route path="/categories">
        {() => <PrivateRoute component={CategoriesPage} />}
      </Route>
      <Route path="/racks">
        {() => <PrivateRoute component={RacksPage} />}
      </Route>
      <Route path="/staff">
        {() => <PrivateRoute component={StaffPage} />}
      </Route>
      <Route path="/favorites">
        {() => <PrivateRoute component={FavoritesPage} />}
      </Route>
      <Route path="/profile">
        {() => <PrivateRoute component={ProfilePage} />}
      </Route>
      <Route path="/reports">
        {() => <PrivateRoute component={ReportsPage} />}
      </Route>
      <Route component={NotFoundPage} />
    </Switch>
  );
}

// ── App root ─────────────────────────────────────────────────────────────────

export default function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Sync Supabase session → localStorage, then mark as ready.
    // Nothing renders until this resolves — eliminates auth flicker.
    // In the Android app the launch screen stays briefly so it reads as
    // intentional; on the web it disappears as soon as auth is known.
    preloadFirstScreen();
    const minimum = new Promise((resolve) => window.setTimeout(resolve, isNativeApp ? 350 : 0));
    void Promise.all([initAuth(), minimum]).finally(() => {
      setReady(true);
      prefetchLikelyPages();
    });

    // Also react to live auth state changes (e.g. token expiry, signOut)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event: unknown, session: unknown) => {
        if (!session) {
          import("@/lib/auth").then(({ clearUser }) => clearUser());
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  // ── Full application ──────────────────────────────────────────────────────
  // An app build without Supabase credentials cannot do anything useful;
  // say so plainly instead of showing empty screens.
  if (isNativeApp && !supabaseConfigured) {
    return (
      <ThemeProvider>
        <MissingConfigScreen />
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider>
      <AnimatePresence>{!ready && <LaunchScreen key="launch" />}</AnimatePresence>
      {ready && (
        <QueryClientProvider client={queryClient}>
          <Suspense fallback={<RouteFallback />}>
            <AppRoutes />
          </Suspense>
          <AppToaster />
        </QueryClientProvider>
      )}
    </ThemeProvider>
  );
}
