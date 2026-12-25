import { createFileRoute } from "@tanstack/react-router";
import { APK_BASE64 } from "@/lib/apk-base64";

// GET /download/apk — serves the fusioniuApi Android app (v1.0), a WebView
// wrapper of this live website, so website updates appear in the app
// automatically. The APK is stored in the repo as base64 text
// (src/lib/apk-base64.ts) because the push flow only accepts UTF-8; it is
// decoded once here and sent as a normal APK download.
const apk = Buffer.from(APK_BASE64, "base64");

export const Route = createFileRoute("/download/apk")({
  server: {
    handlers: {
      GET: async () =>
        new Response(apk, {
          headers: {
            "Content-Type": "application/vnd.android.package-archive",
            "Content-Disposition": 'attachment; filename="FusioniuApi.apk"',
            "Content-Length": String(apk.length),
            "Cache-Control": "public, max-age=86400",
          },
        }),
    },
  },
});
