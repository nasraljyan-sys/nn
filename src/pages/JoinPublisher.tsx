import RequestForm, { type FieldDef } from "../components/RequestForm";
import { all, email, minLength, normalizeUrl, optionalUrl, required, url } from "../lib/validate";

const countries = [
  "السعودية", "الإمارات", "الكويت", "قطر", "البحرين", "عُمان", "مصر", "الأردن", "العراق", "لبنان",
  "سوريا", "فلسطين", "اليمن", "ليبيا", "تونس", "الجزائر", "المغرب", "السودان", "موريتانيا", "دولة أخرى",
];

const fields: FieldDef[] = [
  { name: "name", label: "الاسم", autoComplete: "name", validate: all(required("اكتب اسمك"), minLength(2, "الاسم قصير جدًا")) },
  { name: "country", label: "البلد", kind: "select", options: countries, autoComplete: "country-name", validate: required("اختر بلدك") },
  {
    name: "email",
    label: "البريد الإلكتروني",
    kind: "email",
    inputMode: "email",
    autoComplete: "email",
    ltr: true,
    placeholder: "name@example.com",
    validate: all(required("اكتب بريدك الإلكتروني"), email),
  },
  {
    name: "platform",
    label: "المنصة الأساسية",
    kind: "select",
    options: ["TikTok", "Instagram Reels", "YouTube Shorts", "منصة أخرى"],
    validate: required("اختر المنصة اللي تنشر عليها أكثر"),
  },
  {
    name: "account_url",
    label: "رابط الحساب",
    kind: "url",
    inputMode: "url",
    ltr: true,
    placeholder: "https://",
    validate: all(required("ضع رابط حسابك على المنصة"), url),
  },
  {
    name: "portfolio_url",
    label: "رابط أمثلة الأعمال",
    kind: "url",
    inputMode: "url",
    ltr: true,
    optional: true,
    hint: "مجلد أو صفحة فيها مقاطع سبق سويتها.",
    placeholder: "https://",
    validate: optionalUrl,
  },
];

export default function JoinPublisher() {
  return (
    <RequestForm
      formId="publisher"
      table="publisher_applications"
      eyebrow="انضم كناشر"
      title="تصنع مقاطع قصيرة؟ انضم لحملاتنا"
      description="سجّل بياناتك وحسابك، ونتواصل معك عند توفر حملة تناسب محتواك وجمهورك."
      notes={[
        "الفريق يراجع كل طلبات الانضمام.",
        "نتواصل مع الناشرين عند توفر حملة مناسبة، والتسجيل ما يعني مشاركة فورية.",
        "تفاصيل كل حملة وشروطها توصلك قبل ما تبدأ.",
      ]}
      fields={fields}
      submitLabel="أرسل طلب الانضمام"
      successTitle="استلمنا طلب انضمامك"
      successBody="الفريق يراجع طلبات الانضمام، ونتواصل معك على بريدك عند توفر حملة مناسبة."
      toRow={(v) => ({
        name: String(v.name).trim(),
        country: String(v.country),
        email: String(v.email).trim(),
        platform: String(v.platform),
        account_url: normalizeUrl(String(v.account_url)),
        portfolio_url: String(v.portfolio_url ?? "").trim() ? normalizeUrl(String(v.portfolio_url)) : null,
      })}
    />
  );
}
