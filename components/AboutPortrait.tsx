"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";

export default function AboutPortrait() {
  const portraitRef = useRef<HTMLDivElement>(null);
  const [scrollMode, setScrollMode] = useState(false);
  const [isRevealing, setIsRevealing] = useState(false);

  useEffect(() => {
    const pointerQuery = window.matchMedia(
      "(hover: none), (pointer: coarse)",
    );
    let frame = 0;

    const updateScrollMode = () => setScrollMode(pointerQuery.matches);
    const updateScrollReveal = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const portrait = portraitRef.current;
        if (!portrait) return;

        const bounds = portrait.getBoundingClientRect();
        const progress =
          (window.innerHeight - bounds.top) /
          (window.innerHeight + bounds.height);
        portrait.style.setProperty(
          "--scroll-progress",
          `${Math.max(0, Math.min(1, progress)) * 100}%`,
        );
      });
    };

    updateScrollMode();
    updateScrollReveal();
    window.addEventListener("scroll", updateScrollReveal, { passive: true });
    window.addEventListener("resize", updateScrollReveal);
    pointerQuery.addEventListener("change", updateScrollMode);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateScrollReveal);
      window.removeEventListener("resize", updateScrollReveal);
      pointerQuery.removeEventListener("change", updateScrollMode);
    };
  }, []);

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (scrollMode || event.pointerType === "touch") return;

    const portrait = portraitRef.current;
    if (!portrait) return;

    const bounds = portrait.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width) * 100;
    const y = ((event.clientY - bounds.top) / bounds.height) * 100;
    portrait.style.setProperty("--reveal-x", `${x}%`);
    portrait.style.setProperty("--reveal-y", `${y}%`);
    setIsRevealing(true);
  }

  return (
    <div className="about-portrait-wrap">
      <div
        ref={portraitRef}
        className={`about-portrait${scrollMode ? " about-portrait--scroll" : ""}${isRevealing ? " is-revealing" : ""}`}
        role="img"
        aria-label="Aryanto in casual clothes, with engineering workwear revealed interactively"
        onPointerMove={handlePointerMove}
        onPointerEnter={() => {
          if (!scrollMode) setIsRevealing(true);
        }}
        onPointerLeave={() => setIsRevealing(false)}
      >
        <div className="about-portrait__backdrop" aria-hidden="true" />
        <span className="about-portrait__watermark" aria-hidden="true">
          ENGINEER
        </span>
        <Image
          className="about-portrait__casual"
          src="/about-casual.png"
          alt=""
          fill
          sizes="(max-width: 720px) 90vw, 42vw"
          draggable={false}
          priority
        />
        <Image
          className="about-portrait__engineer"
          src="/about-engineer.png"
          alt=""
          fill
          sizes="(max-width: 720px) 90vw, 42vw"
          draggable={false}
          priority
        />
        <span className="about-portrait__frame" aria-hidden="true" />
      </div>
      <p className="about-portrait__hint">
        {scrollMode
          ? "Scroll slowly to reveal the engineering side."
          : "Move your cursor across the portrait to reveal the engineering side."}
      </p>
    </div>
  );
}
