import { t } from "./plus/i18n";
import { initialLanguage } from "./standard";
import { Component, type ErrorInfo, type ReactNode } from "react";

declare global {
  interface Window {
    GeoCameraStartup?: {
      ready: () => void;
      fail: (error: unknown) => void;
      update: () => void;
    };
  }
}
export function StartupRecovery() {
  const language = initialLanguage();
  const ar = language === "ar";
  return (
    <section
      dir={ar || language === "ur" ? "rtl" : "ltr"}
      lang={language}
      className="startup-recovery"
      role="alert"
    >
      <img src="/plus/splash.png" alt="MQSIO PLUS — GIS FIELD TOOLS" />
      <h1>
        {language === "en" || ar
          ? ar
            ? "تعذر تشغيل MQSIO"
            : "MQSIO could not start"
          : t(language, "Startup failed")}
      </h1>
      <p>
        {language === "en" || ar
          ? ar
            ? "لم تُحذف الصور أو مقاطع الفيديو أو الإعدادات."
            : "Your saved photos, videos and settings have not been cleared."
          : t(language, "Records preserved")}
      </p>
      <p>
        {language === "en" || ar
          ? ar
            ? "أعد التشغيل أو تحقق من التحديثات. احتفظ بملف المتصفح للوصول إلى سجلاتك."
            : "Retry startup, or check for an application update. Keep this browser profile to access its existing records."
          : t(language, "Retry")}
      </p>
      <button onClick={() => window.location.reload()}>
        {language === "en" || ar
          ? ar
            ? "إعادة التشغيل"
            : "Retry Startup"
          : t(language, "Retry")}
      </button>
      <button onClick={() => window.GeoCameraStartup?.update()}>
        {t(language, "Check for Update")}
      </button>
    </section>
  );
}
export class StartupBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    window.GeoCameraStartup?.ready();
    console.error("MQSIO render failed", error, info.componentStack);
  }
  render() {
    return this.state.failed ? <StartupRecovery /> : this.props.children;
  }
}
