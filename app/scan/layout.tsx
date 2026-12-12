import type { Metadata } from "next";
import { PRIVATE_METADATA } from "@/lib/pageGate";

export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Results" };

export default function ScanLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
