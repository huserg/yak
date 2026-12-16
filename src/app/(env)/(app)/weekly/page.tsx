import { Suspense } from "react";
import { WeeklyScreen } from "@/components/screens/weekly-screen";

export default function Page() {
  return (
    <Suspense>
      <WeeklyScreen />
    </Suspense>
  );
}
