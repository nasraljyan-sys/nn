import type { ReactNode } from "react";
import { useReveal } from "../lib/useReveal";

interface Props {
  id: string;
  eyebrow: string;
  title: ReactNode;
  lead?: string;
  children: ReactNode;
}

export default function Section({ id, eyebrow, title, lead, children }: Props) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="border-t border-line py-20 sm:py-28">
      <div ref={ref} className="reveal container-x">
        <div className="mb-12 max-w-3xl sm:mb-14">
          <p className="eyebrow">{eyebrow}</p>
          <h2 id={`${id}-title`} className="section-title mt-4">
            {title}
          </h2>
          {lead && <p className="mt-5 max-w-2xl text-lg text-muted">{lead}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}
