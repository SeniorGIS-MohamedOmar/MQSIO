import {
  languages,
  reportLocale,
  observationLabels,
  loadPreference,
  savePreference,
  type Language,
  type Preference,
} from "./plus/report";
import { names, t, activityLabel } from "./plus/i18n";
import { sessionData, evidence, readLocal, storeLocal } from "./plus/session";
import { assess } from "./plus/evidence";
import { RecordNotes } from "./plus/RecordNotes";
import "./plus/panel.css";
import { useEffect, useRef, useState, useMemo } from "react";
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
  tasks,
  taskKey,
  taskLabel,
  readTask,
  type Task,
} from "./standard";
import { localized } from "./messages";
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
function coordinates(location: Location | null) {
  if (!location) return "Location unavailable";
  try {
    const u = utm(location.latitude, location.longitude);
    return `UTM ${u.zone}${u.hemisphere} · ${u.easting.toFixed(1)} E · ${u.northing.toFixed(1)} N`;
  } catch {
    return "Outside UTM coverage · WGS84 retained";
  }
}
export default function App() {
  const [language, setLanguage] = useState(initialLanguage);
  const [confirmed, setConfirmed] = useState(() => !!savedLanguage());
  const [task, setTask] = useState(readTask);
  const ar = language === "ar";
  const [pref, setPref] = useState<Preference>(() => {
    try {
      return loadPreference(localStorage);
    } catch {
      return { mode: "app" };
    }
  });
  const reportLanguage = reportLocale(language, pref).language;
  const [phase, setPhase] = useState<"off" | "before" | "after">("off");
  const [target, setTarget] = useState("");
  const [tolerance, setTolerance] = useState(() =>
    String(readLocal("distance", 5)),
  );
  const [session, setSession] = useState<string>(() =>
    readLocal("session", crypto.randomUUID?.() ?? String(Date.now())),
  );
  const labels = observationLabels(language);
  const validTask = !!taskLabel(task, ar);
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = ar || language === "ur" ? "rtl" : "ltr";
  }, [language, ar]);
  function confirmLanguage(value: Language) {
    setLanguage(value);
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
      setMessage(t(language, "Task selection could not be saved."));
    }
  }
  const [launchVisible, setLaunchVisible] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setLaunchVisible(false), 1200);
    return () => window.clearTimeout(timer);
  }, []);
  function statusText(message: string) {
    if (!message || language === "en" || ar) return localized(message, ar);
    const tr = (key: string) => t(language, key);
    if (message.startsWith(tr("Saved")) || message === tr("Unavailable"))
      return message;
    if (
      message.startsWith("Camera ready") ||
      message.startsWith("Recording stamped")
    )
      return tr("Stamped media");
    if (message.includes("saved on this device"))
      return [
        tr("Saved"),
        message.includes("no current") ? "GPS · " + tr("Unavailable") : "",
        message.includes("could not")
          ? tr("Asset ID") + " · " + tr("Error")
          : "",
      ]
        .filter(Boolean)
        .join(" · ");
    if (message.startsWith("Exported")) return tr("Export") + " ✓";
    if (message.includes("copied")) return tr("Share location") + " ✓";
    if (message.includes("GPS") || message.includes("Location"))
      return (
        tr("Location") + " · " + tr("GPS permission") + " · " + tr("Retry GPS")
      );
    if (message.includes("Asset ID"))
      return tr("Asset ID") + " · " + tr("Review required");
    return tr("Error") + " · " + tr("Retry") + " · " + tr("Review required");
  }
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
  const places = usePlaceNames(currentLocation(location, gpsAt, gpsError));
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
  const { items, pairs } = useMemo(
    () => sessionData(records, language),
    [records, language],
  );
  const pending = new Set(pairs.filter((p) => !p.after).map((p) => p.before));
  const choices = items.filter(
    (r) => pending.has(r.id) && r.project === settings.project,
  );
  const before = choices.find((r) => r.id === target);
  const validPair =
    phase !== "after" ||
    (!!before && Number.isFinite(Number(tolerance)) && Number(tolerance) > 0);
  const [tab, setTab] = useState<"camera" | "library">("camera");
  const [mode, setMode] = useState<"photo" | "video">("photo");
  const [camera, setCamera] = useState(false);
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [day, setDay] = useState(localDay());
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const recordingSession = useRef<StampedRecording | null>(null);
  const mounted = useRef(true);
  const busyRef = useRef(false);
  const notify = (e: unknown) =>
    setMessage(e instanceof Error ? e.message : String(e));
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
    if (!validPair) throw Error(t(language, "Review required"));
    const snapshot = frameMetadata();
    return {
      ...snapshot,
      plus: {
        session,
        ...(phase !== "off"
          ? { phase, label: observationLabels(reportLanguage)[phase] }
          : {}),
      },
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
      setCamera(true);
      setMessage("Camera ready. Video records without audio.");
    } catch (e) {
      notify(e);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  async function persist(item: RecordItem, startingAsset: string) {
    const isAfter = item.plus?.phase === "after";
    if (isAfter && before && before.createdAt <= item.createdAt) {
      const after = evidence(item, language);
      const match = assess(before, after, Number(tolerance));
      const ambiguous = choices.some(
        (c) =>
          c.id !== before.id &&
          c.createdAt <= after.createdAt &&
          (assess(c, after, Number(tolerance)).distance ?? Infinity) <=
            Number(tolerance),
      );
      const prompt = [
        t(language, "Confirm link") +
          " · " +
          t(language, "Cancel") +
          " = " +
          t(language, "Keep separate"),
        before.asset + " · " + before.createdAt,
        after.asset + " · " + after.createdAt,
        (match.distance === null
          ? t(language, "Unavailable")
          : match.distance.toFixed(2) + " m") +
          " / " +
          tolerance +
          " m",
        [before, after]
          .map((r) => (r.location ? "±" + r.location.accuracy + " m" : "—"))
          .join(" · "),
        match.review || ambiguous ? "⚠ " + t(language, "Review required") : "",
      ].join("\n");
      if (confirm(prompt))
        item = {
          ...item,
          plus: {
            ...item.plus!,
            beforeId: before.id,
            tolerance: Number(tolerance),
            reviewed: !!(match.review || ambiguous),
          },
        };
    }
    const linked = await saveCaptureRecord(item);
    try {
      storeLocal("session", session);
    } catch {
      /* The ID is also stored in the record. */
    }
    if (isAfter) {
      setPhase("off");
      setTarget("");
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
    if (isAfter && !linked) {
      setMessage(t(language, "Saved") + " · " + t(language, "Review required"));
      return;
    }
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
      const startingAsset = latestSettings.current.asset;
      const meta = base("photo", "image/jpeg");
      const canvas = document.createElement("canvas");
      canvas.width = v.videoWidth;
      canvas.height = v.videoHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas is unavailable");
      ctx.drawImage(v, 0, 0);
      drawStamp(
        ctx,
        canvas.width,
        canvas.height,
        meta,
        new Date(meta.createdAt),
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
        () => ({ ...frameMetadata(), asset: meta.asset, plus: meta.plus }),
        () => {
          if (mounted.current) {
            setRecording(false);
            setBusy(true);
          }
        },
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
      {t(language, "Language")}
      <select
        disabled={busy || recording}
        value={language}
        onChange={(e) =>
          confirmed
            ? confirmLanguage(e.target.value as Language)
            : setLanguage(e.target.value as Language)
        }
      >
        {languages.map((l) => (
          <option key={l} value={l}>
            {names[l]}
          </option>
        ))}
      </select>
    </label>
  );
  if (!confirmed)
    return (
      <main className="language-confirm">
        <section className="card">
          <h1>{t(language, "Choose your language")}</h1>
          {languageSelect}
          <button className="primary" onClick={() => confirmLanguage(language)}>
            {t(language, "Confirm language")}
          </button>
        </section>
      </main>
    );
  return (
    <div className="app plus-edition">
      {launchVisible && (
        <div
          className="launch-screen"
          role="status"
          aria-label={
            language === "en" || ar
              ? ar
                ? "بدء MQSIO"
                : "Starting MQSIO"
              : t(language, "MQSIO PLUS")
          }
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
            MQSIO <b className="plus-word">PLUS</b>
            <small>GIS FIELD TOOLS</small>
          </span>
        </a>
        <span className="version">v2.0</span>
      </header>
      <main>
        {storageError && (
          <section className="storage-warning" role="alert">
            <p>{statusText(storageError)}</p>
            <button
              onClick={() => {
                void refresh();
              }}
            >
              {language === "en" || ar
                ? ar
                  ? "إعادة تحميل السجلات"
                  : "Retry Records"
                : t(language, "Records")}
            </button>
          </section>
        )}
        <div className="intro">
          <p className="eyebrow">
            {language === "en" || ar
              ? ar
                ? "دقة في كل لقطة"
                : "PRECISION IN EVERY FRAME"
              : t(language, "MQSIO PLUS")}
          </p>
          <h1>
            {language === "en" || ar
              ? ar
                ? "موقعك موثّق."
                : "Your site. On record."
              : t(language, "Site on record")}
          </h1>
          <p>
            {language === "en" || ar
              ? ar
                ? "وثّق العمل واحفظ الإحداثيات."
                : "Capture the work. Keep the coordinates."
              : t(language, "Capture with coordinates")}
          </p>
        </div>
        <div className="workspace">
          <section className="capture-panel">
            <div className="section-heading">
              <h2>
                {tab === "camera"
                  ? t(language, "Field camera")
                  : language === "en" || ar
                    ? ar
                      ? "سجلاتك الميدانية"
                      : "Your field records"
                    : t(language, "Records")}
              </h2>
              <span className="pill">
                {language === "en" || ar
                  ? ar
                    ? "● على الجهاز"
                    : "● ON-DEVICE"
                  : t(language, "Local")}
              </span>
            </div>
            <nav className="tabs">
              <button
                className={tab === "camera" ? "active" : ""}
                onClick={() => setTab("camera")}
              >
                {t(language, "Camera")}
              </button>
              <button
                disabled={recording}
                className={tab === "library" ? "active" : ""}
                onClick={() => setTab("library")}
              >
                {t(language, "Records")} <span>{records.length}</span>
              </button>
            </nav>
            {tab === "camera" ? (
              <>
                <div className="viewfinder">
                  <video
                    ref={video}
                    autoPlay
                    muted
                    playsInline
                    onLoadedMetadata={() => video.current?.play().catch(notify)}
                  />
                  {!camera && (
                    <div className="camera-empty">
                      <span>◎</span>
                      <h3>
                        {language === "en" || ar
                          ? ar
                            ? "جاهز للعمل الميداني"
                            : "Ready for the field"
                          : t(language, "Ready")}
                      </h3>
                      <p>
                        {language === "en" || ar
                          ? ar
                            ? "فعّل الكاميرا لبدء التوثيق."
                            : "Enable your camera to start documenting."
                          : t(language, "Stamped media")}
                      </p>
                      <button
                        className="primary"
                        disabled={busy}
                        onClick={startCamera}
                      >
                        {t(language, "Enable camera")}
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
                      {t(language, "Close camera")}
                    </button>
                  )}
                  <span className="finder-label">
                    {recording
                      ? language === "en" || ar
                        ? ar
                          ? "● تسجيل"
                          : "● REC"
                        : t(language, "Start recording")
                      : language === "en" || ar
                        ? ar
                          ? "عرض مباشر"
                          : "LIVE VIEW"
                        : t(language, "Camera")}{" "}
                    <b>
                      {" "}
                      /{" "}
                      {ar
                        ? mode === "photo"
                          ? "صورة"
                          : "فيديو"
                        : language === "en"
                          ? mode.toUpperCase()
                          : t(language, mode === "photo" ? "Photo" : "Video")}
                    </b>
                  </span>
                  <div className="finder-bottom">
                    <strong>
                      {settings.project ||
                        (language === "en" || ar
                          ? ar
                            ? "المشروع غير محدد"
                            : "PROJECT NOT SET"
                          : t(language, "Project name"))}
                    </strong>
                    <span>
                      {settings.asset ||
                        (language === "en" || ar
                          ? ar
                            ? "لا يوجد معرّف للأصل"
                            : "No asset ID"
                          : t(language, "Asset ID"))}{" "}
                      · {new Date().toLocaleDateString()}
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
                      {t(language, "Photo")}
                    </button>
                    <button
                      disabled={recording}
                      className={mode === "video" ? "chosen" : ""}
                      onClick={() => setMode("video")}
                    >
                      {t(language, "Video")}
                    </button>
                  </div>
                  <button
                    className={`shutter ${recording ? "recording" : ""}`}
                    aria-label={
                      mode === "photo"
                        ? t(language, "Capture photo")
                        : recording
                          ? t(language, "Stop recording")
                          : t(language, "Start recording")
                    }
                    disabled={!camera || busy || !validPair || !validTask}
                    onClick={mode === "photo" ? capture : toggleRecording}
                  >
                    <span />
                  </button>
                  <span className="capture-hint">
                    {recording
                      ? language === "en" || ar
                        ? ar
                          ? "اضغط للإيقاف"
                          : "Tap to stop"
                        : t(language, "Stop recording")
                      : mode === "photo"
                        ? language === "en" || ar
                          ? ar
                            ? "اضغط للالتقاط"
                            : "Tap to capture"
                          : t(language, "Capture photo")
                        : language === "en" || ar
                          ? ar
                            ? "تسجيل فيديو"
                            : "Record video"
                          : t(language, "Start recording")}
                  </span>
                </div>
                {videoWarning && (
                  <div className="video-warning" role="alert">
                    <p>{statusText(videoWarning)}</p>
                    <button
                      onClick={() => {
                        setMode("photo");
                        setVideoWarning("");
                      }}
                    >
                      {language === "en" || ar
                        ? ar
                          ? "استخدام الصور المختومة"
                          : "Use stamped photos"
                        : t(language, "Photo")}
                    </button>
                  </div>
                )}
                <fieldset className="plus-panel" disabled={busy || recording}>
                  <legend>
                    {labels.before} / {labels.after}
                  </legend>
                  <label>
                    {labels.before} / {labels.after}
                    <select
                      data-testid="phase"
                      value={phase}
                      onChange={(e) => setPhase(e.target.value as typeof phase)}
                    >
                      <option value="off">{t(language, "Off")}</option>
                      <option value="before">{labels.before}</option>
                      <option value="after">
                        {labels.after} ({choices.length})
                      </option>
                    </select>
                  </label>
                  {phase === "after" && (
                    <>
                      <label>
                        {labels.pending}
                        <select
                          data-testid="target"
                          value={before?.id ?? ""}
                          onChange={(e) => setTarget(e.target.value)}
                        >
                          <option value="">—</option>
                          {choices.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.asset} · {r.createdAt} · {r.id.slice(0, 8)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        {t(language, "Tolerance (m)")}
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={tolerance}
                          onChange={(e) => {
                            setTolerance(e.target.value);
                            if (+e.target.value > 0)
                              try {
                                storeLocal("distance", +e.target.value);
                              } catch {
                                setMessage(t(language, "Unavailable"));
                              }
                          }}
                        />
                      </label>
                    </>
                  )}
                </fieldset>
                <p className="note">
                  {language === "en" || ar
                    ? ar
                      ? "تُختم الصور ومقاطع الفيديو المدعومة ببيانات MQSIO بشكل دائم. يُحدَّث الوقت والموقع الصالح أثناء التسجيل دون صوت."
                      : "Photos and supported videos contain permanent MQSIO metadata stamps. Video time and valid GPS update during recording. No audio."
                    : t(language, "Stamped media")}
                </p>
              </>
            ) : (
              <div className="library">
                <label className="date-label">
                  {t(language, "Record date")}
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
                  {language === "en" || ar
                    ? ar
                      ? "↓ تصدير اليوم · CSV والوسائط في ZIP"
                      : "↓ Export day · CSV + media ZIP"
                    : t(language, "Export")}
                </button>
                <InspectionExport
                  session={session}
                  onCloseSession={() => {
                    const next = crypto.randomUUID();
                    storeLocal("session", next);
                    setSession(next);
                  }}
                  language={language}
                  reportLanguage={reportLanguage}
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
                    {t(language, "No captures on this date.")}
                    <br />
                    <small>
                      {language === "en" || ar
                        ? ar
                          ? "ابدأ التوثيق بصورة."
                          : "Your field story starts with a photo."
                        : t(language, "Capture photo")}
                    </small>
                  </div>
                ) : (
                  selected.map((r) => (
                    <article
                      className="record"
                      id={"evidence-" + r.id}
                      key={r.id}
                    >
                      <Media ar={ar} item={r} />
                      <div className="record-info">
                        {r.plus?.phase && (
                          <b>
                            {labels[r.plus.phase]} ·{" "}
                            {pending.has(r.id)
                              ? labels.pending
                              : r.plus.phase === "after" &&
                                  !pairs.some((p) => p.after === r.id)
                                ? t(language, "Review required")
                                : ""}
                          </b>
                        )}
                        <RecordNotes
                          key={r.id}
                          record={r}
                          language={language}
                        />
                        <strong>
                          {r.asset ||
                            (language === "en" || ar
                              ? ar
                                ? "أصل بلا اسم"
                                : "Untitled asset"
                              : t(language, "Asset ID"))}
                        </strong>
                        <span>
                          {ar
                            ? r.kind === "photo"
                              ? "صورة"
                              : "فيديو"
                            : language === "en"
                              ? r.kind
                              : t(
                                  language,
                                  r.kind === "photo" ? "Photo" : "Video",
                                )}{" "}
                          · {new Date(r.createdAt).toLocaleTimeString()}
                        </span>
                        <p>
                          {r.project ||
                            (language === "en" || ar
                              ? ar
                                ? "بلا مشروع"
                                : "No project"
                              : t(language, "Project name"))}{" "}
                          /{" "}
                          {r.stage ||
                            (language === "en" || ar
                              ? ar
                                ? "بلا مرحلة"
                                : "No stage"
                              : t(language, "Stage name"))}
                        </p>
                        <small>
                          <bdi>{localized(coordinates(r.location), ar)}</bdi>
                        </small>
                        <div className="record-actions">
                          <button onClick={() => download(r.blob, filename(r))}>
                            {t(language, "Save")}{" "}
                            {ar
                              ? r.kind === "photo"
                                ? "صورة"
                                : "فيديو"
                              : language === "en"
                                ? r.kind
                                : t(
                                    language,
                                    r.kind === "photo" ? "Photo" : "Video",
                                  )}
                          </button>
                          <button
                            onClick={async () => {
                              if (
                                confirm(
                                  t(
                                    language,
                                    "Delete this capture permanently from this device?",
                                  ),
                                )
                              ) {
                                try {
                                  await removeRecord(r.id);
                                  try {
                                    localStorage.removeItem(
                                      "mqsio-plus-note-" + r.id,
                                    );
                                  } catch {
                                    /* record was removed */
                                  }
                                  await refresh();
                                } catch (e) {
                                  notify(e);
                                }
                              }
                            }}
                          >
                            {t(language, "Delete")}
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
                <h2>{t(language, "Project details")}</h2>
                <span className="step">01</span>
              </div>
              <p className="subtext">
                {language === "en" || ar
                  ? ar
                    ? "أضف تفاصيل المشروع إلى كل لقطة."
                    : "Give every capture the right context."
                  : t(language, "Capture with coordinates")}
              </p>
              {languageSelect}
              <label>
                {t(language, "Report language")}
                <select
                  data-testid="report-language"
                  value={pref.mode === "app" ? "app" : pref.language}
                  onChange={(e) => {
                    const next: Preference =
                      e.target.value === "app"
                        ? { mode: "app" }
                        : {
                            mode: "fixed",
                            language: e.target.value as Language,
                          };
                    setPref(next);
                    try {
                      savePreference(localStorage, next);
                    } catch {
                      setMessage(t(language, "Unavailable"));
                    }
                  }}
                >
                  <option value="app">{t(language, "Same as app")}</option>
                  {languages.map((l) => (
                    <option key={l} value={l}>
                      {names[l]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t(language, "Field task")}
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
                      {language !== "en" && !ar
                        ? activityLabel(language, {
                            name: name as Task["name"],
                            custom: "",
                          })
                        : ar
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
                  {t(language, "Custom task name")}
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
                      {language === "en" || ar
                        ? ar
                          ? "أدخل اسم المهمة قبل الالتقاط أو التصدير."
                          : "Enter a task name before capture or report export."
                        : t(language, "Custom task name")}
                    </small>
                  )}
                </label>
              )}
              {(
                [
                  [
                    "project",
                    t(language, "Project name"),
                    language === "en" || ar
                      ? ar
                        ? "مثال: الحي الشمالي"
                        : "e.g. North District"
                      : t(language, "…"),
                  ],
                  [
                    "stage",
                    t(language, "Stage name"),
                    language === "en" || ar
                      ? ar
                        ? "مثال: أعمال الأساسات"
                        : "e.g. Foundation works"
                      : t(language, "…"),
                  ],
                  [
                    "asset",
                    t(language, "Asset ID"),
                    language === "en" || ar
                      ? ar
                        ? "مثال: ND-FW-001"
                        : "e.g. ND-FW-001"
                      : t(language, "ND-FW-001"),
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
            <InspectionSettings language={language} ar={ar} />
            <section className="card location-card">
              <div className="section-heading">
                <h2>{t(language, "Location")}</h2>
                <span className={`gps ${gpsStatus === "ready" ? "fixed" : ""}`}>
                  {gpsStatus === "ready"
                    ? language === "en" || ar
                      ? ar
                        ? "● تم تحديد الموقع"
                        : "● GPS FIX"
                      : t(language, "GPS ✓")
                    : gpsStatus === "locating"
                      ? language === "en" || ar
                        ? ar
                          ? "○ انتظار"
                          : "○ WAITING"
                        : t(language, "Waiting")
                      : language === "en" || ar
                        ? ar
                          ? "○ الموقع غير متاح"
                          : "○ GPS OFF"
                        : t(language, "GPS —")}
                </span>
              </div>
              <p className="subtext">
                {language === "en" || ar
                  ? ar
                    ? "WGS84 / منطقة UTM تلقائية"
                    : "WGS84 / automatic UTM zone"
                  : t(language, "WGS84 / UTM")}
              </p>
              {location ? (
                <>
                  <div className="latlon">
                    <div>
                      <small>{t(language, "LATITUDE")}</small>
                      <strong>{location.latitude.toFixed(6)}°</strong>
                    </div>
                    <div>
                      <small>{t(language, "LONGITUDE")}</small>
                      <strong>{location.longitude.toFixed(6)}°</strong>
                    </div>
                  </div>
                  <div className="utm" dir="ltr">
                    {localized(coordinates(location), ar)}
                  </div>
                  <p className="accuracy">
                    {t(language, "Accuracy ±")}
                    {location.accuracy.toFixed(0)} {ar ? "م ·" : "m ·"}{" "}
                    {new Date(gpsAt).toLocaleTimeString()}
                  </p>
                </>
              ) : (
                <p className="gps-help">
                  {language === "en" || ar
                    ? ar
                      ? "اسمح بالوصول إلى الموقع لإرفاق الإحداثيات بالسجلات الميدانية."
                      : "Allow location access to attach coordinates to your field records."
                    : t(language, "GPS permission")}
                </p>
              )}
              {gpsError && (
                <p className="gps-help" aria-live="polite">
                  {statusText(gpsError)}
                </p>
              )}
              <button className="retry-gps" onClick={retryGPS}>
                {t(language, "Retry GPS")}
              </button>
              <details className="gps-guidance">
                <summary>
                  {language === "en" || ar
                    ? ar
                      ? "السماح بالموقع في Safari"
                      : "Allow location in Safari"
                    : t(language, "Safari · GPS")}
                </summary>
                <p>
                  {language === "en" || ar
                    ? ar
                      ? "على iPhone افتح قائمة الصفحة في Safari ثم إعدادات الموقع ← الموقع ← سماح أو سؤال. في إعدادات الخصوصية والأمان فعّل خدمات الموقع لمواقع Safari أثناء الاستخدام وفعّل الموقع الدقيق."
                      : "iPhone Safari: open the page menu (aA or …), then Website Settings → Location → Allow or Ask. In iPhone Settings → Privacy & Security → Location Services, enable Safari Websites while using the app and Precise Location."
                    : t(language, "iPhone · Safari → GPS")}
                </p>
                <p>
                  {language === "en" || ar
                    ? ar
                      ? "للتطبيق على الشاشة الرئيسية تحقق من إذن الموقع في إعدادات iPhone. على macOS افتح إعدادات Safari ← مواقع الويب ← الموقع واسمح لهذا الموقع ثم أعد المحاولة. قد تحتاج لتغيير الإذن ليطلبه Safari مجددًا."
                      : "For a Home Screen app, check its location permission in iPhone settings. On macOS, use Safari → Settings → Websites → Location and allow this site. Then tap Retry GPS. Safari may require changing the website permission before it will ask again."
                    : t(language, "macOS · Safari → GPS")}
                </p>
                <p>
                  {language === "en" || ar
                    ? ar
                      ? "إذن الموقع اختياري. يمكن التقاط الصور دون إحداثيات وسيظهر ذلك على الختم."
                      : "GPS permission is optional. Photos can be captured without coordinates; MQSIO will label them accordingly."
                    : t(language, "Optional GPS")}
                </p>
              </details>
              <details className="gps-guidance place-card">
                <summary>
                  {language === "en" || ar
                    ? ar
                      ? "الدولة والمدينة (اختياري)"
                      : "Country & city (optional)"
                    : t(language, "Location")}
                </summary>
                <label className="place-consent">
                  <input
                    type="checkbox"
                    checked={places.enabled}
                    onChange={(e) => places.setEnabled(e.target.checked)}
                  />{" "}
                  {t(language, "Use online place names")}
                </label>
                <p className="subtext">
                  {language === "en" || ar
                    ? ar
                      ? "اختياري. يرسل الإحداثيات الحالية إلى BigDataCloud مرة واحدة في الدقيقة على الأكثر. تُحفظ النتائج محليًا ولا تُرسل الصور أو الفيديو ولا يتأخر الالتقاط."
                      : "Optional: sends current GPS to BigDataCloud, at most once per minute. Cached locally; photos and videos are never sent. Capture never waits for a lookup."
                    : t(language, "Online notice")}
                </p>
                <p>
                  {t(language, "Country:")}{" "}
                  {places.names.country || t(language, "Unavailable")}
                  <br />
                  {t(language, "City:")}{" "}
                  {places.names.city || t(language, "Unavailable")}
                  <br />
                  {t(language, "Area/region:")}{" "}
                  {places.names.area || t(language, "Unavailable")}
                </p>
                {places.enabled && (
                  <>
                    <button
                      className="share"
                      disabled={places.loading || !freshLocation()}
                      onClick={places.retry}
                    >
                      {places.loading
                        ? language === "en" || ar
                          ? ar
                            ? "جارٍ تحديد أسماء الأماكن…"
                            : "Resolving place names…"
                          : t(language, "Waiting")
                        : language === "en" || ar
                          ? ar
                            ? "إعادة البحث عن أسماء الأماكن"
                            : "Retry place names"
                          : t(language, "Retry")}
                    </button>
                    <p className="note" aria-live="polite">
                      {statusText(places.error) ||
                        (language === "en" || ar
                          ? ar
                            ? "التسميات الإدارية من المزوّد ولا تمثل حدودًا مساحية. لا تُستبدل المدينة عند غيابها."
                            : "Provider administrative labels; not a surveyed boundary. No city is substituted when absent."
                          : t(language, "BigDataCloud"))}
                    </p>
                  </>
                )}
                <a
                  className="place-attribution"
                  href="https://www.bigdatacloud.com/free-api/free-reverse-geocode-to-city-api"
                  target="_blank"
                  rel="noreferrer"
                >
                  {language === "en" || ar
                    ? ar
                      ? "خدمة BigDataCloud ومعلومات الخصوصية"
                      : "BigDataCloud service & privacy information"
                    : t(language, "Privacy")}
                </a>
              </details>
              <button className="share" onClick={shareLocation}>
                {language === "en" || ar
                  ? ar
                    ? "↗ مشاركة الموقع"
                    : "↗ Share location"
                  : t(language, "Share location")}{" "}
                <span>
                  {language === "en" || ar
                    ? ar
                      ? "واتساب والمزيد"
                      : "WhatsApp & more"
                    : t(language, "WhatsApp")}
                </span>
              </button>
            </section>
            <div className="privacy">
              <span>◈</span>
              <p>
                <strong>
                  {language === "en" || ar
                    ? ar
                      ? "بياناتك الميدانية ملكك."
                      : "Your field data stays yours."
                    : t(language, "Local")}
                </strong>
                <br />
                {language === "en" || ar
                  ? ar
                    ? "حفظ محلي دون حساب أو رفع سحابي."
                    : "Stored locally. No account. No cloud upload."
                  : t(language, "Offline notice")}
                <br />
                {language === "en" || ar
                  ? ar
                    ? "صدّر بياناتك بانتظام فقد تُمسح بيانات المتصفح."
                    : "Export regularly; browser storage can be cleared."
                  : t(language, "Export")}
              </p>
            </div>
          </aside>
        </div>
        {message && (
          <div className="message" role="status">
            <span>{statusText(message)}</span>
            <button
              aria-label={
                language === "en" || ar
                  ? ar
                    ? "إغلاق الإشعار"
                    : "Dismiss notification"
                  : t(language, "Cancel")
              }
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
          MQSIO <b>/</b>{" "}
          {language === "en" || ar
            ? ar
              ? "صُمّم للميدان"
              : "BUILT FOR THE FIELD"
            : t(language, "MQSIO PLUS")}
        </span>
        <span>
          {language === "en" || ar
            ? ar
              ? "WGS84 · التخزين المحلي أولًا"
              : "WGS84 · LOCAL FIRST"
            : t(language, "WGS84")}
        </span>
      </footer>
    </div>
  );
}
