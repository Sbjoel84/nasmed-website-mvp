import { cn } from "@/lib/utils";

/** Round profile picture, or the person's initial when there is none. */
export default function Avatar({ url, name, className }: { url?: string; name?: string; className?: string }) {
  const base = cn("rounded-full shrink-0", className);
  return url
    ? <img src={url} alt={name ? `${name}'s profile picture` : "Profile picture"} className={cn(base, "object-cover")} />
    : <span aria-hidden="true" className={cn(base, "flex items-center justify-center bg-nasmed-green text-white font-semibold")}>{(name || "?").trim().charAt(0).toUpperCase()}</span>;
}
