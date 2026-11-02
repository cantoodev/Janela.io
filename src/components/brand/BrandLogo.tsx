import Image from "next/image";

type BrandLogoProps = {
  className?: string;
  priority?: boolean;
};

export function BrandLogo({
  className =
    "h-7 w-24",
  priority = false,
}: BrandLogoProps) {
  return (
    <span
      className={`relative inline-block shrink-0 ${className}`}
      aria-label="Janela.io"
    >
      <Image
        src="/brand/janela-black.png"
        alt="Janela.io"
        fill
        priority={
          priority
        }
        sizes="160px"
        className="object-contain dark:hidden"
      />

      <Image
        src="/brand/janela-white.png"
        alt=""
        aria-hidden="true"
        fill
        priority={
          priority
        }
        sizes="160px"
        className="hidden object-contain dark:block"
      />
    </span>
  );
}
