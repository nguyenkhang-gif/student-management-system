import type { NextRequest } from "next/server";
import { callApiAsUser } from "@/lib/session";

const ALLOWED_PARAMS = ["page", "limit", "role", "search"];
const FORWARDED_STATUSES = [400, 401, 403];

export async function GET(request: NextRequest) {
  const query = new URLSearchParams();
  for (const name of ALLOWED_PARAMS) {
    const value = request.nextUrl.searchParams.get(name);
    if (value) query.set(name, value);
  }

  const result = await callApiAsUser(`/users?${query}`);
  const headers = { "Cache-Control": "private, no-store" };
  if (result.ok) return Response.json(result.data, { headers });

  const status =
    result.kind === "http" && FORWARDED_STATUSES.includes(result.status) ? result.status : 502;
  return Response.json({ message: "Request failed" }, { status, headers });
}
