import { openDB } from "idb";
import type { RecordItem } from "./domain";
// A denied/temporarily unavailable API must not throw while the app module is loading.
let db: ReturnType<typeof openDB> | undefined;
function database() {
  if (!db) {
    db = Promise.resolve()
      .then(() =>
        openDB("geocamera", 1, {
          terminated() {
            db = undefined;
          },
          upgrade(database) {
            database.createObjectStore("records", { keyPath: "id" });
          },
        }),
      )
      .catch((error) => {
        db = undefined; // Permit an explicit retry without deleting or upgrading anything.
        throw new Error(
          "Local records could not be opened. Existing data has not been deleted. Allow browser storage and tap Retry Records.",
          { cause: error },
        );
      });
  }
  return db;
}
export async function allRecords(): Promise<RecordItem[]> {
  return (await (await database()).getAll("records")).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
}
export async function saveRecord(record: RecordItem) {
  // Preserve provenance on the generic update path. New captures use add() below.
  const tx = (await database()).transaction("records", "readwrite");
  try {
    const previous: RecordItem | undefined = await tx.store.get(record.id);
    let next = record;
    if (previous) {
      const before = previous.location;
      const after = record.location;
      const changed =
        before?.latitude !== after?.latitude ||
        before?.longitude !== after?.longitude ||
        before?.accuracy !== after?.accuracy;
      next = {
        ...record,
        task: previous.task,
        ...(previous.plus ? { plus: previous.plus } : {}),
        gpsEvidence: previous.gpsEvidence,
        locationEdits: previous.locationEdits,
      };
      if (changed) {
        next.gpsEvidence = { source: "manual", manuallyEdited: true };
        next.locationEdits = [
          ...(previous.locationEdits ?? []),
          {
            kind: "location-edited",
            at: new Date().toISOString(),
            before,
            after,
            previousSource: previous.gpsEvidence?.source,
            previousFixAt: previous.gpsEvidence?.fixedAt,
          },
        ];
      }
    }
    await tx.store.put(next);
    await tx.done;
  } catch (error) {
    await tx.done.catch(() => {});
    throw error;
  }
}
export async function removeRecord(id: string) {
  await (await database()).delete("records", id);
}

/** Serial read/write transaction rejects overlapping new-sequence saves without migrating legacy data. */
export async function saveCaptureRecord(record: RecordItem) {
  const transaction = (await database()).transaction("records", "readwrite");
  try {
    if (record.asset.trim()) {
      let cursor = await transaction.store.openCursor();
      while (cursor) {
        if (
          cursor.value.sequenceVersion === 1 &&
          cursor.value.asset === record.asset
        )
          throw new Error(
            `Asset ID ${record.asset} was already saved by another capture. Choose a new starting Asset ID and retry.`,
          );
        cursor = await cursor.continue();
      }
    }
    const beforeId = record.plus?.beforeId;
    let linked = false;
    if (beforeId) {
      const before: RecordItem | undefined =
        await transaction.store.get(beforeId);
      if (
        before?.plus?.phase === "before" &&
        before.project === record.project &&
        before.createdAt <= record.createdAt
      ) {
        linked = true;
        let cursor = await transaction.store.openCursor();
        while (cursor) {
          if (cursor.value.plus?.beforeId === beforeId) {
            linked = false;
            break;
          }
          cursor = await cursor.continue();
        }
      }
    }
    const saved =
      beforeId && !linked
        ? { ...record, plus: { ...record.plus!, beforeId: undefined } }
        : record;
    await transaction.store.add({ ...saved, sequenceVersion: 1 });
    await transaction.done;
    return linked;
  } catch (error) {
    try {
      transaction.abort();
    } catch {
      /* Already completed or aborted. */
    }
    await transaction.done.catch(() => {});
    throw error;
  }
}
