import { defineMiddleware } from "astro:middleware";
import { sessionEmail } from "@/lib/auth";

const privateHeaders = { "Cache-Control": "private, no-store" };

function isDashboardPath(path: string) {
  return path === "/dashboard" || path.startsWith("/dashboard/");
}

export const onRequest = defineMiddleware(async (context, next) => {
  if (
    !isDashboardPath(context.routePattern) &&
    !isDashboardPath(context.url.pathname)
  ) {
    return next();
  }

  const email = sessionEmail(context.cookies);
  if (!email) {
    return new Response(null, {
      status: 307,
      headers: { ...privateHeaders, Location: "/login" },
    });
  }

  context.locals.sessionEmail = email;
  const response = await next();
  response.headers.set("Cache-Control", privateHeaders["Cache-Control"]);
  return response;
});
