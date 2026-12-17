import { getImageProps, type StaticImageData } from "next/image";

const DESKTOP_MEDIA = "(min-width: 1024px)";
const EMPTY_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'/%3E";

type DesktopSideVisualProps = {
  alt: string;
  className?: string;
  src: string | StaticImageData;
};

/**
 * Renders an optimized side illustration only on desktop viewports (>= 1024px),
 * preventing mobile devices from preloading or downloading hidden hero images.
 */
export function DesktopSideVisual({
  alt,
  className = "object-cover",
  src,
}: DesktopSideVisualProps) {
  const {
    props: { sizes, srcSet },
  } = getImageProps({
    alt,
    fill: true,
    sizes: "(min-width: 68rem) 32rem, 50vw",
    src,
  });

  return (
    <picture>
      <source media={DESKTOP_MEDIA} srcSet={srcSet} sizes={sizes} />
      <img
        src={EMPTY_IMAGE}
        alt={alt}
        decoding="async"
        className={`absolute inset-0 h-full w-full ${className}`}
      />
    </picture>
  );
}
