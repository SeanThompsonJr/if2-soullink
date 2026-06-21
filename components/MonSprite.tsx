"use client";

import { useState } from "react";

// Tries each candidate sprite URL in order, falling through on load error.
// Falls back to a "?" placeholder if every host misses.
export default function MonSprite({
  sprites,
  alt,
  size = 96,
}: {
  sprites: string[];
  alt: string;
  size?: number;
}) {
  const [i, setI] = useState(0);
  const exhausted = i >= sprites.length;

  if (exhausted || sprites.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-lg bg-black/30 text-2xl text-[var(--muted)]"
        style={{ width: size, height: size }}
        title={alt}
      >
        ?
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={sprites[i]}
      alt={alt}
      width={size}
      height={size}
      className="pixelated"
      style={{ width: size, height: size, objectFit: "contain" }}
      onError={() => setI((n) => n + 1)}
    />
  );
}
