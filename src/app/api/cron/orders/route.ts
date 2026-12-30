import { createHash, timingSafeEqual } from "node:crypto";
import { syncOverdueOrders } from "@/lib/orders";

/**
 * Vercel calls this on the schedule in vercel.json, with
 * `Authorization: Bearer <CRON_SECRET>`. Daily is the most its Hobby plan
 * allows; about every 10 minutes is better where the plan permits.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const given = request.headers.get("authorization") ?? "";
  if (!secret || !timingSafeEqual(hash(given), hash(`Bearer ${secret}`))) {
    return new Response("Unauthorized", { status: 401 });
  }

  const result = await syncOverdueOrders();
  return Response.json(result, { status: result.failed > 0 ? 500 : 200 });
}

/** Gives both values the same length, which timingSafeEqual needs. */
function hash(value: string) {
  return createHash("sha256").update(value).digest();
}
