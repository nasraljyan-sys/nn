import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="container-x flex flex-col gap-8 py-12 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <Logo className="h-8" />
          <p className="mt-3 text-[0.95rem] text-muted">
            وكالة سعودية تحوّل المحتوى الطويل إلى مقاطع قصيرة، وتدير نشرها عبر صناع مقاطع مختارين لكل حملة.
          </p>
        </div>
        <nav aria-label="روابط التذييل">
          <ul className="grid grid-cols-2 gap-x-10 gap-y-1 text-[0.95rem]">
            {[
              ["#how", "كيف نشتغل"],
              ["#who", "لمن الخدمة"],
              ["#faq", "أسئلة شائعة"],
              ["#paths", "للعملاء والناشرين"],
              ["#request-campaign", "اطلب حملة"],
              ["#join-publisher", "انضم كناشر"],
            ].map(([href, label]) => (
              <li key={href}>
                <a href={href} className="flex min-h-11 items-center text-muted transition-colors hover:text-ink">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-line">
        <p className="container-x py-5 text-sm text-muted">
          © {new Date().getFullYear()} <span dir="ltr">Clip Mode</span>. جميع الحقوق محفوظة.
        </p>
      </div>
    </footer>
  );
}
