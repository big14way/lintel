import { useCallback, useEffect, useState } from "react";
import { fetchProject, type OnchainProject } from "./chain";
import { api, loadEvidence, loadProjectRow, type Evidence, type ProjectRow } from "./data";

export function useProject(address: string | null) {
  const [chain, setChain] = useState<OnchainProject | null>(null);
  const [row, setRow] = useState<ProjectRow | null>(null);
  const [evidence, setEvidence] = useState<Evidence[]>([]);
  const [fx, setFx] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!address) return;
    try {
      const [c, r, e] = await Promise.all([fetchProject(address), loadProjectRow(address), loadEvidence(address)]);
      setChain(c);
      setRow(r);
      setEvidence(e);
      setError(null);
      if (r && fx === null) api.fx(r.currency).then((d) => d && setFx(d.rate));
    } catch (e: any) {
      setError(String(e?.message || e));
    } finally {
      setLoading(false);
    }
  }, [address, fx]);

  useEffect(() => {
    setLoading(true);
    reload();
    const t = setInterval(reload, 8000);
    return () => clearInterval(t);
  }, [address]); // eslint-disable-line react-hooks/exhaustive-deps

  return { chain, row, evidence, fx, error, loading, reload };
}
