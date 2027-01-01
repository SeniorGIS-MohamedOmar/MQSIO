import { useEffect, useRef, useState, type CSSProperties } from "react";
import JSZip from "jszip";
import { captureIdentifier, nextIdentifier } from "./identifiers";
import { usePlaceNames } from "./usePlaceNames";
import { matchingPlace } from "./places";
import { currentLocation, drawStamp, type StampMetadata } from "./media/stamp";
import {
  startStampedRecording,
  validateStampedVideo,
  type StampedRecording,
} from "./media/recording";
import { useGeolocation } from "./useGeolocation";
import InspectionSettings from "./inspection/InspectionSettings";
import InspectionExport from "./inspection/InspectionExport";
import { allRecords, saveCaptureRecord, removeRecord } from "./storage";
import {
  utm,
  localDay,
  filename,
  recordsCSV,
  type Location,
  type Settings,
  type RecordItem,
} from "./domain";
import {
  initialLanguage,
  savedLanguage,
  languageKey,
  calendarDate,
  clock,
  tasks,
  taskKey,
  taskLabel,
  readTask,
  type Language,
  type Task,
} from "./standard";
import { cameraFailure, localized, translatable } from "./messages";
const defaults: Settings = { project: "", stage: "", asset: "" };
function readSettings(): Settings {
  try {
    const saved = JSON.parse(
      localStorage.getItem("geocamera-settings") || "{}",
    );
    return {
      project: typeof saved?.project === "string" ? saved.project : "",
      stage: typeof saved?.stage === "string" ? saved.stage : "",
      asset: typeof saved?.asset === "string" ? saved.asset : "",
    };
  } catch {
    return { ...defaults };
  }
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
function Media({ item, ar }: { item: RecordItem; ar: boolean }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const u = URL.createObjectURL(item.blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [item.blob]);
  return item.kind === "photo" ? (
    <img
      src={url}
      alt={ar ? `لقطة ${item.project}` : `${item.project || "Field"} capture`}
    />
  ) : (
    <video src={url} controls playsInline preload="metadata" />
  );
}
function coordinates(location: Location | null, ar: boolean) {
  if (!location) return localized("Location unavailable", ar);
  try {
    const u = utm(location.latitude, location.longitude);
    return ar
      ? `UTM ${u.zone}${u.hemisphere} · X ${u.easting.toFixed(1)} · Y ${u.northing.toFixed(1)}`
      : `UTM ${u.zone}${u.hemisphere} · ${u.easting.toFixed(1)} E · ${u.northing.toFixed(1)} N`;
  } catch {
    return localized("Outside UTM coverage · WGS84 retained", ar);
  }
}
export default function App() {
  const [language, setLanguage] = useState(initialLanguage);
  const [confirmed, setConfirmed] = useState(() => !!savedLanguage());
  const [task, setTask] = useState(readTask);
  const ar = language === "ar";
  const validTask = !!taskLabel(task, ar);
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = ar ? "rtl" : "ltr";
  }, [language, ar]);
  function confirmLanguage(value: Language) {
    setLanguage(value);
    // Keep a message that can be shown in the new language; drop the others.
    setMessage((shown) => (translatable(shown) ? shown : ""));
    setConfirmed(true);
    try {
      localStorage.setItem(languageKey, value);
    } catch {
      setMessage(
        value === "ar"
          ? "تعذر حفظ اللغة. ستُستخدم لهذه الجلسة."
          : "Language applies to this session only. Storage unavailable.",
      );
    }
  }
  function chooseTask(next: Task) {
    setTask(next);
    try {
      localStorage.setItem(taskKey, JSON.stringify(next));
    } catch {
      setMessage(
        ar ? "تعذر حفظ اختيار المهمة." : "Task selection could not be saved.",
      );
    }
  }
  const [launchVisible, setLaunchVisible] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setLaunchVisible(false), 1200);
    return () => window.clearTimeout(timer);
  }, []);
  const [settings, setSettings] = useState<Settings>(readSettings);
  const latestSettings = useRef(settings);
  latestSettings.current = settings;
  const {
    location,
    gpsAt,
    gpsError,
    status: gpsStatus,
    retryGPS,
  } = useGeolocation(confirmed && !launchVisible);
  const places = usePlaceNames(
    currentLocation(location, gpsAt, gpsError),
    language,
  );
  const liveStamp = useRef({
    location,
    gpsAt,
    gpsError,
    settings,
    place: places.resolved,
    placesEnabled: places.enabled,
  });
  liveStamp.current = {
    location,
    gpsAt,
    gpsError,
    settings,
    place: places.resolved,
    placesEnabled: places.enabled,
  };
  const [videoWarning, setVideoWarning] = useState("");
  const [storageError, setStorageError] = useState("");
  useEffect(() => {
    if (!launchVisible) window.GeoCameraStartup?.ready();
  }, [launchVisible]);
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [tab, setTab] = useState<"camera" | "library">("camera");
  const [mode, setMode] = useState<"photo" | "video">("photo");
  const [camera, setCamera] = useState(false);
  // The frame takes the shape of the live picture, so it is full and shows all that is saved.
  const [frameRatio, setFrameRatio] = useState(0);
  const fitFrame = () => {
    const v = video.current;
    if (v?.videoWidth && v.videoHeight)
      setFrameRatio(v.videoWidth / v.videoHeight);
  };
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [day, setDay] = useState(localDay);
  const currentDay = useRef(day);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const recordingSession = useRef<StampedRecording | null>(null);
  const mounted = useRef(true);
  const busyRef = useRef(false);
  const notify = (e: unknown) => {
    console.warn(e); // Arabic shows a general message for unknown browser errors.
    setMessage(e instanceof Error ? e.message : String(e));
  };
  const refreshVersion = useRef(0);
  async function refresh() {
    const version = ++refreshVersion.current;
    try {
      const current = await allRecords();
      if (version !== refreshVersion.current) return;
      setRecords(current);
      setStorageError("");
    } catch (error) {
      if (version !== refreshVersion.current) return;
      setStorageError(
        error instanceof Error
          ? error.message
          : "Local records are temporarily unavailable. Existing data has not been deleted.",
      );
    }
  }
  useEffect(() => {
    mounted.current = true;
    refresh().catch(notify);
    const resume = () => {
      if (!document.hidden) void refresh();
    };
    document.addEventListener("visibilitychange", resume);
    return () => {
      document.removeEventListener("visibilitychange", resume);
      ++refreshVersion.current;
      mounted.current = false;
      recordingSession.current?.cancel();
      stream.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);
  function updateSettings(next: Settings) {
    latestSettings.current = next;
    setSettings(next);
    try {
      localStorage.setItem("geocamera-settings", JSON.stringify(next));
      return true;
    } catch {
      setMessage(
        "Project settings could not be saved. Existing saved settings have not been cleared.",
      );
      return false;
    }
  }
  useEffect(() => {
    if (video.current) video.current.srcObject = stream.current;
  }, [tab, camera]);
  function freshLocation() {
    return currentLocation(location, gpsAt, gpsError);
  }
  function frameMetadata(): StampMetadata {
    const current = liveStamp.current;
    const fix = currentLocation(
      current.location,
      current.gpsAt,
      current.gpsError,
    );
    return {
      ...current.settings,
      asset: captureIdentifier(current.settings.asset),
      location: fix,
      ...matchingPlace(fix, current.placesEnabled ? current.place : null),
    };
  }
  function base(
    kind: "photo" | "video",
    mime: string,
  ): Omit<RecordItem, "blob"> {
    const now = new Date();
    const snapshot = frameMetadata();
    return {
      ...snapshot,
      task: {
        name: task.name,
        custom: task.name === "Other" ? task.custom.trim() : "",
      },
      ...(snapshot.location
        ? {
            gpsEvidence: {
              source: "browser-geolocation" as const,
              fixedAt: new Date(liveStamp.current.gpsAt).toISOString(),
              manuallyEdited: false as const,
            },
          }
        : {}),
      country: snapshot.country || "Unavailable",
      city: snapshot.city || "Unavailable",
      area: snapshot.area || "Unavailable",
      stampVersion: 2,
      id: crypto.randomUUID(),
      kind,
      mime,
      createdAt: now.toISOString(),
      day: localDay(now),
    };
  }
  async function startCamera() {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      if (!navigator.mediaDevices?.getUserMedia)
        throw new Error("Camera requires HTTPS and a supported browser.");
      const s = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      if (!mounted.current) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = s;
      // An ended track leaves its last frame in the preview. Never offer it for capture.
      s.getVideoTracks().forEach((track) =>
        track.addEventListener("ended", () => {
          if (!mounted.current || stream.current !== s) return;
          stream.current = null;
          setCamera(false);
          setMessage(
            "The camera stopped. Enable the camera again to continue.",
          );
        }),
      );
      setCamera(true);
      setMessage("Camera ready. Video records without audio.");
    } catch (e) {
      notify(cameraFailure(e));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  async function persist(item: RecordItem, startingAsset: string) {
    await saveCaptureRecord(item);
    // Ask the browser not to evict local evidence under storage pressure. Refusal is harmless.
    void navigator.storage?.persist?.().catch(() => {});
    // Past midnight, keep showing today's records unless another date was chosen.
    if (item.day !== currentDay.current) {
      const previous = currentDay.current;
      currentDay.current = item.day;
      setDay((shown) => (shown === previous ? item.day : shown));
    }
    let nextSaved = true;
    // Never overwrite a starting ID manually edited while encoding/saving was in progress.
    if (
      latestSettings.current.asset === startingAsset &&
      startingAsset.trim()
    ) {
      nextSaved = updateSettings({
        ...latestSettings.current,
        asset: nextIdentifier(item.asset),
      });
    }
    await refresh();
    setMessage(
      ar
        ? `تم حفظ ${item.kind === "photo" ? "الصورة" : "الفيديو"} على الجهاز${item.location ? "" : " دون موقع حالي"}.${nextSaved ? "" : " تعذر حفظ معرّف الأصل التالي. راجعه قبل الالتقاط."}`
        : `${item.kind === "photo" ? "Photo" : "Video"} saved on this device${item.location ? "" : " · no current GPS fix"}.${nextSaved ? "" : " Next Asset ID could not be persisted; check it before the next capture."}`,
    );
  }
  async function capture() {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      const v = video.current;
      if (!v?.videoWidth) throw new Error("Wait for the camera image to load.");
      const track = stream.current?.getVideoTracks()[0];
      if (track?.readyState !== "live" || track.muted || v.paused) {
        if (v.paused) void v.play().catch(() => {});
        throw new Error(
          "The camera image is not live. No photo was saved. Wait for a moving image or reopen the camera.",
        );
      }
      const startingAsset = latestSettings.current.asset;
      const meta = base("photo", "image/jpeg");
      const canvas = document.createElement("canvas");
      canvas.width = v.videoWidth;
      canvas.height = v.videoHeight;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) throw new Error("Canvas is unavailable");
      ctx.drawImage(v, 0, 0);
      drawStamp(
        ctx,
        canvas.width,
        canvas.height,
        meta,
        new Date(meta.createdAt),
        ar,
      );
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("Photo encoding failed"))),
          "image/jpeg",
          0.92,
        ),
      );
      await persist({ ...meta, blob }, startingAsset);
    } catch (e) {
      notify(e);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  function toggleRecording() {
    if (recordingSession.current) {
      recordingSession.current.stop();
      return;
    }
    if (busyRef.current || busy) return;
    try {
      if (!stream.current || !video.current?.videoWidth)
        throw new Error("Start the camera first.");
      const startingAsset = latestSettings.current.asset;
      const meta = base("video", "");
      const session = startStampedRecording(
        video.current,
        stream.current,
        () => ({ ...frameMetadata(), asset: meta.asset }),
        () => {
          if (mounted.current) {
            setRecording(false);
            setBusy(true);
          }
        },
        ar,
      );
      recordingSession.current = session;
      busyRef.current = true;
      setVideoWarning("");
      setRecording(true);
      setMessage(
        "Recording stamped video without audio. Keep MQSIO in the foreground.",
      );
      void session.result
        .then(async (result) => {
          if (!mounted.current) return;
          const actualMime = await validateStampedVideo(result.blob);
          if (!mounted.current) return;
          await persist(
            {
              ...meta,
              mime: actualMime,
              blob: new Blob([result.blob], { type: actualMime }),
              videoStamped: true,
            },
            startingAsset,
          );
          if (result.reason)
            setMessage(result.reason + " The stamped clip was saved.");
        })
        .catch((error) => {
          if (mounted.current) {
            const text =
              error instanceof Error
                ? error.message
                : "Stamped-video recording failed. Use stamped photos instead.";
            setVideoWarning(text);
            notify(error);
          }
        })
        .finally(() => {
          if (recordingSession.current === session)
            recordingSession.current = null;
          busyRef.current = false;
          if (mounted.current) {
            setBusy(false);
            setRecording(false);
          }
        });
    } catch (error) {
      setVideoWarning(
        error instanceof Error
          ? error.message
          : "Stamped video is unavailable. Use stamped photos instead.",
      );
      notify(error);
    }
  }
  async function exportDay() {
    setBusy(true);
    try {
      const selected = records.filter((r) => r.day === day);
      if (!selected.length) throw new Error("No records for the selected day.");
      const zip = new JSZip();
      zip.file("records.csv", recordsCSV(selected));
      for (const r of selected) zip.file(`media/${filename(r)}`, r.blob);
      const blob = await zip.generateAsync({
        type: "blob",
        compression: "STORE",
      });
      download(blob, `MQSIO-${day}.zip`);
      setMessage(
        ar
          ? `تم تصدير ${selected.length} من السجلات مع الوسائط الأصلية.`
          : `Exported ${selected.length} records with their original media.`,
      );
    } catch (e) {
      notify(e);
    } finally {
      setBusy(false);
    }
  }
  async function shareLocation() {
    try {
      const p = freshLocation();
      if (!p) throw new Error("Wait for a current GPS fix before sharing.");
      const text = `${settings.project || "MQSIO"}${settings.asset ? " · " + settings.asset : ""}\nhttps://maps.google.com/?q=${p.latitude},${p.longitude}\n${ar ? "الدقة" : "Accuracy"} ±${p.accuracy.toFixed(0)} ${ar ? "م" : "m"}`;
      if (navigator.share)
        await navigator.share({
          title: ar ? "موقع MQSIO" : "MQSIO location",
          text,
        });
      else {
        await navigator.clipboard.writeText(text);
        setMessage("Location copied. Paste it into WhatsApp.");
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) notify(e);
    }
  }
  const selected = records.filter((r) => r.day === day);
  const languageSelect = (
    <label>
      {ar ? "اللغة" : "Language"}
      <select
        disabled={busy || recording}
        value={language}
        onChange={(e) => {
          const value = e.target.value as Language;
          if (confirmed) confirmLanguage(value);
          else setLanguage(value);
        }}
      >
        <option value="en">English</option>
        <option value="ar">العربية</option>
      </select>
    </label>
  );
  if (!confirmed)
    return (
      <main className="language-confirm">
        <section className="card">
          <h1>{ar ? "اختر لغة التطبيق" : "Choose your language"}</h1>
          {languageSelect}
          <button className="primary" onClick={() => confirmLanguage(language)}>
            {ar ? "تأكيد اللغة" : "Confirm language"}
          </button>
        </section>
      </main>
    );
  return (
    <div className="app">
      {launchVisible && (
        <div
          className="launch-screen"
          role="status"
          aria-label={ar ? "بدء MQSIO" : "Starting MQSIO"}
        >
          <img
            src="/mqsio-full-logo.png"
            alt="MQSIO — GIS FIELD TOOLS"
            onError={() => setLaunchVisible(false)}
          />
        </div>
      )}
      <header>
        <a className="brand" href="#">
          <img className="brand-icon" src="/mqsio-icon-192.png" alt="" />
          <span>
            MQSIO<small>GIS FIELD TOOLS</small>
          </span>
        </a>
        <span className="version">v2.0</span>
      </header>
      <main>
        {storageError && (
          <section className="storage-warning" role="alert">
            <p>{localized(storageError, ar)}</p>
            <button
              onClick={() => {
                void refresh();
              }}
            >
              {ar ? "إعادة تحميل السجلات" : "Retry Records"}
            </button>
          </section>
        )}
        <div className="intro">
          <p className="eyebrow">
            {ar ? "دقة في كل لقطة" : "PRECISION IN EVERY FRAME"}
          </p>
          <h1>{ar ? "موقعك موثّق." : "Your site. On record."}</h1>
          <p>
            {ar
              ? "وثّق العمل واحفظ الإحداثيات."
              : "Capture the work. Keep the coordinates."}
          </p>
        </div>
        <div className="workspace">
          <section className="capture-panel">
            <div className="section-heading">
              <h2>
                {tab === "camera"
                  ? ar
                    ? "الكاميرا الميدانية"
                    : "Field camera"
                  : ar
                    ? "سجلاتك الميدانية"
                    : "Your field records"}
              </h2>
              <span className="pill">
                {ar ? "● على الجهاز" : "● ON-DEVICE"}
              </span>
            </div>
            <nav className="tabs">
              <button
                className={tab === "camera" ? "active" : ""}
                onClick={() => setTab("camera")}
              >
                {ar ? "الكاميرا" : "Camera"}
              </button>
              <button
                disabled={recording}
                className={tab === "library" ? "active" : ""}
                onClick={() => setTab("library")}
              >
                {ar ? "السجلات" : "Records"} <span>{records.length}</span>
              </button>
            </nav>
            {tab === "camera" ? (
              <>
                {!places.decided && (
                  <section
                    className="place-ask"
                    aria-label={
                      ar
                        ? "المدينة والدولة على الصور"
                        : "City and country on photos"
                    }
                  >
                    <p>
                      <strong>
                        {ar
                          ? "إظهار المدينة والدولة على الصور تلقائيًا؟"
                          : "Show city and country on photos automatically?"}
                      </strong>{" "}
                      {ar
                        ? "لمعرفة الاسم تُرسل إحداثيات موقعك فقط إلى خدمة BigDataCloud. لا تُرسل الصور أبدًا."
                        : "To find the names, only your coordinates are sent to BigDataCloud. Photos are never sent."}
                    </p>
                    <div>
                      <button
                        className="primary"
                        onClick={() => places.setEnabled(true)}
                      >
                        {ar ? "إظهارها" : "Show them"}
                      </button>
                      <button onClick={() => places.setEnabled(false)}>
                        {ar ? "ليس الآن" : "Not now"}
                      </button>
                    </div>
                  </section>
                )}
                <div
                  className={`viewfinder ${camera && frameRatio ? "live" : ""}`}
                  style={
                    camera && frameRatio
                      ? ({ "--frame": frameRatio } as CSSProperties)
                      : undefined
                  }
                >
                  <video
                    ref={video}
                    autoPlay
                    muted
                    playsInline
                    onLoadedMetadata={() => {
                      fitFrame();
                      video.current?.play().catch(notify);
                    }}
                    onResize={fitFrame}
                  />
                  {!camera && (
                    <div className="camera-empty">
                      <span>◎</span>
                      <h3>
                        {ar ? "جاهز للعمل الميداني" : "Ready for the field"}
                      </h3>
                      <p>
                        {ar
                          ? "فعّل الكاميرا لبدء التوثيق."
                          : "Enable your camera to start documenting."}
                      </p>
                      <button
                        className="primary"
                        disabled={busy}
                        onClick={startCamera}
                      >
                        {ar ? "تفعيل الكاميرا" : "Enable camera"}
                      </button>
                    </div>
                  )}
                  {camera && (
                    <button
                      className="stop-camera"
                      disabled={recording || busy}
                      onClick={() => {
                        stream.current?.getTracks().forEach((t) => t.stop());
                        stream.current = null;
                        setCamera(false);
                      }}
                    >
                      {ar ? "إغلاق الكاميرا" : "Close camera"}
                    </button>
                  )}
                  <span className="finder-label">
                    {recording
                      ? ar
                        ? "● تسجيل"
                        : "● REC"
                      : ar
                        ? "عرض مباشر"
                        : "LIVE VIEW"}{" "}
                    <b>
                      {" "}
                      /{" "}
                      {ar
                        ? mode === "photo"
                          ? "صورة"
                          : "فيديو"
                        : mode.toUpperCase()}
                    </b>
                  </span>
                  <div className="finder-bottom">
                    <strong>
                      {settings.project ||
                        (ar ? "المشروع غير محدد" : "PROJECT NOT SET")}
                    </strong>
                    <span>
                      <bdi>
                        {settings.asset ||
                          (ar ? "لا يوجد معرّف للأصل" : "No asset ID")}
                      </bdi>{" "}
                      · <bdi>{calendarDate(new Date(), ar)}</bdi>
                    </span>
                  </div>
                  <i className="corner tl" />
                  <i className="corner br" />
                </div>
                <div className="capture-controls">
                  <div className="mode">
                    <button
                      disabled={recording}
                      className={mode === "photo" ? "chosen" : ""}
                      onClick={() => setMode("photo")}
                    >
                      {ar ? "صورة" : "Photo"}
                    </button>
                    <button
                      disabled={recording}
                      className={mode === "video" ? "chosen" : ""}
                      onClick={() => setMode("video")}
                    >
                      {ar ? "فيديو" : "Video"}
                    </button>
                  </div>
                  <button
                    className={`shutter ${recording ? "recording" : ""}`}
                    aria-label={
                      mode === "photo"
                        ? ar
                          ? "التقاط صورة"
                          : "Capture photo"
                        : recording
                          ? ar
                            ? "إيقاف التسجيل"
                            : "Stop recording"
                          : ar
                            ? "بدء التسجيل"
                            : "Start recording"
                    }
                    disabled={!camera || busy || !validTask}
                    onClick={mode === "photo" ? capture : toggleRecording}
                  >
                    <span />
                  </button>
                  <span className="capture-hint">
                    {recording
                      ? ar
                        ? "اضغط للإيقاف"
                        : "Tap to stop"
                      : mode === "photo"
                        ? ar
                          ? "اضغط للالتقاط"
                          : "Tap to capture"
                        : ar
                          ? "تسجيل فيديو"
                          : "Record video"}
                  </span>
                </div>
                {videoWarning && (
                  <div className="video-warning" role="alert">
                    <p>{localized(videoWarning, ar)}</p>
                    <button
                      onClick={() => {
                        setMode("photo");
                        setVideoWarning("");
                      }}
                    >
                      {ar ? "استخدام الصور المختومة" : "Use stamped photos"}
                    </button>
                  </div>
                )}
                <p className="note">
                  {ar
                    ? "تُختم الصور ومقاطع الفيديو المدعومة ببيانات MQSIO بشكل دائم. يُحدَّث الوقت والموقع الصالح أثناء التسجيل دون صوت."
                    : "Photos and supported videos contain permanent MQSIO metadata stamps. Video time and valid GPS update during recording. No audio."}
                </p>
              </>
            ) : (
              <div className="library">
                <label className="date-label">
                  {ar ? "تاريخ السجل" : "Record date"}
                  <input
                    type="date"
                    value={day}
                    onChange={(e) => setDay(e.target.value)}
                  />
                </label>
                <button
                  className="primary export"
                  onClick={exportDay}
                  disabled={busy || !selected.length}
                >
                  {ar
                    ? "↓ تصدير اليوم · CSV والوسائط في ZIP"
                    : "↓ Export day · CSV + media ZIP"}
                </button>
                <InspectionExport
                  ar={ar}
                  task={task}
                  records={records}
                  day={day}
                  busy={busy}
                  onBusyChange={setBusy}
                  onDownload={download}
                />
                {!selected.length ? (
                  <div className="empty-records">
                    {ar
                      ? "لا توجد لقطات في هذا التاريخ."
                      : "No captures on this date."}
                    <br />
                    <small>
                      {ar
                        ? "ابدأ التوثيق بصورة."
                        : "Your field story starts with a photo."}
                    </small>
                  </div>
                ) : (
                  selected.map((r) => (
                    <article className="record" key={r.id}>
                      <Media ar={ar} item={r} />
                      <div className="record-info">
                        <strong>
                          {r.asset || (ar ? "أصل بلا اسم" : "Untitled asset")}
                        </strong>
                        <span>
                          {ar
                            ? r.kind === "photo"
                              ? "صورة"
                              : "فيديو"
                            : r.kind}{" "}
                          · {clock(new Date(r.createdAt), ar)}
                        </span>
                        <p>
                          {r.project || (ar ? "بلا مشروع" : "No project")} /{" "}
                          {r.stage || (ar ? "بلا مرحلة" : "No stage")}
                        </p>
                        <small>
                          <bdi>{coordinates(r.location, ar)}</bdi>
                        </small>
                        <div className="record-actions">
                          <button onClick={() => download(r.blob, filename(r))}>
                            {ar ? "حفظ" : "Save"}{" "}
                            {ar
                              ? r.kind === "photo"
                                ? "صورة"
                                : "فيديو"
                              : r.kind}
                          </button>
                          <button
                            onClick={async () => {
                              if (
                                confirm(
                                  ar
                                    ? "هل تريد حذف هذه اللقطة نهائيًا من الجهاز؟"
                                    : "Delete this capture permanently from this device?",
                                )
                              ) {
                                try {
                                  await removeRecord(r.id);
                                  await refresh();
                                } catch (e) {
                                  notify(e);
                                }
                              }
                            }}
                          >
                            {ar ? "حذف" : "Delete"}
                          </button>
                        </div>
                      </div>
                    </article>
                  ))
                )}
              </div>
            )}
          </section>
          <aside>
            <section className="card">
              <div className="section-heading">
                <h2>{ar ? "تفاصيل المشروع" : "Project details"}</h2>
                <span className="step">01</span>
              </div>
              <p className="subtext">
                {ar
                  ? "أضف تفاصيل المشروع إلى كل لقطة."
                  : "Give every capture the right context."}
              </p>
              {languageSelect}
              <label>
                {ar ? "المهمة الميدانية" : "Field task"}
                <select
                  disabled={recording || busy}
                  value={task.name}
                  onChange={(e) =>
                    chooseTask({
                      ...task,
                      name: e.target.value as Task["name"],
                    })
                  }
                >
                  {Object.entries(tasks).map(([name, label]) => (
                    <option key={name} value={name}>
                      {ar
                        ? label
                        : name === "Other"
                          ? "Other — Custom Task"
                          : name}
                    </option>
                  ))}
                </select>
              </label>
              {task.name === "Other" && (
                <label>
                  {ar ? "اسم المهمة المخصصة" : "Custom task name"}
                  <input
                    dir="auto"
                    required
                    maxLength={60}
                    disabled={recording || busy}
                    value={task.custom}
                    onChange={(e) =>
                      chooseTask({ ...task, custom: e.target.value })
                    }
                  />
                  {!validTask && (
                    <small>
                      {ar
                        ? "أدخل اسم المهمة قبل الالتقاط أو التصدير."
                        : "Enter a task name before capture or report export."}
                    </small>
                  )}
                </label>
              )}
              {(
                [
                  [
                    "project",
                    ar ? "اسم المشروع" : "Project name",
                    ar ? "مثال: الحي الشمالي" : "e.g. North District",
                  ],
                  [
                    "stage",
                    ar ? "اسم المرحلة" : "Stage name",
                    ar ? "مثال: أعمال الأساسات" : "e.g. Foundation works",
                  ],
                  [
                    "asset",
                    ar ? "معرّف الأصل" : "Asset ID",
                    ar ? "مثال: ND-FW-001" : "e.g. ND-FW-001",
                  ],
                ] as const
              ).map(([key, label, placeholder]) => (
                <label key={key}>
                  {label}
                  <input
                    maxLength={100}
                    dir="auto"
                    value={settings[key]}
                    placeholder={placeholder}
                    disabled={recording}
                    onChange={(e) =>
                      updateSettings({ ...settings, [key]: e.target.value })
                    }
                  />
                </label>
              ))}
            </section>
            <InspectionSettings ar={ar} />
            <section className="card location-card">
              <div className="section-heading">
                <h2>{ar ? "الموقع" : "Location"}</h2>
                <span className={`gps ${gpsStatus === "ready" ? "fixed" : ""}`}>
                  {gpsStatus === "ready"
                    ? ar
                      ? "● تم تحديد الموقع"
                      : "● GPS FIX"
                    : gpsStatus === "locating"
                      ? ar
                        ? "○ انتظار"
                        : "○ WAITING"
                      : ar
                        ? "○ الموقع غير متاح"
                        : "○ GPS OFF"}
                </span>
              </div>
              <p className="subtext">
                {ar
                  ? "WGS84 / منطقة UTM تلقائية"
                  : "WGS84 / automatic UTM zone"}
              </p>
              {location ? (
                <>
                  <div className="latlon">
                    <div>
                      <small>{ar ? "خط العرض" : "LATITUDE"}</small>
                      <strong>{location.latitude.toFixed(6)}°</strong>
                    </div>
                    <div>
                      <small>{ar ? "خط الطول" : "LONGITUDE"}</small>
                      <strong>{location.longitude.toFixed(6)}°</strong>
                    </div>
                  </div>
                  <div className="utm" dir="ltr">
                    {coordinates(location, ar)}
                  </div>
                  <p className="accuracy">
                    {ar ? "الدقة ±" : "Accuracy ±"}
                    {location.accuracy.toFixed(0)} {ar ? "م ·" : "m ·"}{" "}
                    {clock(new Date(gpsAt), ar)}
                  </p>
                </>
              ) : (
                <p className="gps-help">
                  {ar
                    ? "اسمح بالوصول إلى الموقع لإرفاق الإحداثيات بالسجلات الميدانية."
                    : "Allow location access to attach coordinates to your field records."}
                </p>
              )}
              {gpsError && (
                <p className="gps-help" aria-live="polite">
                  {localized(gpsError, ar)}
                </p>
              )}
              <button className="retry-gps" onClick={retryGPS}>
                {ar ? "إعادة محاولة تحديد الموقع" : "Retry GPS"}
              </button>
              <details className="gps-guidance">
                <summary>
                  {ar ? "السماح بالموقع في Safari" : "Allow location in Safari"}
                </summary>
                <p>
                  {ar
                    ? "على iPhone افتح قائمة الصفحة في Safari ثم إعدادات الموقع ← الموقع ← سماح أو سؤال. في إعدادات الخصوصية والأمان فعّل خدمات الموقع لمواقع Safari أثناء الاستخدام وفعّل الموقع الدقيق."
                    : "iPhone Safari: open the page menu (aA or …), then Website Settings → Location → Allow or Ask. In iPhone Settings → Privacy & Security → Location Services, enable Safari Websites while using the app and Precise Location."}
                </p>
                <p>
                  {ar
                    ? "للتطبيق على الشاشة الرئيسية تحقق من إذن الموقع في إعدادات iPhone. على macOS افتح إعدادات Safari ← مواقع الويب ← الموقع واسمح لهذا الموقع ثم أعد المحاولة. قد تحتاج لتغيير الإذن ليطلبه Safari مجددًا."
                    : "For a Home Screen app, check its location permission in iPhone settings. On macOS, use Safari → Settings → Websites → Location and allow this site. Then tap Retry GPS. Safari may require changing the website permission before it will ask again."}
                </p>
                <p>
                  {ar
                    ? "إذن الموقع اختياري. يمكن التقاط الصور دون إحداثيات وسيظهر ذلك على الختم."
                    : "GPS permission is optional. Photos can be captured without coordinates; MQSIO will label them accordingly."}
                </p>
              </details>
              <details className="gps-guidance place-card">
                <summary>
                  {ar
                    ? "الدولة والمدينة (اختياري)"
                    : "Country & city (optional)"}
                </summary>
                <label className="place-consent">
                  <input
                    type="checkbox"
                    checked={places.enabled}
                    onChange={(e) => places.setEnabled(e.target.checked)}
                  />{" "}
                  {ar
                    ? "استخدام أسماء الأماكن عبر الإنترنت"
                    : "Use online place names"}
                </label>
                <p className="subtext">
                  {ar
                    ? "اختياري. يرسل الإحداثيات الحالية إلى BigDataCloud مرة واحدة في الدقيقة على الأكثر. تُحفظ النتائج محليًا ولا تُرسل الصور أو الفيديو ولا يتأخر الالتقاط."
                    : "Optional: sends current GPS to BigDataCloud, at most once per minute. Cached locally; photos and videos are never sent. Capture never waits for a lookup."}
                </p>
                <p>
                  {ar ? "الدولة:" : "Country:"}{" "}
                  {places.names.country || (ar ? "غير متاح" : "Unavailable")}
                  <br />
                  {ar ? "المدينة:" : "City:"}{" "}
                  {places.names.city || (ar ? "غير متاح" : "Unavailable")}
                  <br />
                  {ar ? "المنطقة:" : "Area/region:"}{" "}
                  {places.names.area || (ar ? "غير متاح" : "Unavailable")}
                </p>
                {places.enabled && (
                  <>
                    <button
                      className="share"
                      disabled={places.loading || !freshLocation()}
                      onClick={places.retry}
                    >
                      {places.loading
                        ? ar
                          ? "جارٍ تحديد أسماء الأماكن…"
                          : "Resolving place names…"
                        : ar
                          ? "إعادة البحث عن أسماء الأماكن"
                          : "Retry place names"}
                    </button>
                    <p className="note" aria-live="polite">
                      {localized(places.error, ar) ||
                        (ar
                          ? "التسميات الإدارية من المزوّد ولا تمثل حدودًا مساحية. لا تُستبدل المدينة عند غيابها."
                          : "Provider administrative labels; not a surveyed boundary. No city is substituted when absent.")}
                    </p>
                  </>
                )}
                <a
                  className="place-attribution"
                  href="https://www.bigdatacloud.com/free-api/free-reverse-geocode-to-city-api"
                  target="_blank"
                  rel="noreferrer"
                >
                  {ar
                    ? "خدمة BigDataCloud ومعلومات الخصوصية"
                    : "BigDataCloud service & privacy information"}
                </a>
              </details>
              <button className="share" onClick={shareLocation}>
                {ar ? "↗ مشاركة الموقع" : "↗ Share location"}{" "}
                <span>{ar ? "واتساب والمزيد" : "WhatsApp & more"}</span>
              </button>
            </section>
            <div className="privacy">
              <span>◈</span>
              <p>
                <strong>
                  {ar
                    ? "بياناتك الميدانية ملكك."
                    : "Your field data stays yours."}
                </strong>
                <br />
                {ar
                  ? "حفظ محلي دون حساب أو رفع سحابي."
                  : "Stored locally. No account. No cloud upload."}
                <br />
                {ar
                  ? "صدّر بياناتك بانتظام فقد تُمسح بيانات المتصفح."
                  : "Export regularly; browser storage can be cleared."}
              </p>
            </div>
          </aside>
        </div>
        {message && (
          <div className="message" role="status">
            <span>{localized(message, ar)}</span>
            <button
              aria-label={ar ? "إغلاق الإشعار" : "Dismiss notification"}
              onClick={() => setMessage("")}
            >
              ×
            </button>
          </div>
        )}
      </main>
      <p className="developer-signature" dir="ltr">
        SENIOR GIS : MOHAMED OMAR
      </p>
      <footer>
        <span>
          MQSIO <b>/</b> {ar ? "صُمّم للميدان" : "BUILT FOR THE FIELD"}
        </span>
        <span>
          {ar ? "WGS84 · التخزين المحلي أولًا" : "WGS84 · LOCAL FIRST"}
        </span>
      </footer>
    </div>
  );
}
