import { createFileRoute } from "@tanstack/react-router";

import { DifficultyScreen } from "@/pages/DifficultyScreen";

export const Route = createFileRoute("/difficulty")({ component: DifficultyScreen });
