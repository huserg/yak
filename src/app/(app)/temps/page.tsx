import { Suspense } from "react";
import { TempsScreen } from "@/components/screens/temps-screen";

export default function Page() {
  return (
    <Suspense>
      <TempsScreen />
    </Suspense>
  );
}
