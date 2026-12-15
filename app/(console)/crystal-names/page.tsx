"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ApexPageHeader } from "@/components/apex/layout/ApexPageHeader";
import { ApexPageLoader } from "@/components/apex/ApexPageLoader";
import { ApexCrystalNames } from "@/components/apex/crystal/ApexCrystalNames";
import {
  fetchCrystalNames,
  fetchCrystalProposals,
  type CrystalNameRow,
  type CrystalProposalRow,
} from "@/lib/apex/actions";

export default function CrystalNamesPage() {
  const [names, setNames] = useState<CrystalNameRow[] | null>(null);
  const [proposals, setProposals] = useState<CrystalProposalRow[]>([]);

  const reload = useCallback(async () => {
    try {
      const [nextNames, nextProposals] = await Promise.all([
        fetchCrystalNames(),
        fetchCrystalProposals(),
      ]);
      setNames(nextNames);
      setProposals(nextProposals);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not load crystal names");
      setNames((current) => current ?? []);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- mount fetch into local state
    void reload();
  }, [reload]);

  if (names === null) {
    return <ApexPageLoader label="Loading crystal names…" />;
  }

  return (
    <div className="space-y-8">
      <ApexPageHeader
        title="Crystal names"
        description="The approved item names every store picks from when registering stock. Names a store types that are not on the list wait here for a decision."
        breadcrumbs={[{ label: "Crystal names" }]}
      />
      <ApexCrystalNames
        names={names}
        proposals={proposals}
        onChanged={() => void reload()}
      />
    </div>
  );
}
