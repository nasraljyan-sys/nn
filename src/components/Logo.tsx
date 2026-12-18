import logo from "../assets/clip-mode-logo-on-dark.png";

/*
  Clip Mode logo for the dark theme.
  clip-mode-logo.png is the logo as supplied (navy wordmark, for light backgrounds).
  clip-mode-logo-on-dark.png is derived from it: same shapes and proportions, the indigo
  mark untouched, only the navy wordmark recoloured to off-white so it reads on dark.
  Replace it with an official reversed logo if one exists.
  Set the height and keep `w-auto` so it is never stretched.
*/
export default function Logo({ className = "h-8" }: { className?: string }) {
  return <img src={logo} alt="Clip Mode" width={900} height={144} className={`w-auto max-w-none shrink-0 ${className}`} />;
}
