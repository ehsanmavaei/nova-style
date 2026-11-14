"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

function isOurMediaSrc(src: ImageProps["src"]): boolean {
  if (typeof src !== "string") return false;
  return src.startsWith("/api/media/");
}

/** Pre-optimized WebP from `/api/media` — skip Next.js recompression. */
export function StorefrontImage({ alt = "", className = "", ...props }: ImageProps) {
  const ours = isOurMediaSrc(props.src);
  const [loaded, setLoaded] = useState(false);
  const fill = props.fill === true;

  return (
    <span className={fill ? "relative block h-full w-full" : "relative inline-block"}>
      {!loaded ? (
        <span
          className="absolute inset-0 rounded-[inherit] bg-[var(--surface-muted)] motion-reduce:transition-none"
          aria-hidden
        />
      ) : null}
      <Image
        {...props}
        alt={alt}
        unoptimized={ours || props.unoptimized}
        quality={ours ? undefined : (props.quality ?? 85)}
        className={`${className} ${loaded ? "opacity-100" : "opacity-0"} transition-opacity duration-200 motion-reduce:transition-none`}
        onLoad={(e) => {
          setLoaded(true);
          props.onLoad?.(e);
        }}
      />
    </span>
  );
}