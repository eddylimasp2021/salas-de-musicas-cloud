import { createFileRoute } from "@tanstack/react-router";

/** Cron endpoint: reprocessa a fila de e-mails de permissões com backoff. */
export const Route = createFileRoute("/api/public/hooks/process-notification-emails")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apikey = request.headers.get("apikey");
        if (!apikey || apikey !== process.env.SUPABASE_ANON_KEY) {
          return new Response("Unauthorized", { status: 401 });
        }
        const { processEmailQueue } = await import("@/lib/notifications.server");
        const result = await processEmailQueue(50);
        return Response.json(result);
      },
    },
  },
});