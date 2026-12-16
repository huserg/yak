import { Suspense } from "react";
import { ProjetScreen } from "@/components/screens/projet-screen";

export default function Page() {
  return (
    <Suspense>
      <ProjetScreen />
    </Suspense>
  );
}
