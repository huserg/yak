import { Suspense } from "react";
import { RechercheScreen } from "@/components/screens/recherche-screen";

export default function Page() {
  return (
    <Suspense>
      <RechercheScreen />
    </Suspense>
  );
}
