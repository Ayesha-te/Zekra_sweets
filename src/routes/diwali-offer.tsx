import { createFileRoute, redirect } from "@tanstack/react-router";

// The Diwali offer has ended. Old links (ads, emails, shared messages) go to the shop.
export const Route = createFileRoute("/diwali-offer")({
  beforeLoad: ({ location }) => {
    throw redirect({ href: `/products${location.searchStr || ""}`, statusCode: 302 });
  },
});
