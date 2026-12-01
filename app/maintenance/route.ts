import { redirect } from "next/navigation";
import { isMaintenanceMode, maintenanceResponse } from "@/lib/maintenance";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isMaintenanceMode())) redirect("/");
  return maintenanceResponse();
}
