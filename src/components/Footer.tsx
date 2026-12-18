import { ArrowUpLeft } from "lucide-react";
import Logo from "./Logo";

const columns = [
  {
    title: "الخدمة",
    links: [
      ["#how", "كيف نشتغل"],
      ["#who", "لمن الخدمة"],
      ["#faq", "أسئلة شائعة"],
    ],
  },
  {
    title: "للعملاء",
    links: [
      ["#paths", "مسار العميل"],
      ["#request-campaign", "اطلب حملة"],
    ],
  },
  {
    title: "للناشرين",
    links: [
      ["#paths", "مسار الناشر"],
      ["#join-publisher", "انضم كناشر"],
    ],
  },
];

export default function Footer() {
  return (
    <footer className="border-t border-line bg-bg">
      <div className="container-x grid gap-12 py-16 lg:grid-cols-[5fr_7fr]">
        <div className="max-w-sm">
          <Logo className="h-8" />
          <p className="mt-4 text-[0.95rem] text-muted">
            وكالة سعودية تحوّل المحتوى الطويل إلى مقاطع قصيرة، وتدير نشرها عبر صناع مقاطع مختارين لكل حملة.
          </p>
          <a href="#request-campaign" className="btn btn-primary mt-6 min-h-11 gap-2 py-1 ps-5 pe-1.5 text-[0.95rem]">
            اطلب حملة
            <span className="btn-arrow">
              <ArrowUpLeft aria-hidden="true" className="size-4" />
            </span>
          </a>
        </div>
        <nav aria-label="روابط التذييل" className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {columns.map((col) => (
            <div key={col.title}>
              <h2 className="text-sm font-semibold text-accent">{col.title}</h2>
              <ul className="mt-3">
                {col.links.map(([href, label]) => (
                  <li key={label}>
                    <a href={href} className="flex min-h-11 items-center text-[0.95rem] text-muted transition-colors hover:text-ink">
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="border-t border-line">
        <p className="container-x py-6 text-sm text-muted">
          © {new Date().getFullYear()} <span dir="ltr">Clip Mode</span>. جميع الحقوق محفوظة.
        </p>
      </div>
    </footer>
  );
}
