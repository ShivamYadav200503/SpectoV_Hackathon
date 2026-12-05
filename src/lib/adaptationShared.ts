import { z } from "zod";
import {
  ActionUrgency,
  DensitySchema,
  IntentHistoryEntry,
  KNOWN_WIDGET_IDS,
  KnownWidgetId,
  LayoutBlueprint,
  LayoutModeSchema,
  NavigationModeSchema,
  UserPreferences,
  UserPreferencesSchema,
  VisibleWidget,
  WIDGET_CATALOG,
} from "@/types/morph";

export const ADAPTATION_STORAGE_KEY = "webmorph.adaptation.profile.v1";
export const MAX_INTENT_HISTORY = 25;

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  pinnedWidgetIds: [],
  dismissedWidgetIds: [],
  downvotedWidgetIds: [],
  preferredDensity: null,
  preferredLayoutMode: null,
  preferredNavigationMode: null,
  widgetFeedbackScores: {},
  layoutFeedbackScores: {},
  intentHistory: [],
  updatedAt: undefined,
};

export const FeedbackActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("thumbs-up"),
    targetType: z.enum(["widget", "layout"]).default("layout"),
    widgetId: z.string().min(1).optional(),
    layoutMode: LayoutModeSchema.optional(),
    intent: z.string().optional(),
  }),
  z.object({
    action: z.literal("thumbs-down"),
    targetType: z.enum(["widget", "layout"]).default("layout"),
    widgetId: z.string().min(1).optional(),
    layoutMode: LayoutModeSchema.optional(),
    intent: z.string().optional(),
  }),
  z.object({
    action: z.literal("pin-widget"),
    widgetId: z.string().min(1),
  }),
  z.object({
    action: z.literal("unpin-widget"),
    widgetId: z.string().min(1),
  }),
  z.object({
    action: z.literal("dismiss-widget"),
    widgetId: z.string().min(1),
  }),
  z.object({
    action: z.literal("restore-widget"),
    widgetId: z.string().min(1),
  }),
  z.object({
    action: z.literal("layout-override"),
    density: DensitySchema.nullable().optional(),
    layoutMode: LayoutModeSchema.nullable().optional(),
    navigationMode: NavigationModeSchema.nullable().optional(),
  }),
  z.object({
    action: z.literal("sync"),
    userPreferences: UserPreferencesSchema.partial(),
  }),
  z.object({
    action: z.literal("reset"),
  }),
]);

export type FeedbackActionPayload = z.infer<typeof FeedbackActionSchema>;

function clampPriority(value: number): number {
  return Math.max(1, Math.min(10, Math.round(value)));
}

function uniqueStrings(items: string[]): string[] {
  return Array.from(new Set(items.filter((item) => item.trim().length > 0)));
}

function isKnownWidgetId(id: string): id is KnownWidgetId {
  return id in WIDGET_CATALOG;
}

/**
 * Merges incoming client localStorage preferences with the persisted server profile.
 */
export function mergePreferences(
  base: UserPreferences,
  incoming?: Partial<UserPreferences>
): UserPreferences {
  if (!incoming) {
    return UserPreferencesSchema.parse(base);
  }

  const incomingNewer =
    Boolean(incoming.updatedAt) &&
    (!base.updatedAt ||
      Date.parse(incoming.updatedAt as string) > Date.parse(base.updatedAt));

  const pinnedSet = new Set(
    incomingNewer && incoming.pinnedWidgetIds !== undefined
      ? incoming.pinnedWidgetIds
      : [...base.pinnedWidgetIds, ...(incoming.pinnedWidgetIds ?? [])]
  );
  const dismissedSet = new Set(
    incomingNewer && incoming.dismissedWidgetIds !== undefined
      ? incoming.dismissedWidgetIds
      : [...base.dismissedWidgetIds, ...(incoming.dismissedWidgetIds ?? [])]
  );
  const downvotedSet = new Set(
    incomingNewer && incoming.downvotedWidgetIds !== undefined
      ? incoming.downvotedWidgetIds
      : [...base.downvotedWidgetIds, ...(incoming.downvotedWidgetIds ?? [])]
  );

  // Explicit pins take precedence over dismissals/downvotes.
  for (const pinned of pinnedSet) {
    dismissedSet.delete(pinned);
    downvotedSet.delete(pinned);
  }

  const mergedHistory: IntentHistoryEntry[] = [
    ...(incoming.intentHistory ?? []),
    ...base.intentHistory,
  ]
    .filter((entry, idx, arr) => {
      const key = `${entry.timestamp}:${entry.prompt}:${entry.layoutMode}`;
      return (
        arr.findIndex(
          (candidate) =>
            `${candidate.timestamp}:${candidate.prompt}:${candidate.layoutMode}` ===
            key
        ) === idx
      );
    })
    .slice(0, MAX_INTENT_HISTORY);

  return UserPreferencesSchema.parse({
    pinnedWidgetIds: Array.from(pinnedSet),
    dismissedWidgetIds: Array.from(dismissedSet),
    downvotedWidgetIds: Array.from(downvotedSet),
    preferredDensity:
      incoming.preferredDensity !== undefined
        ? incoming.preferredDensity
        : base.preferredDensity,
    preferredLayoutMode:
      incoming.preferredLayoutMode !== undefined
        ? incoming.preferredLayoutMode
        : base.preferredLayoutMode,
    preferredNavigationMode:
      incoming.preferredNavigationMode !== undefined
        ? incoming.preferredNavigationMode
        : base.preferredNavigationMode,
    widgetFeedbackScores: {
      ...base.widgetFeedbackScores,
      ...(incoming.widgetFeedbackScores ?? {}),
    },
    layoutFeedbackScores: {
      ...base.layoutFeedbackScores,
      ...(incoming.layoutFeedbackScores ?? {}),
    },
    intentHistory: mergedHistory,
    updatedAt: new Date().toISOString(),
  });
}

/**
 * Applies a feedback action cleanly to an in-memory UserPreferences object.
 */
export function reduceUserPreferences(
  current: UserPreferences,
  payload: FeedbackActionPayload
): UserPreferences {
  const now = new Date().toISOString();

  switch (payload.action) {
    case "reset":
      return {
        ...DEFAULT_USER_PREFERENCES,
        updatedAt: now,
      };

    case "sync":
      return mergePreferences(current, payload.userPreferences);

    case "pin-widget": {
      const pinnedWidgetIds = uniqueStrings([
        ...current.pinnedWidgetIds,
        payload.widgetId,
      ]);
      const dismissedWidgetIds = current.dismissedWidgetIds.filter(
        (id) => id !== payload.widgetId
      );
      const downvotedWidgetIds = current.downvotedWidgetIds.filter(
        (id) => id !== payload.widgetId
      );
      return UserPreferencesSchema.parse({
        ...current,
        pinnedWidgetIds,
        dismissedWidgetIds,
        downvotedWidgetIds,
        updatedAt: now,
      });
    }

    case "unpin-widget":
      return UserPreferencesSchema.parse({
        ...current,
        pinnedWidgetIds: current.pinnedWidgetIds.filter(
          (id) => id !== payload.widgetId
        ),
        updatedAt: now,
      });

    case "dismiss-widget": {
      const dismissedWidgetIds = uniqueStrings([
        ...current.dismissedWidgetIds,
        payload.widgetId,
      ]);
      const pinnedWidgetIds = current.pinnedWidgetIds.filter(
        (id) => id !== payload.widgetId
      );
      return UserPreferencesSchema.parse({
        ...current,
        pinnedWidgetIds,
        dismissedWidgetIds,
        updatedAt: now,
      });
    }

    case "restore-widget":
      return UserPreferencesSchema.parse({
        ...current,
        dismissedWidgetIds: current.dismissedWidgetIds.filter(
          (id) => id !== payload.widgetId
        ),
        downvotedWidgetIds: current.downvotedWidgetIds.filter(
          (id) => id !== payload.widgetId
        ),
        updatedAt: now,
      });

    case "thumbs-up": {
      if (payload.widgetId) {
        const nextScore =
          (current.widgetFeedbackScores[payload.widgetId] ?? 0) + 1;
        const downvotedWidgetIds = current.downvotedWidgetIds.filter(
          (id) => id !== payload.widgetId
        );
        const dismissedWidgetIds = current.dismissedWidgetIds.filter(
          (id) => id !== payload.widgetId
        );
        return UserPreferencesSchema.parse({
          ...current,
          downvotedWidgetIds,
          dismissedWidgetIds,
          widgetFeedbackScores: {
            ...current.widgetFeedbackScores,
            [payload.widgetId]: nextScore,
          },
          updatedAt: now,
        });
      }

      const modeKey = payload.layoutMode ?? "overview-grid";
      return UserPreferencesSchema.parse({
        ...current,
        layoutFeedbackScores: {
          ...current.layoutFeedbackScores,
          [modeKey]: (current.layoutFeedbackScores[modeKey] ?? 0) + 1,
        },
        updatedAt: now,
      });
    }

    case "thumbs-down": {
      if (payload.widgetId) {
        const nextScore =
          (current.widgetFeedbackScores[payload.widgetId] ?? 0) - 1;
        const downvotedWidgetIds = uniqueStrings([
          ...current.downvotedWidgetIds,
          payload.widgetId,
        ]);
        const pinnedWidgetIds = current.pinnedWidgetIds.filter(
          (id) => id !== payload.widgetId
        );
        return UserPreferencesSchema.parse({
          ...current,
          pinnedWidgetIds,
          downvotedWidgetIds,
          widgetFeedbackScores: {
            ...current.widgetFeedbackScores,
            [payload.widgetId]: nextScore,
          },
          updatedAt: now,
        });
      }

      const modeKey = payload.layoutMode ?? "overview-grid";
      return UserPreferencesSchema.parse({
        ...current,
        layoutFeedbackScores: {
          ...current.layoutFeedbackScores,
          [modeKey]: (current.layoutFeedbackScores[modeKey] ?? 0) - 1,
        },
        updatedAt: now,
      });
    }

    case "layout-override":
      return UserPreferencesSchema.parse({
        ...current,
        preferredDensity:
          payload.density !== undefined
            ? payload.density
            : current.preferredDensity,
        preferredLayoutMode:
          payload.layoutMode !== undefined
            ? payload.layoutMode
            : current.preferredLayoutMode,
        preferredNavigationMode:
          payload.navigationMode !== undefined
            ? payload.navigationMode
            : current.preferredNavigationMode,
        updatedAt: now,
      });
  }
}

/**
 * Applies learned user adaptation weights (+3 pinned, -3 dismissed/downvoted, preferred density)
 * to any generated LayoutBlueprint so layouts visibly personalize over time.
 */
export function applyAdaptationWeights(
  blueprint: LayoutBlueprint,
  profile: UserPreferences,
  options?: {
    accessibilityMode?: boolean;
    urgencyLevel?: ActionUrgency;
    prompt?: string;
  }
): LayoutBlueprint {
  const pinnedSet = new Set(profile.pinnedWidgetIds);
  const downvotedSet = new Set(profile.downvotedWidgetIds);
  const dismissedSet = new Set(profile.dismissedWidgetIds);

  const adaptationNotes: string[] = [];
  const boostedIds: string[] = [];
  const penalizedIds: string[] = [];
  const hiddenByDismissal: string[] = [];

  // Track original order to keep sort stable on equal adjusted priorities.
  const indexedWidgets = blueprint.visibleWidgets.map((widget, index) => ({
    widget,
    index,
  }));

  // Resurrect any pinned widgets that were hidden by the base layout.
  const existingVisibleIds = new Set(
    indexedWidgets.map((item) => item.widget.id)
  );
  for (const pinnedId of profile.pinnedWidgetIds) {
    if (!existingVisibleIds.has(pinnedId) && isKnownWidgetId(pinnedId)) {
      const catalogEntry = WIDGET_CATALOG[pinnedId];
      indexedWidgets.push({
        widget: {
          id: pinnedId,
          priority: 6,
          colSpan: catalogEntry.defaultColSpan,
          variant: "full",
          reason: `Promoted from hidden catalog via user pin.`,
        },
        index: indexedWidgets.length,
      });
      existingVisibleIds.add(pinnedId);
    }
  }

  const weightedEntries: Array<{ widget: VisibleWidget; index: number }> = [];

  for (const entry of indexedWidgets) {
    const { widget, index } = entry;
    let adjustedPriority = widget.priority;
    const reasonTags: string[] = [];

    if (pinnedSet.has(widget.id)) {
      adjustedPriority = clampPriority(adjustedPriority + 3);
      reasonTags.push("Pinned +3 priority");
      boostedIds.push(widget.id);
    }

    const isPenalized =
      dismissedSet.has(widget.id) || downvotedSet.has(widget.id);
    if (isPenalized) {
      adjustedPriority = clampPriority(adjustedPriority - 3);
      reasonTags.push(
        dismissedSet.has(widget.id)
          ? "Dismissed -3 priority"
          : "Downvoted -3 priority"
      );
      penalizedIds.push(widget.id);
    } else {
      const thumbsDelta = profile.widgetFeedbackScores[widget.id] ?? 0;
      if (thumbsDelta > 0) {
        const bonus = Math.min(2, thumbsDelta);
        adjustedPriority = clampPriority(adjustedPriority + bonus);
        reasonTags.push(`Upvoted +${bonus}`);
      }
    }

    // Explicitly dismissed widgets are removed from visibleWidgets as long as
    // at least one other widget remains visible.
    if (
      dismissedSet.has(widget.id) &&
      !pinnedSet.has(widget.id) &&
      indexedWidgets.length - hiddenByDismissal.length > 1
    ) {
      hiddenByDismissal.push(widget.id);
      continue;
    }

    const reason =
      reasonTags.length > 0
        ? `${widget.reason} [${reasonTags.join("; ")}]`
        : widget.reason;

    weightedEntries.push({
      widget: {
        ...widget,
        priority: adjustedPriority,
        reason,
      },
      index,
    });
  }

  // Sort strictly by adjusted priority descending, preserving relative order on ties.
  weightedEntries.sort((a, b) => {
    if (b.widget.priority !== a.widget.priority) {
      return b.widget.priority - a.widget.priority;
    }
    return a.index - b.index;
  });

  const sortedVisible = weightedEntries.map((item) => item.widget);
  const visibleIdSet = new Set(sortedVisible.map((widget) => widget.id));
  const hiddenWidgetIds = KNOWN_WIDGET_IDS.filter(
    (id) => !visibleIdSet.has(id)
  );

  // Apply preferred density unless accessibilityMode requires spacious padding.
  let nextDensity = blueprint.density;
  if (profile.preferredDensity && !options?.accessibilityMode) {
    if (profile.preferredDensity !== blueprint.density) {
      nextDensity = profile.preferredDensity;
      adaptationNotes.push(`Preferred density: ${profile.preferredDensity}`);
    }
  }

  // Apply preferred navigation override if set and not forcing stage-stepper.
  let nextNavigation = blueprint.navigationMode;
  if (
    profile.preferredNavigationMode &&
    blueprint.layoutMode !== "investigation-flow" &&
    blueprint.layoutMode !== "accessibility-wizard"
  ) {
    if (profile.preferredNavigationMode !== blueprint.navigationMode) {
      nextNavigation = profile.preferredNavigationMode;
      adaptationNotes.push(
        `Navigation override: ${profile.preferredNavigationMode}`
      );
    }
  }

  if (boostedIds.length > 0) {
    adaptationNotes.push(`Pinned boost (+3): ${boostedIds.join(", ")}`);
  }
  if (penalizedIds.length > 0) {
    adaptationNotes.push(`Deprioritized (-3): ${penalizedIds.join(", ")}`);
  }
  if (hiddenByDismissal.length > 0) {
    adaptationNotes.push(`Dismissed: ${hiddenByDismissal.join(", ")}`);
  }

  const adaptationSummary =
    adaptationNotes.length > 0
      ? `${blueprint.adaptationSummary} Personalized via user adaptation: ${adaptationNotes.join(" | ")}.`
      : blueprint.adaptationSummary;

  return {
    ...blueprint,
    density: nextDensity,
    navigationMode: nextNavigation,
    visibleWidgets: sortedVisible,
    hiddenWidgetIds,
    adaptationSummary,
  };
}

/**
 * Browser localStorage helper to hydrate client adaptation state cleanly.
 */
export function loadClientAdaptationProfile(): UserPreferences {
  if (typeof window === "undefined") {
    return DEFAULT_USER_PREFERENCES;
  }

  try {
    const raw = window.localStorage.getItem(ADAPTATION_STORAGE_KEY);
    if (!raw) return DEFAULT_USER_PREFERENCES;
    const parsed = UserPreferencesSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : DEFAULT_USER_PREFERENCES;
  } catch {
    return DEFAULT_USER_PREFERENCES;
  }
}

/**
 * Browser localStorage helper to persist synced adaptation preferences on client.
 */
export function saveClientAdaptationProfile(profile: UserPreferences): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(
      ADAPTATION_STORAGE_KEY,
      JSON.stringify(profile)
    );
  } catch {
    // Ignore storage quota or private-browsing errors cleanly.
  }
}

/**
 * Browser localStorage helper to clear persisted adaptation state.
 */
export function clearClientAdaptationProfile(): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.removeItem(ADAPTATION_STORAGE_KEY);
  } catch {
    // Ignore storage access errors cleanly.
  }
}
