import { cookies } from "next/headers";
import { ReglagesScreen } from "@/components/screens/reglages-screen";

export const dynamic = "force-dynamic";

export default async function Page() {
  const isDark = (await cookies()).get("pos_theme")?.value === "dark";
  return <ReglagesScreen isDark={isDark} />;
}
