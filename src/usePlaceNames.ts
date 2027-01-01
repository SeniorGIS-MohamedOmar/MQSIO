import { useEffect, useRef, useState } from "react";
import {
  PlaceResolver,
  matchingPlace,
  PLACE_SETTINGS_KEY,
  readPlacePreferences,
  type ResolvedPlace,
} from "./places";
import type { Location } from "./domain";
import type { Language } from "./standard";
function choiceSaved() {
  try {
    return localStorage.getItem(PLACE_SETTINGS_KEY) !== null;
  } catch {
    return false;
  }
}
export function usePlaceNames(location: Location | null, language: Language) {
  const [resolver] = useState(() => new PlaceResolver());
  const [enabled, setEnabled] = useState(resolver.preferences.enabled);
  const [decided, setDecided] = useState(choiceSaved);
  const [found, setResolved] = useState<ResolvedPlace | null>(null);
  const resolved = (found?.language ?? "en") === language ? found : null;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  // Cancelled only when the user turns names off or leaves, never by GPS movement.
  const session = useRef<AbortController | null>(null);
  useEffect(() => {
    const again = () => setAttempt((n) => n + 1);
    const changed = (event: StorageEvent) => {
      if (event.key === PLACE_SETTINGS_KEY) {
        resolver.preferences = readPlacePreferences();
        setEnabled(resolver.preferences.enabled);
        setDecided(choiceSaved());
        again();
      }
    };
    window.addEventListener("storage", changed);
    window.addEventListener("online", again);
    return () => {
      window.removeEventListener("storage", changed);
      window.removeEventListener("online", again);
    };
  }, [resolver]);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    session.current = controller;
    return () => controller.abort();
  }, [enabled]);
  useEffect(() => {
    if (!enabled || !location || !session.current) {
      setLoading(false);
      if (!enabled) setResolved(null);
      return;
    }
    let current = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    setLoading(true);
    setError("");
    void resolver
      .resolve(location, session.current.signal, language)
      .then((result) => {
        if (current) setResolved(result);
      })
      .catch((error) => {
        if (!current) return;
        setError(
          error instanceof DOMException && error.name === "AbortError"
            ? "Place lookup timed out. Capture still works."
            : error instanceof Error
              ? error.message
              : "Place names unavailable.",
        );
        // A held-back or failed lookup runs again by itself when the limit allows it.
        const wait = resolver.waitMs(language);
        if (wait > 0)
          timer = setTimeout(() => setAttempt((n) => n + 1), wait + 50);
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [
    enabled,
    language,
    location?.latitude,
    location?.longitude,
    location?.accuracy,
    attempt,
    resolver,
  ]);
  return {
    enabled,
    decided,
    resolved,
    names: enabled ? matchingPlace(location, resolved) : {},
    loading,
    error,
    setEnabled: (value: boolean) => {
      resolver.setEnabled(value);
      setEnabled(value);
      setDecided(true);
    },
    retry: () => setAttempt((n) => n + 1),
  };
}
