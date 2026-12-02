import { createFileRoute } from "@tanstack/react-router";

import { CompletionScreen } from "@/pages/CompletionScreen";

export const Route = createFileRoute("/complete")({ component: CompletionScreen, ssr: false });
