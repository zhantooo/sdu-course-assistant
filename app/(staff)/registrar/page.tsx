import type { Metadata } from "next";
import { RegistrarConsole } from "@/components/staff/registrar-console";
import { requireSession } from "@/lib/auth/session";
import { dbGetRegistrarSections } from "@/lib/data/staff-source";
import { getEnv } from "@/lib/env";

export const metadata: Metadata = { title: "Registrar" };

export default async function RegistrarPage() {
  await requireSession();
  const sections = await dbGetRegistrarSections(getEnv().SDU_CURRENT_TERM);
  return <RegistrarConsole sections={sections} />;
}
