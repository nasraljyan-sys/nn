import { useEffect, useState } from "react";
import { ArrowUpLeft, Menu, X } from "lucide-react";
import Logo from "./Logo";
import type { Page } from "../lib/router";
import { moreClips } from "../data/clips";

const links = [
  ...(moreClips.length > 0 ? [{ href: "#clips", label: "نماذج مقاطع" }] : []),
  { href: "#how", label: "كيف نشتغل" },
  { href: "#who", label: "لمن الخدمة" },
  { href: "#paths", label: "للعملاء والناشرين" },
  { href: "#faq", label: "أسئلة شائعة" },
];

export default function Header({ page }: { page: Page }) {
  const [open, setOpen] = useState(false);

  // Close the mobile menu whenever the visitor navigates.
  useEffect(() => {
    const close = () => setOpen(false);
    window.addEventListener("hashchange", close);
    return () => window.removeEventListener("hashchange", close);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-bg/80 backdrop-blur-md">
      <div className="container-x flex h-[4.5rem] items-center justify-between gap-4">
        <a href="#top" aria-label="Clip Mode، الصفحة الرئيسية" className="flex min-h-11 shrink-0 items-center">
          <Logo className="h-6 sm:h-8" />
        </a>

        <nav aria-label="التنقل الرئيسي" className="hidden items-center gap-2 lg:flex">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="rounded-full px-3.5 py-2 text-[0.95rem] font-medium text-muted transition-colors hover:text-ink"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href="#join-publisher"
            aria-current={page === "join-publisher" ? "page" : undefined}
            className="hidden rounded-full px-4 py-2 text-[0.95rem] font-semibold text-ink transition-colors hover:text-accent sm:inline-flex"
          >
            انضم كناشر
          </a>
          <a
            href="#request-campaign"
            aria-current={page === "request-campaign" ? "page" : undefined}
            className="btn btn-primary min-h-11 gap-2 px-5 py-1 text-[0.95rem] sm:pe-1.5"
          >
            اطلب حملة
            <span className="btn-arrow hidden sm:flex">
              <ArrowUpLeft aria-hidden="true" className="size-4" />
            </span>
          </a>
          <button
            type="button"
            className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-white/15 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "إغلاق القائمة" : "فتح القائمة"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X aria-hidden="true" className="size-5" /> : <Menu aria-hidden="true" className="size-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-menu" aria-label="قائمة الجوال" className="border-t border-white/[0.06] bg-bg lg:hidden">
          <ul className="container-x flex flex-col py-3">
            {[...links, { href: "#join-publisher", label: "انضم كناشر" }].map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="flex min-h-12 items-center border-b border-white/[0.06] text-base font-medium last:border-0"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
