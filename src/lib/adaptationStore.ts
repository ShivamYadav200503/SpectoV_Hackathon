import fs from "node:fs/promises";
import path from "node:path";
import {
  IntentHistoryEntry,
  UserPreferences,
  UserPreferencesSchema,
} from "@/types/morph";
import {
  ADAPTATION_STORAGE_KEY,
  applyAdaptationWeights,
  clearClientAdaptationProfile,
  DEFAULT_USER_PREFERENCES,
  FeedbackActionPayload,
  FeedbackActionSchema,
  loadClientAdaptationProfile,
  MAX_INTENT_HISTORY,
  mergePreferences,
  reduceUserPreferences,
  saveClientAdaptationProfile,
} from "@/lib/adaptationShared";

const STORE_DIR = process.env.VERCEL
  ? "/tmp/.webmorph-store"
  : path.join(process.cwd(), ".webmorph-store");
const STORE_FILE = path.join(STORE_DIR, "adaptation.json");

let inMemoryFallback: UserPreferences = { ...DEFAULT_USER_PREFERENCES };
let writeQueue: Promise<void> = Promise.resolve();

/**
 * Reads persisted user preferences and feedback history from the server JSON file.
 */
export async function readAdaptationStore(): Promise<UserPreferences> {
  try {
    const raw = await fs.readFile(STORE_FILE, "utf8");
    const parsed = UserPreferencesSchema.safeParse(JSON.parse(raw));
    if (parsed.success) {
      inMemoryFallback = parsed.data;
      return parsed.data;
    }
    return inMemoryFallback;
  } catch {
    return inMemoryFallback;
  }
}

/**
 * Atomically serializes and writes user preferences to the local JSON store.
 */
export async function writeAdaptationStore(
  profile: UserPreferences
): Promise<UserPreferences> {
  const validated = UserPreferencesSchema.parse({
    ...profile,
    updatedAt: new Date().toISOString(),
  });
  inMemoryFallback = validated;

  writeQueue = writeQueue
    .then(async () => {
      try {
        await fs.mkdir(STORE_DIR, { recursive: true });
        await fs.writeFile(
          STORE_FILE,
          JSON.stringify(validated, null, 2),
          "utf8"
        );
      } catch {
        // Preserve in-memory fallback if filesystem is read-only.
      }
    })
    .catch(() => {
      // Prevent unhandled rejection if disk writes fail on serverless runtimes.
    });

  await writeQueue;
  return validated;
}

/**
 * Merges incoming client localStorage preferences with server state and persists if changed.
 */
export async function syncAdaptationPreferences(
  incomingClientPrefs?: Partial<UserPreferences>
): Promise<UserPreferences> {
  const current = await readAdaptationStore();
  if (!incomingClientPrefs) {
    return current;
  }

  const merged = mergePreferences(current, incomingClientPrefs);
  return writeAdaptationStore(merged);
}

/**
 * Appends a compiled intent event to history and persists to the local JSON file.
 */
export async function recordIntentHistory(
  entry: IntentHistoryEntry,
  incomingClientPrefs?: Partial<UserPreferences>
): Promise<UserPreferences> {
  const base = await readAdaptationStore();
  const merged = incomingClientPrefs
    ? mergePreferences(base, incomingClientPrefs)
    : base;

  const updatedHistory = [entry, ...merged.intentHistory].slice(
    0,
    MAX_INTENT_HISTORY
  );

  return writeAdaptationStore({
    ...merged,
    intentHistory: updatedHistory,
  });
}

/**
 * Applies and persists a feedback action (pin, dismiss, thumbs-up/down, layout override, reset).
 */
export async function recordFeedbackAction(
  payload: FeedbackActionPayload
): Promise<UserPreferences> {
  const current = await readAdaptationStore();
  const nextProfile = reduceUserPreferences(current, payload);
  return writeAdaptationStore(nextProfile);
}

export {
  ADAPTATION_STORAGE_KEY,
  applyAdaptationWeights,
  clearClientAdaptationProfile,
  DEFAULT_USER_PREFERENCES,
  FeedbackActionSchema,
  loadClientAdaptationProfile,
  mergePreferences,
  reduceUserPreferences,
  saveClientAdaptationProfile,
};
