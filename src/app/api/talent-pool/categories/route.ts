import { NextResponse } from "next/server";
import { getCategorySummaries } from "@/lib/talent-pool";
import { serverError } from "@/lib/api-utils";

export async function GET() {
  try {
    const categories = await getCategorySummaries();
    return NextResponse.json({ categories });
  } catch (err) {
    return serverError(err);
  }
}
