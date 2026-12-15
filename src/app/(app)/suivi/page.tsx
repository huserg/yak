import { Suspense } from "react";
import { SuiviScreen } from "@/components/screens/suivi-screen";

export default function Page() {
  return (
    <Suspense>
      <SuiviScreen />
    </Suspense>
  );
}
