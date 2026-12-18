import logo from "../assets/clip-mode-logo.png";

/*
  Clip Mode logo, as supplied (transparent background, original proportions;
  only the empty margin around it was trimmed). Set the height and keep `w-auto`
  so it is never stretched. It needs a light background: the wordmark is dark navy.
*/
export default function Logo({ className = "h-8" }: { className?: string }) {
  return <img src={logo} alt="Clip Mode" width={900} height={144} className={`w-auto max-w-none shrink-0 ${className}`} />;
}
