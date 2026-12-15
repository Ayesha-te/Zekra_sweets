import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Gift, Snowflake, X } from "lucide-react";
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
        aria-labelledby="christmas-popup-title"
        onClick={(event) => event.stopPropagation()}
        className="relative w-full max-w-md overflow-hidden rounded-[2rem] border border-gold-soft/60 bg-cream text-center shadow-elegant"
      >
        <button
          type="button"
          autoFocus
          onClick={() => setOpen(false)}
          aria-label="Close Christmas offer"
          className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-cream/90 text-foreground transition hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="bg-gradient-gold px-6 pb-8 pt-9 text-primary-foreground">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-cream/95 text-primary shadow-glass">
            <Gift className="h-8 w-8" />
          </div>
          <p className="mt-4 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.28em] text-gold-soft">
            <Snowflake className="h-3.5 w-3.5" /> Merry Christmas <Snowflake className="h-3.5 w-3.5" />
          </p>
          <h2 id="christmas-popup-title" className="mt-3 font-display text-4xl leading-tight">
            Buy 1, Get 1 Free
          </h2>
          <p className="mt-2 text-sm font-semibold text-primary-foreground/90">on every product, for everyone</p>
        </div>

        <div className="px-6 pb-7 pt-6">
          <p className="text-sm leading-relaxed text-foreground/80">
            A little Christmas gift hamper from our kitchen. Pick any cookies, rusks, sweets or puffs and the same
            quantity is added to your bag free. Keep them or gift them.
          </p>
          {endText && <p className="mt-3 text-sm font-bold text-primary">Valid until {endText}.</p>}
          <Link
            to="/products"
            onClick={() => setOpen(false)}
            className="mt-5 inline-flex w-full items-center justify-center rounded-full bg-gradient-gold px-6 py-3.5 text-base font-bold text-primary-foreground shadow-glow transition-transform hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Shop the Christmas offer
          </Link>
          <p className="mt-3 text-xs text-muted-foreground">
            Free delivery in Dubai, Sharjah &amp; Ajman on orders of AED 35+.
          </p>
        </div>
      </div>
    </div>
  );
}
