import { createFileRoute } from "@tanstack/react-router";

import { TutorialScreen } from "@/pages/TutorialScreen";

export const Route = createFileRoute("/tutorial")({ component: TutorialScreen });
