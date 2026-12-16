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
  const ar = initialLanguage() === "ar";
  return (
    <section
      dir={ar ? "rtl" : "ltr"}
      lang={ar ? "ar" : "en"}
      className="startup-recovery"
      role="alert"
    >
      <img src="/mqsio-full-logo.png" alt="MQSIO — GIS FIELD TOOLS" />
      <h1>{ar ? "تعذر تشغيل MQSIO" : "MQSIO could not start"}</h1>
      <p>
        {ar
          ? "لم تُحذف الصور أو مقاطع الفيديو أو الإعدادات."
          : "Your saved photos, videos and settings have not been cleared."}
      </p>
      <p>
        {ar
          ? "أعد التشغيل أو تحقق من التحديثات. احتفظ بملف المتصفح للوصول إلى سجلاتك."
          : "Retry startup, or check for an application update. Keep this browser profile to access its existing records."}
      </p>
      <button onClick={() => window.location.reload()}>
        {ar ? "إعادة التشغيل" : "Retry Startup"}
      </button>
      <button onClick={() => window.GeoCameraStartup?.update()}>
        {ar ? "التحقق من تحديث" : "Check for Update"}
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
