import { createFileRoute } from "@tanstack/react-router";

import { GameScreen } from "@/pages/GameScreen";

export const Route = createFileRoute("/game")({ component: GameScreen, ssr: false });
