import type { Metadata } from "next";
import { ToolPage } from "@/components/ToolPage";
import { TOOLS } from "@/lib/content";

const t = TOOLS.username;

export const metadata: Metadata = {
  title: t.title,
  description: t.description,
  alternates: { canonical: t.path },
  openGraph: { title: t.title, description: t.description, url: t.path },
  twitter: { title: t.title, description: t.description },
};

export default function Page() {
  return <ToolPage tool="username" />;
}
