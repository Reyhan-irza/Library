import { useEffect, useState } from "react";
import { Route, Switch, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@/components/theme-provider";
import Layout from "@/components/layout";
import { isAuthenticated, initAuth } from "@/lib/auth";
import { supabase, supabaseConfigured } from "@/lib/supabase";
import { AnimatePresence } from "framer-motion";
import { isNativeApp } from "@/lib/native";
import { LaunchScreen, MissingConfigScreen } from "@/components/launch-screen";
import { AppToaster } from "@/components/app-toaster";

import LandingPage from "@/pages/landing";
import LoginPage from "@/pages/login";
import DashboardPage from "@/pages/dashboard";
import BooksPage from "@/pages/books";
import BorrowingsPage from "@/pages/borrowings";
import MembersPage from "@/pages/members";
import CategoriesPage from "@/pages/categories";
import RacksPage from "@/pages/racks";
import StaffPage from "@/pages/staff";
import FavoritesPage from "@/pages/favorites";
import ProfilePage from "@/pages/profile";
import ReportsPage from "@/pages/reports";
import CatalogPage from "@/pages/catalog";
import RequestStatusPage from "@/pages/request-status";
import DownloadPage from "@/pages/download";
import { NativeGuestShell } from "@/components/guest-tab-bar";
import NotFoundPage from "@/pages/not-found";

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
    const minimum = new Promise((resolve) => window.setTimeout(resolve, isNativeApp ? 700 : 0));
    void Promise.all([initAuth(), minimum]).finally(() => setReady(true));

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
          <AppRoutes />
          <AppToaster />
        </QueryClientProvider>
      )}
    </ThemeProvider>
  );
}
