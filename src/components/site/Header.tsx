import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Gift, Menu, ShoppingBag, X, Truck } from "lucide-react";
import { FREE_DELIVERY_MINIMUM, formatMoney, useCart, useChristmasOffer } from "@/lib/cart";
import logo from "@/assets/log.png";

const nav = [
  { to: "/", label: "Home" },
  { to: "/products", label: "Products" },
  { to: "/reviews", label: "Reviews" },
  { to: "/history", label: "Track Order" },
  { to: "/contact", label: "Contact" },
] as const;

export function Header() {
  const [open, setOpen] = useState(false);
  const cart = useCart();
  const christmas = useChristmasOffer();
  const cartLabel = cart.count > 99 ? "99+" : String(cart.count);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-2 sm:px-6 sm:pt-3">
      <div className="mx-auto mb-2 flex min-h-8 max-w-7xl flex-col items-center justify-center gap-0.5 rounded-full border border-gold-soft/45 bg-cocoa px-4 py-1.5 text-center text-xs font-semibold leading-tight text-cream shadow-glass backdrop-blur-sm sm:flex-row sm:gap-2 sm:text-sm">
        {christmas.open && (
          <span className="flex items-center gap-2 font-bold text-gold-soft">
            <Gift className="h-3.5 w-3.5 shrink-0" />
            Christmas offer: Buy 1 Get 1 Free on every product
          </span>
        )}
        <span className="flex items-center gap-2">
          <Truck className="h-3.5 w-3.5 shrink-0 text-gold-soft" />
          FREE delivery in Ajman, Sharjah & Dubai on orders of AED {FREE_DELIVERY_MINIMUM}+
        </span>
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between rounded-full border border-gold-soft/55 bg-cream/82 px-5 py-3.5 shadow-glass backdrop-blur-sm transition-shadow duration-200 sm:px-6">
        <Link to="/" className="flex items-center gap-2 group">
          <img
            src={logo}
            alt="Zekra Sweets Logo"
            className="h-11 w-11 rounded-full object-cover border border-gold-soft/50 shadow-glow transition-transform group-hover:rotate-12"
          />
          <span className="font-display text-xl font-extrabold text-foreground sm:text-2xl">
            Zekra <span className="text-gradient-gold">Sweets</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: n.to === "/" }}
              activeProps={{ className: "text-primary" }}
              className="rounded-full px-4 py-2.5 text-[15px] font-medium text-foreground/80 transition-colors hover:text-primary story-link"
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to="/cart"
            aria-label={`Open bag with ${cart.count} ${cart.count === 1 ? "item" : "items"}`}
            className="relative flex h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-gold-soft/45 bg-cream/70 px-3 text-foreground backdrop-blur-md transition-colors hover:bg-secondary hover:text-primary"
          >
            <ShoppingBag className="h-4 w-4" />
            {cart.count > 0 && (
              <span className="hidden text-xs font-bold lg:inline">
                {formatMoney(cart.subtotal)}
              </span>
            )}
            {cart.count > 0 && (
              <span className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-cocoa px-1.5 text-[10px] font-bold text-cream shadow-glass">
                {cartLabel}
              </span>
            )}
          </Link>
          <Link
            to="/products"
            className="hidden items-center gap-2 rounded-full bg-gradient-gold px-6 py-3 text-[15px] font-semibold text-primary-foreground shadow-glow transition-transform hover:scale-105 lg:inline-flex"
          >
            Shop Now
          </Link>
          <button
            aria-label="Toggle navigation"
            className="grid h-11 w-11 place-items-center rounded-full border border-gold-soft/45 bg-cream/70 backdrop-blur-md lg:hidden"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="mx-auto mt-2 max-w-7xl lg:hidden">
          <div className="rounded-3xl border border-gold-soft/45 bg-cream/90 p-3 shadow-elegant backdrop-blur-md lg:hidden">
            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                onClick={() => setOpen(false)}
                className="block rounded-2xl px-4 py-3 text-sm font-medium text-foreground/85 hover:bg-secondary"
              >
                {n.label}
              </Link>
            ))}
            <Link
              to="/cart"
              onClick={() => setOpen(false)}
              className="mt-2 flex items-center justify-center gap-2 rounded-2xl border border-gold-soft/50 bg-cream/70 px-4 py-3 text-sm font-semibold text-foreground"
            >
              <ShoppingBag className="h-4 w-4" /> Bag ({cart.count})
            </Link>
            <Link
              to="/products"
              onClick={() => setOpen(false)}
              className="mt-2 flex items-center justify-center gap-2 rounded-2xl bg-gradient-gold px-4 py-3 text-sm font-semibold text-primary-foreground"
            >
              Shop Now
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
