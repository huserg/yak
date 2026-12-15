import { Suspense } from "react";
import { SemaineScreen } from "@/components/screens/semaine-screen";

export default function Page() {
  return (
    <Suspense>
      <SemaineScreen />
    </Suspense>
  );
}
