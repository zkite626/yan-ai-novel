import { APP_NAME, APP_VERSION, DATA_ROOT } from "@/lib/config";

export async function GET() {
  return Response.json({
    ok: true,
    name: APP_NAME,
    version: APP_VERSION,
    dataRoot: DATA_ROOT,
  });
}
