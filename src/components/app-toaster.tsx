import { useEffect } from "react";
import { Toaster, toast } from "sonner";
import { useTheme } from "@/components/theme-provider";
import { feedback, preloadSounds } from "@/lib/feedback";

let wired = false;

/**
 * Plays the success/error sound + haptic for every toast in the app without
 * touching each page: wrap sonner's helpers once.
 */
function wireToastFeedback() {
  if (wired) return;
  wired = true;
  preloadSounds();
  const success = toast.success;
  const error = toast.error;
  toast.success = ((...args: Parameters<typeof success>) => {
    feedback("success");
    return success(...args);
  }) as typeof toast.success;
  toast.error = ((...args: Parameters<typeof error>) => {
    feedback("error");
    return error(...args);
  }) as typeof toast.error;
}

/** Notification banners styled as iOS liquid-glass pills at the top. */
export function AppToaster() {
  const { theme } = useTheme();
  useEffect(wireToastFeedback, []);

  return (
    <Toaster
      theme={theme}
      position="top-center"
      offset={14}
      gap={8}
      toastOptions={{
        classNames: {
          toast:
            "liquid-glass !rounded-[22px] !border-0 !px-4 !py-3 !text-[14px] !text-foreground !font-[inherit]",
          description: "!text-muted-foreground !text-[13px]",
          success: "[&_[data-icon]]:!text-[#0a8a63] dark:[&_[data-icon]]:!text-[#30d158]",
          error: "[&_[data-icon]]:!text-[#ff3b30]",
        },
      }}
    />
  );
}
