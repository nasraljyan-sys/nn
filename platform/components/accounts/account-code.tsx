/** The code that proves an account: large, and read left to right in both languages. */
export function AccountCode({ label, code }: { label: string; code: string }) {
  return (
    <p className="flex flex-col items-start gap-1 rounded-control bg-blue-100 px-4 py-3">
      <span className="text-label text-muted">{label}</span>
      <span className="num text-[22px] leading-tight font-black select-all">
        <bdi dir="ltr">{code}</bdi>
      </span>
    </p>
  );
}
