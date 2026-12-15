import { AppShell } from "@/components/app-shell";
import { EnvProvider } from "@/lib/env/store";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <EnvProvider>
      <AppShell>{children}</AppShell>
    </EnvProvider>
  );
}
