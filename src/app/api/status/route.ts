import { NextResponse } from "next/server";
import { fetchVaultDashboardState } from "@/lib/vaultServer";

export const dynamic = "force-dynamic";

export async function GET() {
  const payload = await fetchVaultDashboardState();
  return NextResponse.json(payload);
}
