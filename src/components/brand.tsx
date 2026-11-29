import logoLight from "@/assets/creditia-logo-light.png.asset.json";
import logoDark from "@/assets/creditia-logo-dark.png.asset.json";
import { cn } from "@/lib/utils";

export function BrandLogo({ className }: { className?: string }) {
  return (
    <span className="inline-flex shrink-0 items-center">
      <img
        src={logoLight.url}
        alt="creditia"
        className={cn("h-10 w-auto max-w-full object-contain dark:hidden", className)}
      />
      <img
        src={logoDark.url}
        alt=""
        aria-hidden="true"
        className={cn("hidden h-10 w-auto max-w-full object-contain dark:block", className)}
      />
    </span>
  );
}
