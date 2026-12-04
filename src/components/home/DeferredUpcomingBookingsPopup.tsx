"use client";

import { lazy, Suspense, useEffect, useState } from "react";
import { useBranch } from "@/context/BranchContext";
import { getSavedClient } from "@/lib/clientStorage";

const UpcomingBookingsPopup = lazy(() => import("./HomeUpcomingBookingsPopup"));

/** First-time visitors never need the private booking reminder UI. */
export default function DeferredUpcomingBookingsPopup() {
  const { selectedBranch, branches, isLoadingBranches } = useBranch();
  const branchCode = selectedBranch?.branchCode ?? branches[0]?.branchCode;
  const [hasSavedPhone, setHasSavedPhone] = useState(false);

  useEffect(() => {
    const phone = getSavedClient()?.phone;
    setHasSavedPhone(typeof phone === "string" && phone.trim().length > 0);
  }, [branchCode, isLoadingBranches]);

  if (!hasSavedPhone) return null;

  return (
    <Suspense fallback={null}>
      <UpcomingBookingsPopup />
    </Suspense>
  );
}
