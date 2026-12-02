import { createFileRoute } from "@tanstack/react-router";

import { BattleScreen } from "@/pages/battle/BattleScreen";

export const Route = createFileRoute("/battle")({ component: BattleScreen });
