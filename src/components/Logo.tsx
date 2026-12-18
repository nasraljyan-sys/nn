/*
  Clip Mode logo.
  TEMPORARY: a text wordmark stands in until the real logo file is added.
  To use the real logo: save it as src/assets/clip-mode-logo.svg (or .png),
  then replace the wordmark below with:

    import logo from "../assets/clip-mode-logo.svg";
    <img src={logo} alt="Clip Mode" className={`h-9 w-auto ${className}`} />

  Keep `w-auto` so the logo keeps its original proportions.
*/
export default function Logo({ className = "" }: { className?: string }) {
  return (
    <span
      dir="ltr"
      lang="en"
      className={`inline-block text-xl font-bold tracking-tight whitespace-nowrap ${className}`}
    >
      Clip Mode
    </span>
  );
}
