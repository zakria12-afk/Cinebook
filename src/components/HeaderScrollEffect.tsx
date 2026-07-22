"use client";

import { useEffect, useState } from "react";

/** Adds blur/border to the sticky header after scroll. */
export function HeaderScrollEffect() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const el = document.getElementById("site-header");
    if (!el) return;
    el.classList.toggle("is-scrolled", scrolled);
  }, [scrolled]);

  return null;
}
