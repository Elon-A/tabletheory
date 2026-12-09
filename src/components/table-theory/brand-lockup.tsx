import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

/** Public path for the mark-only logo (no wordmark in the file). */
export const BRAND_LOGO_SRC = "/assets/tabletheory-logo.png";

type BrandLockupProps = {
  siteName?: string;
  /** Link home when true (default). */
  link?: boolean;
  className?: string;
  /** Logo box size */
  size?: "sm" | "md" | "lg";
  /** Invert wordmark for light-on-dark heroes */
  inverted?: boolean;
  /** Hide the text (icon-only, still needs accessible name) */
  markOnly?: boolean;
};

const SIZE = {
  sm: "size-9",
  md: "size-10",
  lg: "size-12",
} as const;

/**
 * Logo mark + site name. The PNG has no wordmark, so we keep the name
 * next to it unless markOnly (with aria-label).
 */
export function BrandLockup({
  siteName = "Table Theory",
  link = true,
  className,
  size = "sm",
  inverted = false,
  markOnly = false,
}: BrandLockupProps) {
  const inner = (
    <>
      <span className={cn("relative shrink-0", SIZE[size])}>
        <img
          src={BRAND_LOGO_SRC}
          alt=""
          width={128}
          height={128}
          className={cn(
            "h-full w-full object-contain",
            // Soft halo so the black fork stays visible on dark backgrounds
            "dark:drop-shadow-[0_0_1.2px_rgba(255,255,255,0.55)]",
            inverted && "drop-shadow-[0_0_1.2px_rgba(255,255,255,0.45)]",
          )}
          decoding="async"
        />
      </span>
      {!markOnly && (
        <span
          className={cn(
            "font-display font-semibold tracking-tight truncate",
            size === "lg" ? "text-xl md:text-2xl" : size === "md" ? "text-lg" : "text-base sm:text-lg",
            inverted ? "text-white" : "text-foreground",
          )}
        >
          {siteName}
        </span>
      )}
    </>
  );

  const classes = cn(
    "inline-flex items-center gap-2 sm:gap-2.5 min-w-0",
    link && "hover:opacity-90 transition-opacity",
    className,
  );

  if (link) {
    return (
      <Link to="/" className={classes} aria-label={siteName}>
        {inner}
      </Link>
    );
  }

  return (
    <div className={classes} aria-label={siteName}>
      {inner}
    </div>
  );
}
