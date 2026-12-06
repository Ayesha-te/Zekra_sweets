import { createFileRoute, redirect } from "@tanstack/react-router";

// The Buy 1 Get 1 offer has ended. Old links (ads, emails, shared messages) go to the shop.
export const Route = createFileRoute("/welcome-back")({
  beforeLoad: ({ location }) => {
    throw redirect({ href: `/products${location.searchStr || ""}`, statusCode: 302 });
  },
});
