import { NextResponse } from "next/server";
import { listTemplates } from "@/lib/templates";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  return NextResponse.json({
    templates: listTemplates({
      category: searchParams.get("category"),
      source: searchParams.get("source"),
      q: searchParams.get("q"),
    }),
  });
}
