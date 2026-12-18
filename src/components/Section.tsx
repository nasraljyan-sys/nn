import type { ReactNode } from "react";
import { useReveal } from "../lib/useReveal";

interface Props {
  id: string;
  eyebrow: string;
  title: string;
  lead?: string;
  tone?: "plain" | "surface";
  children: ReactNode;
}

export default function Section({ id, eyebrow, title, lead, tone = "plain", children }: Props) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`py-20 sm:py-28 ${tone === "surface" ? "border-y border-line bg-surface" : ""}`}
    >
      <div ref={ref} className="reveal container-x">
        <div className="mb-12 max-w-2xl">
          <p className="eyebrow">{eyebrow}</p>
          <h2 id={`${id}-title`} className="section-title mt-2">
            {title}
          </h2>
          {lead && <p className="mt-4 text-lg text-muted">{lead}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}
