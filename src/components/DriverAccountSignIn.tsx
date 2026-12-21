"use client";

import { useEffect, useState } from "react";
import { DriverCheckoutAccount, type DriverAccount } from "@/components/DriverCheckoutAccount";

export function DriverAccountSignIn() {
  const [driver, setDriver] = useState<DriverAccount | null>(null);

  useEffect(() => {
    if (driver) window.location.href = "/my-account";
  }, [driver]);

  return <DriverCheckoutAccount driver={driver} onSignedIn={setDriver} />;
}
