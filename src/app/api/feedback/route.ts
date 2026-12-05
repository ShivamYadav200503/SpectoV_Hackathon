import { NextRequest } from "next/server";
import {
  FeedbackActionSchema,
  readAdaptationStore,
  recordFeedbackAction,
} from "@/lib/adaptationStore";

export async function GET() {
  const profile = await readAdaptationStore();
  return Response.json({ ok: true, profile }, { status: 200 });
}

export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return Response.json(
      { error: "Invalid JSON payload in /api/feedback request." },
      { status: 400 }
    );
  }

  const parsed = FeedbackActionSchema.safeParse(rawBody);
  if (!parsed.success) {
    return Response.json(
      {
        error: "Invalid feedback payload.",
        details: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 }
    );
  }

  const updatedProfile = await recordFeedbackAction(parsed.data);

  return Response.json(
    {
      ok: true,
      recordedAction: parsed.data.action,
      profile: updatedProfile,
    },
    { status: 200 }
  );
}
