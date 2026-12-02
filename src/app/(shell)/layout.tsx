import { Suspense } from "react";
import { OnboardingGate } from "@/features/onboarding/onboarding-gate";
import { AppShell } from "@/features/shell/app-shell";

export default function ShellLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell>
      <Suspense fallback={null}>
        <OnboardingGate />
      </Suspense>
      {children}
    </AppShell>
  );
}
