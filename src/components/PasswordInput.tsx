import { useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

/** Password box with an eye button to show or hide what was typed. */
export default function PasswordInput({ className, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <div className="relative w-full">
      <input {...props} type={visible ? "text" : "password"} className={cn("w-full", className, "pr-11")} />
      <button
        type="button"
        onClick={() => setVisible(v => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex items-center px-3 bg-transparent border-none cursor-pointer text-nasmed-text-muted hover:text-nasmed-navy"
      >
        <Icon size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
