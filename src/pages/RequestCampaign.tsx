import RequestForm, { type FieldDef } from "../components/RequestForm";
import { all, contact, minLength, normalizeDigits, normalizeUrl, optionalBudget, required, url } from "../lib/validate";

const fields: FieldDef[] = [
  { name: "name", label: "الاسم", autoComplete: "name", validate: all(required("اكتب اسمك"), minLength(2, "الاسم قصير جدًا")) },
  {
    name: "account",
    label: "اسم الحساب أو العلامة",
    placeholder: "مثال: بودكاست كذا أو ‎@account",
    validate: all(required("اكتب اسم حسابك أو علامتك"), minLength(2, "الاسم قصير جدًا")),
  },
  {
    name: "contact",
    label: "وسيلة التواصل",
    hint: "رقم جوال أو واتساب، أو بريد إلكتروني.",
    ltr: true,
    placeholder: "05xxxxxxxx أو name@example.com",
    validate: all(required("اكتب رقم جوال أو بريدًا نتواصل معك عليه"), contact),
  },
  {
    name: "content_url",
    label: "رابط المحتوى",
    kind: "url",
    inputMode: "url",
    ltr: true,
    hint: "رابط قناة، حلقة، أو مجلد فيه المحتوى الطويل.",
    placeholder: "https://",
    validate: all(required("ضع رابط المحتوى اللي تبغى نشتغل عليه"), url),
  },
  {
    name: "goal",
    label: "الهدف من الحملة",
    kind: "textarea",
    placeholder: "مثال: أبغى مقاطع من آخر 5 حلقات توصل لجمهور جديد مهتم بريادة الأعمال.",
    validate: all(required("اكتب هدفك من الحملة"), minLength(10, "اشرح الهدف بجملة أو جملتين على الأقل")),
  },
  {
    name: "budget_sar",
    label: "الميزانية التقريبية",
    optional: true,
    inputMode: "numeric",
    ltr: true,
    suffix: "ريال",
    placeholder: "5000",
    disabledBy: "budget_undecided",
    validate: optionalBudget,
  },
  { name: "budget_undecided", label: "ما حددت الميزانية", kind: "checkbox" },
];

export default function RequestCampaign() {
  return (
    <RequestForm
      formId="campaign"
      table="campaign_requests"
      eyebrow="اطلب حملة"
      title="عرّفنا على محتواك وهدفك"
      description="عبّ النموذج، وفريق Clip Mode يراجع التفاصيل ويتواصل معك لمناقشة الحملة."
      notes={[
        "نتفق معك أولًا على الهدف والمواد المصرّح باستخدامها.",
        "تعبئة النموذج ما تلزمك بشيء، والتكلفة تتحدد بعد مراجعة طلبك.",
        "الميزانية اختيارية، وتقدر تتركها لين نتناقش.",
      ]}
      fields={fields}
      submitLabel="أرسل الطلب"
      successTitle="استلمنا طلبك"
      successBody="فريق Clip Mode بيراجع التفاصيل ويتواصل معك على وسيلة التواصل اللي كتبتها."
      toRow={(v) => {
        const undecided = Boolean(v.budget_undecided);
        const budget = normalizeDigits(String(v.budget_sar ?? "")).replace(/[,٬\s]/g, "");
        return {
          name: String(v.name).trim(),
          account: String(v.account).trim(),
          contact: normalizeDigits(String(v.contact).trim()),
          content_url: normalizeUrl(String(v.content_url)),
          goal: String(v.goal).trim(),
          budget_sar: !undecided && budget ? Number(budget) : null,
          budget_undecided: undecided,
        };
      }}
    />
  );
}
