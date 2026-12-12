import type { PageGate } from "@/lib/pageGate";
import { HumanCheck } from "./HumanCheck";

export function GateView({ gate }: { gate: Exclude<PageGate, { ok: true }> }) {
  if (gate.reason === "human") return <HumanCheck siteKey={gate.siteKey} />;
  return (
    <div className="notice err" style={{ marginTop: 28 }}>
      <strong>Slow down a little.</strong> You have hit the lookup rate limit for your network. Try again in about{" "}
      {Math.max(1, Math.ceil(gate.retryAfterSec / 60))} minute(s). Limits keep the service fair and discourage bulk profiling.
    </div>
  );
}
