import Image from "next/image";

const LOGOS = {
  icon: { src: "/brand/display/logo-icon.png", width: 1004, height: 575 },
  horizontal: { src: "/brand/display/logo-horizontal.png", width: 2318, height: 604 },
  stacked: { src: "/brand/display/logo-stacked.png", width: 1528, height: 1051 },
  "stacked-full": { src: "/brand/display/logo-stacked-full.png", width: 1189, height: 797 },
} as const;

export function BrandLogo({
  size,
  priority = false,
  className = "",
  variant = "stacked",
}: {
  size?: number;
  priority?: boolean;
  className?: string;
  variant?: keyof typeof LOGOS;
}) {
  const logo = LOGOS[variant];
  const width =
    size == null
      ? undefined
      : variant === "horizontal" || variant === "icon"
        ? size
        : Math.round(size * (logo.width / logo.height));

  return (
    <span
      className={`brand-frame ${variant === "horizontal" || variant === "icon" ? "rounded-md" : "rounded-lg"} ${className}`}
      style={width ? { width } : undefined}
    >
      <Image
        src={logo.src}
        alt="Boot Bros. Vehicle Immobilization"
        width={logo.width}
        height={logo.height}
        priority={priority}
        className="h-auto w-full object-contain"
      />
    </span>
  );
}
