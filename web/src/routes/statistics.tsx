import { createFileRoute } from "@tanstack/react-router";

import { StatisticsScreen } from "@/pages/StatisticsScreen";

export const Route = createFileRoute("/statistics")({ component: StatisticsScreen, ssr: false });
