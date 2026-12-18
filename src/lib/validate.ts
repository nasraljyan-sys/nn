export type Validator = (value: string) => string | null;

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;
// Accepts Arabic-Indic digits too, e.g. ٠٥٥...
const toLatinDigits = (v: string) =>
  v.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

export const normalizeDigits = toLatinDigits;

export function normalizeUrl(value: string): string {
  const v = value.trim();
  if (!v) return v;
  return /^https?:\/\//i.test(v) ? v : `https://${v}`;
}

function isUrl(value: string): boolean {
  try {
    const url = new URL(normalizeUrl(value));
    return /^https?:$/.test(url.protocol) && url.hostname.includes(".") && !/\s/.test(value.trim());
  } catch {
    return false;
  }
}

export const required =
  (message: string): Validator =>
  (v) =>
    v.trim() ? null : message;

export const minLength =
  (n: number, message: string): Validator =>
  (v) =>
    v.trim().length >= n ? null : message;

export const email: Validator = (v) =>
  EMAIL.test(v.trim()) ? null : "اكتب بريدًا إلكترونيًا صحيحًا، مثل name@example.com";

export const url: Validator = (v) =>
  isUrl(v) ? null : "اكتب رابطًا صحيحًا، مثل https://youtube.com/@yourchannel";

export const optionalUrl: Validator = (v) => (v.trim() ? url(v) : null);

export const contact: Validator = (v) => {
  const value = toLatinDigits(v.trim());
  if (EMAIL.test(value)) return null;
  const digits = value.replace(/[\s\-()+]/g, "");
  if (/^\d{8,15}$/.test(digits)) return null;
  return "اكتب رقم جوال صحيحًا أو بريدًا إلكترونيًا نتواصل معك عليه";
};

export const optionalBudget: Validator = (v) => {
  const value = toLatinDigits(v.trim()).replace(/[,٬\s]/g, "");
  if (!value) return null;
  if (!/^\d+$/.test(value) || Number(value) < 1) return "اكتب الميزانية بالأرقام فقط، مثل 5000";
  if (Number(value) > 100000000) return "المبلغ أكبر من الحد المسموح في النموذج";
  return null;
};

export const all =
  (...validators: Validator[]): Validator =>
  (v) => {
    for (const validate of validators) {
      const error = validate(v);
      if (error) return error;
    }
    return null;
  };
