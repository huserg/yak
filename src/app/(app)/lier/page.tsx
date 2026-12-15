import { Suspense } from "react";
import { LierScreen } from "@/components/screens/lier-screen";

export default function Page() {
  return (
    <Suspense>
      <LierScreen />
    </Suspense>
  );
}
