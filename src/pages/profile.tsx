import { useState, type FormEvent } from "react";
import { Check, Eye, EyeOff, KeyRound, Loader2, LockKeyhole, RefreshCw, Shield, UserRound } from "lucide-react";
import { toast } from "sonner";
import { useGetMe, useChangePassword } from "@/hooks/api";
import { cn } from "@/lib/utils";
import { AppPreferences } from "@/components/app-preferences";

export default function ProfilePage() {
  const { data: me, isLoading, isError, refetch } = useGetMe();
  const changePassword = useChangePassword();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  function handleChangePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);
    if (newPassword.length < 6) {
      const message = "Password baru harus terdiri dari minimal 6 karakter.";
      setFeedback({ type: "error", message });
      toast.error(message);
      return;
    }
    if (newPassword !== confirmPassword) {
      const message = "Konfirmasi password tidak cocok.";
      setFeedback({ type: "error", message });
      toast.error(message);
      return;
    }

    changePassword.mutate({ newPassword }, {
      onSuccess: () => {
        const message = "Password berhasil diperbarui.";
        setFeedback({ type: "success", message });
        toast.success(message);
        setNewPassword("");
        setConfirmPassword("");
        setShowNew(false);
        setShowConfirm(false);
      },
      onError: (error: unknown) => {
        const message = error instanceof Error ? error.message : "Password tidak dapat diperbarui. Coba lagi.";
        setFeedback({ type: "error", message });
        toast.error(message);
      },
    });
  }

  const roleLabel = me?.role === "admin" ? "Admin" : "Pustakawan";
  const initials = me?.name?.trim().charAt(0).toLocaleUpperCase() || "?";
  const passwordsMatch = confirmPassword.length > 0 && newPassword === confirmPassword;
  const passwordsMismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;

  return (
    <div className="app-page page-enter w-full">
      <div className="mb-7 flex flex-col gap-2 border-b border-border/70 pb-6 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="vireon-page-kicker mb-2">Ruang kerja · Akun</p>
          <h1 className="vireon-page-title">Profil akun</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
            Informasi akun dan pengaturan kata sandi Anda.
          </p>
        </div>
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-card px-3 py-2 text-xs font-medium text-muted-foreground">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
          Detail akun
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-5 lg:grid-cols-12" aria-label="Memuat profil" role="status">
          <div className="min-h-[360px] animate-pulse rounded-xl border border-border bg-card p-6 lg:col-span-5">
            <div className="h-3 w-28 rounded bg-muted" />
            <div className="mt-7 flex items-center gap-4">
              <div className="h-16 w-16 rounded-xl bg-muted" />
              <div className="space-y-2">
                <div className="h-5 w-36 rounded bg-muted" />
                <div className="h-3 w-48 max-w-full rounded bg-muted" />
              </div>
            </div>
            <div className="mt-9 space-y-6">
              <div className="h-10 rounded bg-muted/70" />
              <div className="h-10 rounded bg-muted/70" />
              <div className="h-10 rounded bg-muted/70" />
              <div className="h-10 rounded bg-muted/70" />
            </div>
          </div>
          <div className="min-h-[360px] animate-pulse rounded-xl border border-border bg-card p-6 lg:col-span-7">
            <div className="h-4 w-40 rounded bg-muted" />
            <div className="mt-3 h-3 w-64 max-w-full rounded bg-muted/80" />
            <div className="mt-9 space-y-5">
              <div className="h-12 rounded bg-muted/70" />
              <div className="h-12 rounded bg-muted/70" />
              <div className="h-11 rounded bg-muted/70" />
            </div>
          </div>
        </div>
      ) : isError || !me ? (
        <section className="rounded-xl border border-border bg-card px-6 py-12 text-center shadow-card" aria-labelledby="profile-load-error">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <UserRound size={21} aria-hidden="true" />
          </div>
          <h2 id="profile-load-error" className="mt-4 font-heading text-base font-semibold text-foreground">
            Profil belum dapat dimuat
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
            Periksa koneksi Anda, lalu coba muat ulang informasi akun.
          </p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <RefreshCw size={14} aria-hidden="true" />
            Coba lagi
          </button>
        </section>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-12">
          <section className="overflow-hidden rounded-xl border border-border bg-card shadow-card lg:col-span-5" aria-labelledby="account-heading">
            <div className="relative border-b border-border bg-primary/[0.045] px-5 py-6 sm:px-7 sm:py-7">
              <div className="absolute inset-y-0 right-0 w-1/3 opacity-40" aria-hidden="true">
                <div className="h-full w-full bg-[radial-gradient(ellipse_at_top_right,hsl(var(--primary)/.13),transparent_70%)]" />
              </div>
              <p className="vireon-page-kicker relative">Ringkasan akun</p>
              <div className="relative mt-6 flex items-center gap-4">
                <div className="flex h-[4.25rem] w-[4.25rem] shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-2xl font-semibold text-primary">
                  <span aria-hidden="true">{initials}</span>
                </div>
                <div className="min-w-0">
                  <h2 id="account-heading" className="truncate font-heading text-xl font-semibold text-foreground">
                    {me.name || "—"}
                  </h2>
                  <p className="mt-1 break-all text-sm text-muted-foreground">{me.email || "—"}</p>
                  <span className={cn(
                    "mt-3 inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold",
                    me.role === "admin"
                      ? "border-primary/20 bg-primary/10 text-primary"
                      : "border-border bg-background/70 text-muted-foreground"
                  )}>
                    <Shield size={12} aria-hidden="true" />
                    {roleLabel}
                  </span>
                </div>
              </div>
            </div>

            <dl className="divide-y divide-border/70 px-5 sm:px-7">
              {[
                { label: "Nama", value: me.name },
                { label: "Email", value: me.email },
                { label: "Username", value: me.username },
                { label: "Peran", value: roleLabel },
              ].map((row) => (
                <div key={row.label} className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-3 py-4">
                  <dt className="text-xs font-medium text-muted-foreground">{row.label}</dt>
                  <dd className="break-all text-right text-sm font-medium text-foreground">{row.value || "—"}</dd>
                </div>
              ))}
            </dl>
            <div className="mx-5 mb-5 flex items-start gap-3 rounded-lg bg-muted/55 px-4 py-3.5 sm:mx-7 sm:mb-7">
              <UserRound className="mt-0.5 shrink-0 text-muted-foreground" size={15} aria-hidden="true" />
              <p className="text-xs leading-5 text-muted-foreground">
                Informasi akun ini digunakan untuk mengenali profil Anda di ruang kerja Vireon.
              </p>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card shadow-card lg:col-span-7" aria-labelledby="password-heading">
            <div className="border-b border-border px-5 py-5 sm:px-7 sm:py-6">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <KeyRound size={18} aria-hidden="true" />
                </div>
                <div>
                  <h2 id="password-heading" className="font-heading text-lg font-semibold text-foreground">
                    Ubah password
                  </h2>
                  <p className="mt-1 text-sm leading-5 text-muted-foreground">
                    Atur password baru untuk akun Anda.
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleChangePassword} noValidate className="space-y-5 px-5 py-5 sm:px-7 sm:py-6">
              <div>
                <label htmlFor="new-password" className="mb-2 block text-sm font-semibold text-foreground">
                  Password baru <span className="text-primary" aria-hidden="true">*</span>
                </label>
                <div className="relative">
                  <input
                    id="new-password"
                    type={showNew ? "text" : "password"}
                    value={newPassword}
                    onChange={(event) => { setNewPassword(event.target.value); setFeedback(null); }}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    aria-describedby="password-guidance"
                    aria-invalid={newPassword.length > 0 && newPassword.length < 6}
                    disabled={changePassword.isPending}
                    className="h-11 w-full rounded-md border border-border bg-background px-3.5 pr-12 text-sm text-foreground placeholder:text-muted-foreground/70 transition-colors focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((visible) => !visible)}
                    aria-label={showNew ? "Sembunyikan password baru" : "Tampilkan password baru"}
                    aria-pressed={showNew}
                    className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground"
                  >
                    {showNew ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                  </button>
                </div>
                <p id="password-guidance" className="mt-2 text-xs leading-5 text-muted-foreground">
                  Gunakan minimal 6 karakter.
                </p>
              </div>

              <div>
                <label htmlFor="confirm-password" className="mb-2 block text-sm font-semibold text-foreground">
                  Konfirmasi password <span className="text-primary" aria-hidden="true">*</span>
                </label>
                <div className="relative">
                  <input
                    id="confirm-password"
                    type={showConfirm ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(event) => { setConfirmPassword(event.target.value); setFeedback(null); }}
                    required
                    autoComplete="new-password"
                    aria-describedby={passwordsMismatch ? "password-mismatch" : passwordsMatch && newPassword.length >= 6 ? "password-match" : undefined}
                    aria-invalid={passwordsMismatch}
                    disabled={changePassword.isPending}
                    className="h-11 w-full rounded-md border border-border bg-background px-3.5 pr-12 text-sm text-foreground placeholder:text-muted-foreground/70 transition-colors focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((visible) => !visible)}
                    aria-label={showConfirm ? "Sembunyikan konfirmasi password" : "Tampilkan konfirmasi password"}
                    aria-pressed={showConfirm}
                    className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground"
                  >
                    {showConfirm ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                  </button>
                </div>
                {passwordsMismatch && (
                  <p id="password-mismatch" className="mt-2 text-xs font-medium text-destructive" role="status">
                    Password belum cocok.
                  </p>
                )}
                {passwordsMatch && newPassword.length >= 6 && (
                  <p id="password-match" className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-primary" role="status">
                    <Check size={13} aria-hidden="true" />
                    Password cocok.
                  </p>
                )}
              </div>

              {feedback && (
                <div
                  className={cn(
                    "rounded-md border px-3.5 py-3 text-sm leading-5",
                    feedback.type === "success"
                      ? "border-primary/20 bg-primary/5 text-foreground"
                      : "border-destructive/25 bg-destructive/5 text-destructive"
                  )}
                  role={feedback.type === "error" ? "alert" : "status"}
                  aria-live={feedback.type === "error" ? "assertive" : "polite"}
                >
                  {feedback.message}
                </div>
              )}

              <div className="border-t border-border/70 pt-5">
                <button
                  type="submit"
                  disabled={changePassword.isPending}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-65 sm:w-auto sm:min-w-48"
                >
                  {changePassword.isPending ? (
                    <>
                      <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                      Menyimpan password…
                    </>
                  ) : (
                    <>
                      <LockKeyhole size={15} aria-hidden="true" />
                      Simpan password baru
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
      <AppPreferences />
    </div>
  );
}
