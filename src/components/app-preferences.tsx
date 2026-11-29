import { useState } from "react";
import { Moon, Smartphone, Vibrate, Volume2 } from "lucide-react";
import { useTheme, type ThemePreference } from "@/components/theme-provider";
import { feedback, feedbackPrefs } from "@/lib/feedback";
import { isNativeApp } from "@/lib/native";

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: "system", label: "Otomatis" },
  { value: "light", label: "Terang" },
  { value: "dark", label: "Gelap" },
];

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className="ios-switch"
      onClick={() => onChange(!checked)}
    />
  );
}

function Row({ icon: Icon, tint, title, detail, children }: {
  icon: React.ElementType;
  tint: string;
  title: string;
  detail?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <span className={`flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[8px] text-white ${tint}`}>
        <Icon size={16} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] text-foreground">{title}</p>
        {detail && <p className="text-[13px] text-muted-foreground">{detail}</p>}
      </div>
      {children}
    </div>
  );
}

/** Appearance, sound and haptics preferences (iOS Settings style). */
export function AppPreferences() {
  const { preference, setTheme } = useTheme();
  const [sound, setSound] = useState(feedbackPrefs.sound);
  const [haptics, setHaptics] = useState(feedbackPrefs.haptics);

  return (
    <section className="mt-8" aria-labelledby="preferences-heading">
      <h2 id="preferences-heading" className="mb-2 px-4 text-[13px] font-normal uppercase tracking-[0.02em] text-muted-foreground">
        Tampilan &amp; umpan balik
      </h2>
      <div className="ios-group">
        <Row icon={Moon} tint="bg-[#5856d6]" title="Tampilan" detail="Otomatis mengikuti pengaturan perangkat">
          <div className="ios-segmented" role="group" aria-label="Pilih tampilan">
            {THEME_OPTIONS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={preference === value}
                onClick={() => {
                  setTheme(value);
                  feedback("select");
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </Row>
        <Row icon={Volume2} tint="bg-[#ff2d55]" title="Efek suara" detail="Bunyi pelan hanya saat aksi berhasil atau gagal. Mati secara default.">
          <Switch
            label="Efek suara"
            checked={sound}
            onChange={(value) => {
              feedbackPrefs.sound = value;
              setSound(value);
              if (value) feedback("success");
            }}
          />
        </Row>
        <Row
          icon={isNativeApp ? Vibrate : Smartphone}
          tint="bg-[#34c759]"
          title="Getar"
          detail={isNativeApp ? "Getaran halus saat berinteraksi" : "Aktif di aplikasi Android"}
        >
          <Switch
            label="Getar"
            checked={haptics}
            onChange={(value) => {
              feedbackPrefs.haptics = value;
              setHaptics(value);
              if (value) feedback("tap");
            }}
          />
        </Row>
      </div>
      <p className="mt-2 px-4 text-[13px] text-muted-foreground">
        Pengaturan ini tersimpan di perangkat ini saja.
      </p>
    </section>
  );
}
