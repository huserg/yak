import { EnvProvider } from "@/lib/env/store";

export default function EnvLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <EnvProvider>{children}</EnvProvider>;
}
