import { createHash, timingSafeEqual } from "node:crypto";
import { syncOverdueOrders } from "@/lib/orders";

/** Call about every 10 minutes with `Authorization: Bearer <CRON_SECRET>`. */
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
