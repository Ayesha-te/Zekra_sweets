import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { X } from "lucide-react";
import posterImg from "@/assets/christmas-offer-poster.jpg";
import { formatOfferEnd, useChristmasOffer } from "@/lib/cart";

// Christmas offer popup. It appears on the HOME page only, and only once per visitor:
// the moment it is shown it is remembered (localStorage, with a cookie as backup for in-app browsers
// that clear storage), so it never comes back on reload, on the home page again, or on any other page.
// To show it again for a new offer, change the key below.
const SEEN_KEY = "zekra-christmas-popup-2026";

function hasSeenPopup() {
  try {
    if (window.localStorage.getItem(SEEN_KEY)) return true;
  } catch {
    /* storage blocked - fall through to the cookie */
  }
  try {
    return document.cookie.split("; ").some((part) => part === `${SEEN_KEY}=1`);
  } catch {
    return false;
  }
}

function rememberPopup() {
  try {
    window.localStorage.setItem(SEEN_KEY, "1");
  } catch {
    /* ignore */
  }
  try {
    document.cookie = `${SEEN_KEY}=1; max-age=${60 * 60 * 24 * 60}; path=/; SameSite=Lax`;
  } catch {
    /* ignore */
  }
}

export function PromoPopup() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const offer = useChristmasOffer();
  const [open, setOpen] = useState(false);
  const onHome = pathname === "/";

  useEffect(() => {
    if (!onHome) {
      setOpen(false);
      return;
    }
    if (!offer.open || hasSeenPopup()) return;
    const timer = window.setTimeout(() => {
      if (hasSeenPopup()) return;
      rememberPopup();
      setOpen(true);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [onHome, offer.open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open || !onHome) return null;

  const endText = formatOfferEnd(offer.endsAt);

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-cocoa/60 px-4 backdrop-blur-[2px]"
      onClick={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Christmas Special: Buy 1 Get 1 Free"
        onClick={(event) => event.stopPropagation()}
        className="relative w-full max-w-md overflow-hidden rounded-[1.75rem] border border-gold-soft/60 bg-cream shadow-elegant"
      >
        <button
          type="button"
          autoFocus
          onClick={() => setOpen(false)}
          aria-label="Close Christmas offer"
          className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-cream/95 text-foreground shadow-glass transition hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <X className="h-4 w-4" />
        </button>

        <Link to="/products" onClick={() => setOpen(false)} className="block">
          <img
            src={posterImg}
            alt="Zekra Sweets Christmas Special: Buy 1 Get 1 Free, 100% eggless. Order now."
            width={900}
            height={985}
            className="block h-auto max-h-[72vh] w-full object-contain"
          />
        </Link>

        <div className="px-5 py-4 text-center">
          {endText && (
            <p className="text-sm font-bold text-primary">
              Valid until {endText}. Free items are added to your bag automatically.
            </p>
          )}
          <Link
            to="/products"
            onClick={() => setOpen(false)}
            className="mt-3 inline-flex w-full items-center justify-center rounded-full bg-gradient-gold px-6 py-3 text-base font-bold text-primary-foreground shadow-glow transition-transform hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Shop the Christmas offer
          </Link>
        </div>
      </div>
    </div>
  );
}
