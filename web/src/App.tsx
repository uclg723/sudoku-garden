/**
 * Root application: providers + routes.
 *
 * Provider order: QueryClient (top-level) → SettingsProvider → StatsProvider
 * → GameProvider (depends on Stats) → routes.
 *
 * The SettingsProvider injects theme tokens as inline CSS variables on its
 * root wrapper, so every screen below inherits the active theme.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

import { GameProvider } from "@/hooks/useGame";
import { SettingsProvider, useSettings } from "@/hooks/useSettings";
import { StatsProvider } from "@/hooks/useStats";

import { HomeScreen } from "@/pages/HomeScreen";
import { DifficultyScreen } from "@/pages/DifficultyScreen";
import { GameScreen } from "@/pages/GameScreen";
import { CompletionScreen } from "@/pages/CompletionScreen";
import { StatisticsScreen } from "@/pages/StatisticsScreen";
import { SettingsScreen } from "@/pages/SettingsScreen";
import { TutorialScreen } from "@/pages/TutorialScreen";
import NotFound from "@/pages/NotFound";

const queryClient = new QueryClient();

function ThemedShell({ children }: { children: React.ReactNode }) {
  const { themeStyle } = useSettings();
  return (
    <div style={themeStyle} className="min-h-dvh bg-background text-foreground">
      {children}
    </div>
  );
}

function TutorialGate({ children }: { children: React.ReactNode }) {
  // Show the tutorial on first visit, but only at "/", and only once.
  // Implemented per-route to avoid a flash; the HomeScreen decides.
  return <>{children}</>;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <SettingsProvider>
          <StatsProvider>
            <GameProvider>
              <ThemedShell>
                <TutorialGate>
                  <Routes>
                    <Route path="/" element={<HomeScreen />} />
                    <Route path="/difficulty" element={<DifficultyScreen />} />
                    <Route path="/game" element={<GameScreen />} />
                    <Route path="/complete" element={<CompletionScreen />} />
                    <Route path="/statistics" element={<StatisticsScreen />} />
                    <Route path="/settings" element={<SettingsScreen />} />
                    <Route path="/tutorial" element={<TutorialScreen />} />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </TutorialGate>
              </ThemedShell>
            </GameProvider>
          </StatsProvider>
        </SettingsProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
