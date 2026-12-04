"use client";

import { useEffect } from "react";

const fontStylesheet = "https://fonts.googleapis.com/css2?family=Alexandria:wght@400;500;600;700&family=Oswald:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500;1,600;1,700&display=swap";

/** Load the existing brand families without blocking the initial render. */
export default function BrandFonts() {
  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = fontStylesheet;
    document.head.appendChild(link);
    return () => link.remove();
  }, []);

  return <noscript><link rel="stylesheet" href={fontStylesheet} /></noscript>;
}
