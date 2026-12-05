import { WebMorphWorkspace } from "@/components/WebMorphWorkspace";
import { compileFallbackBlueprint } from "@/lib/layoutFallback";

export default function HomePage() {
  const initialBlueprint = compileFallbackBlueprint({
    prompt: "",
    deviceContext: { viewportWidth: 1440, isMobile: false },
    urgencyLevel: "normal",
    accessibilityMode: false,
  });

  return <WebMorphWorkspace initialBlueprint={initialBlueprint} />;
}
