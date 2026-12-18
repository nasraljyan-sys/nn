import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { drafts, type Draft } from "../lib/drafts";
import { failureMessage, isBackendConfigured, submitRow, SubmitError, type SubmitFailure, type Table } from "../lib/submit";
import type { Validator } from "../lib/validate";

/*
  Two-column form section adapted from the "Contact Form" block on 21st.dev (kevingirelli/contact-form):
  intro and notes on one side, the form in a card on the other, with pending, success and error states.
  Changes for Clip Mode: Arabic RTL, per-field validation messages, values kept after a failed send,
  and a success message shown only after the data service confirms the save.
*/
export interface FieldDef {
  name: string;
  label: string;
  kind?: "text" | "email" | "url" | "textarea" | "select" | "checkbox";
  optional?: boolean;
  hint?: string;
  placeholder?: string;
  options?: string[];
  autoComplete?: string;
  inputMode?: "text" | "email" | "url" | "numeric" | "tel";
  /** Left-to-right content such as links, emails and numbers. */
  ltr?: boolean;
  suffix?: string;
  validate?: Validator;
  /** Name of a checkbox field that, when ticked, disables and skips this field. */
  disabledBy?: string;
}

interface Props {
  formId: string;
  table: Table;
  eyebrow: string;
  title: string;
  description: string;
  notes: string[];
  fields: FieldDef[];
  submitLabel: string;
  successTitle: string;
  successBody: string;
  toRow: (values: Draft) => Record<string, unknown>;
  aside?: ReactNode;
}

type Status = "idle" | "pending" | "success" | "error";

export default function RequestForm(props: Props) {
  const { formId, fields } = props;
  const uid = useId();
  const [values, setValues] = useState<Draft>(() => ({ ...drafts[formId] }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Status>("idle");
  const [failure, setFailure] = useState<SubmitFailure | null>(null);
  const [invalidCount, setInvalidCount] = useState(0);
  const successRef = useRef<HTMLDivElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const trapRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (status === "success") successRef.current?.focus();
    if (status === "error") alertRef.current?.focus();
  }, [status]);

  const fieldId = (name: string) => `${formId}-${name}`;
  const text = (name: string) => String(values[name] ?? "");
  const isDisabled = (f: FieldDef) => Boolean(f.disabledBy && values[f.disabledBy]);

  function errorFor(f: FieldDef, current: Draft): string | null {
    if (f.kind === "checkbox") return null;
    if (f.disabledBy && current[f.disabledBy]) return null;
    return f.validate ? f.validate(String(current[f.name] ?? "")) : null;
  }

  function update(name: string, value: string | boolean) {
    const next = { ...values, [name]: value };
    setValues(next);
    drafts[formId] = next;
    // Once a field has an error, re-check it as the visitor fixes it.
    const dependants = fields.filter((f) => f.name === name || f.disabledBy === name);
    if (dependants.some((f) => errors[f.name])) {
      const nextErrors = { ...errors };
      for (const f of dependants) {
        const message = errorFor(f, next);
        if (message) nextErrors[f.name] = message;
        else delete nextErrors[f.name];
      }
      setErrors(nextErrors);
    }
  }

  function validateOne(f: FieldDef) {
    const message = errorFor(f, values);
    setErrors((prev) => {
      const next = { ...prev };
      if (message) next[f.name] = message;
      else delete next[f.name];
      return next;
    });
  }

  async function send() {
    setStatus("pending");
    setFailure(null);
    try {
      await submitRow(props.table, props.toRow(values));
      delete drafts[formId];
      setValues({});
      setStatus("success");
    } catch (err) {
      setFailure(err instanceof SubmitError ? err.kind : "rejected");
      setStatus("error");
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (status === "pending") return;
    if (trapRef.current?.value) return; // filled only by bots

    const found: Record<string, string> = {};
    for (const f of fields) {
      const message = errorFor(f, values);
      if (message) found[f.name] = message;
    }
    setErrors(found);
    const names = Object.keys(found);
    setInvalidCount(names.length);
    if (names.length) {
      setStatus("idle");
      document.getElementById(fieldId(names[0]))?.focus();
      return;
    }
    void send();
  }

  const pending = status === "pending";

  return (
    <section aria-labelledby={`${uid}-title`} className="relative overflow-hidden py-12 sm:py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[30rem]"
        style={{ background: "radial-gradient(55% 60% at 50% 0%, rgba(86,66,230,0.28) 0%, transparent 100%)" }}
      />
      <div className="container-x relative grid gap-10 lg:grid-cols-[5fr_6fr] lg:gap-16">
        <div>
          <p className="eyebrow">{props.eyebrow}</p>
          <h1 id={`${uid}-title`} className="mt-4 text-4xl leading-[1.25] font-bold text-balance sm:text-5xl sm:leading-[1.2]">
            {props.title}
          </h1>
          <p className="mt-4 text-lg text-muted">{props.description}</p>
          <ul className="mt-8 flex flex-col gap-3">
            {props.notes.map((note) => (
              <li key={note} className="flex items-start gap-3 text-[0.98rem]">
                <CheckCircle2 aria-hidden="true" className="mt-1 size-5 shrink-0 text-accent" />
                <span>{note}</span>
              </li>
            ))}
          </ul>
          {props.aside}
        </div>

        <div className="card p-5 sm:p-8">
          {status === "success" ? (
            <div ref={successRef} tabIndex={-1} role="status" className="py-8 text-center outline-none">
              <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-ok-soft text-ok">
                <CheckCircle2 aria-hidden="true" className="size-8" />
              </span>
              <h2 className="mt-5 text-2xl font-bold">{props.successTitle}</h2>
              <p className="mx-auto mt-3 max-w-md text-muted">{props.successBody}</p>
              <a href="#top" className="btn btn-secondary mt-8">
                العودة للرئيسية
              </a>
            </div>
          ) : (
            <form noValidate onSubmit={onSubmit} aria-busy={pending} className="flex flex-col gap-5">
              {!isBackendConfigured && (
                <p className="rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm text-muted">
                  نسخة معاينة: استقبال الطلبات لم يُربط بعد، فالإرسال لن يحفظ البيانات.
                </p>
              )}

              {invalidCount > 0 && Object.keys(errors).length > 0 && (
                <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
                  راجع الحقول المحددة بالأحمر ثم أعد الإرسال.
                </p>
              )}

              {/* Hidden from people; bots tend to fill it. */}
              <div aria-hidden="true" className="absolute -start-[9999px] size-px overflow-hidden">
                <label>
                  لا تعبّئ هذا الحقل
                  <input ref={trapRef} type="text" name="website" tabIndex={-1} autoComplete="off" />
                </label>
              </div>

              {fields.map((f) => {
                const id = fieldId(f.name);
                const error = errors[f.name];
                const disabled = isDisabled(f) || pending;
                const describedBy = [f.hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined;

                if (f.kind === "checkbox") {
                  return (
                    <label key={f.name} htmlFor={id} className="-mt-2 flex min-h-11 cursor-pointer items-center gap-3 text-[0.98rem]">
                      <input
                        id={id}
                        type="checkbox"
                        className="size-5 cursor-pointer accent-brand-strong"
                        checked={Boolean(values[f.name])}
                        disabled={pending}
                        onChange={(e) => update(f.name, e.target.checked)}
                      />
                      {f.label}
                    </label>
                  );
                }

                const common = {
                  id,
                  name: f.name,
                  disabled,
                  "aria-invalid": error ? true : undefined,
                  "aria-describedby": describedBy,
                  "aria-required": f.optional ? undefined : true,
                  onBlur: () => validateOne(f),
                } as const;

                return (
                  <div key={f.name}>
                    <label htmlFor={id} className="mb-1.5 flex items-baseline justify-between gap-3 text-[0.98rem] font-semibold">
                      <span>{f.label}</span>
                      {f.optional && <span className="text-sm font-normal text-muted">اختياري</span>}
                    </label>

                    {f.kind === "textarea" ? (
                      <textarea
                        {...common}
                        rows={4}
                        className="field-input resize-y"
                        placeholder={f.placeholder}
                        value={text(f.name)}
                        onChange={(e) => update(f.name, e.target.value)}
                      />
                    ) : f.kind === "select" ? (
                      <select {...common} className="field-input cursor-pointer" value={text(f.name)} onChange={(e) => update(f.name, e.target.value)}>
                        <option value="">اختر…</option>
                        {f.options?.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className="relative">
                        <input
                          {...common}
                          type={f.kind === "email" ? "email" : f.kind === "url" ? "url" : "text"}
                          inputMode={f.inputMode}
                          autoComplete={f.autoComplete}
                          dir={f.ltr ? "ltr" : undefined}
                          className={`field-input ${f.ltr ? "text-left placeholder:text-left" : ""} ${f.suffix ? "pr-16" : ""}`}
                          placeholder={f.placeholder}
                          value={text(f.name)}
                          onChange={(e) => update(f.name, e.target.value)}
                        />
                        {f.suffix && (
                          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm text-muted">
                            {f.suffix}
                          </span>
                        )}
                      </div>
                    )}

                    {f.hint && (
                      <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">
                        {f.hint}
                      </p>
                    )}
                    {error && (
                      <p id={`${id}-error`} className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-danger">
                        <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                        {error}
                      </p>
                    )}
                  </div>
                );
              })}

              {status === "error" && failure && (
                <div ref={alertRef} tabIndex={-1} role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-[0.95rem] text-danger outline-none">
                  <p className="font-medium">{failureMessage[failure]}</p>
                </div>
              )}

              <button type="submit" disabled={pending} className="btn btn-primary min-h-14 w-full text-lg">
                {pending && <Loader2 aria-hidden="true" className="size-5 animate-spin motion-reduce:animate-none" />}
                {pending ? "جارٍ الإرسال…" : status === "error" ? "أعد المحاولة" : props.submitLabel}
              </button>
              <p className="text-center text-sm text-muted">نستخدم بياناتك للتواصل معك بخصوص طلبك فقط.</p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
