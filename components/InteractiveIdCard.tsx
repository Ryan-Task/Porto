"use client";

import Image from "next/image";
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
} from "framer-motion";
import { useEffect, useState } from "react";
import type { KeyboardEvent } from "react";

const CARD_RESTING_TOP = 112;
const MAX_PULL = 220;
const MAX_DRAG_LEFT = -80;
const MAX_DRAG_RIGHT = 48;
const SCROLL_HOME_THRESHOLD = 90;

function createTetherPath(
  anchorX: number,
  clipX: number,
  dragX: number,
  dragY: number,
  side: "left" | "right",
) {
  const endY = CARD_RESTING_TOP + dragY;
  const sway = side === "left" ? -12 : 12;

  return `M ${anchorX} -8 C ${anchorX + dragX * 0.12 + sway} ${endY * 0.32}, ${clipX + dragX * 0.72 - sway} ${endY * 0.78}, ${clipX + dragX} ${endY}`;
}

export default function InteractiveIdCard() {
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);
  const [visible, setVisible] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const updateVisibility = () => setVisible(window.scrollY > 220);
    updateVisibility();
    window.addEventListener("scroll", updateVisibility, { passive: true });

    return () => window.removeEventListener("scroll", updateVisibility);
  }, []);

  useMotionValueEvent(dragX, "change", (latest) => {
    setDragOffset((current) => ({ ...current, x: latest }));
  });

  useMotionValueEvent(dragY, "change", (latest) => {
    setDragOffset((current) => ({ ...current, y: latest }));
  });

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowDown" || event.key === "PageDown") {
      event.preventDefault();
      dragY.set(Math.min(dragY.get() + 24, MAX_PULL));
    } else if (event.key === "ArrowUp" || event.key === "PageUp") {
      event.preventDefault();
      dragY.set(Math.max(dragY.get() - 24, -72));
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      dragX.set(Math.max(dragX.get() - 24, MAX_DRAG_LEFT));
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      dragX.set(Math.min(dragX.get() + 24, MAX_DRAG_RIGHT));
    } else if (event.key === "Home") {
      event.preventDefault();
      dragX.set(0);
      dragY.set(0);
    } else if (event.key === "End") {
      event.preventDefault();
      dragY.set(MAX_PULL);
    }
  }

  function handleKeyUp(event: KeyboardEvent<HTMLDivElement>) {
    if (
      event.key.startsWith("Arrow") ||
      event.key.startsWith("Page") ||
      event.key === "End"
    ) {
      if (dragY.get() > SCROLL_HOME_THRESHOLD) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }

      animate(dragX, 0, { type: "spring", stiffness: 280, damping: 24 });
      animate(dragY, 0, { type: "spring", stiffness: 280, damping: 24 });
    }
  }

  const leftTether = createTetherPath(
    42,
    36,
    dragOffset.x,
    dragOffset.y,
    "left",
  );
  const rightTether = createTetherPath(
    134,
    140,
    dragOffset.x,
    dragOffset.y,
    "right",
  );

  if (!visible) return null;

  return (
    <motion.aside
      className="id-card-rig"
      initial={{ opacity: 0, y: -14 }}
      animate={{ opacity: 1, y: 0 }}
      aria-label="Draggable portfolio ID card"
    >
      <svg
        className="id-card-rig__lanyard"
        viewBox="-120 -8 416 390"
        aria-hidden="true"
      >
        {[leftTether, rightTether].map((path, index) => (
          <g key={index}>
            <path className="id-card-rig__lanyard-shadow" d={path} />
            <path className="id-card-rig__lanyard-webbing" d={path} />
            <path className="id-card-rig__lanyard-stitch" d={path} />
          </g>
        ))}
      </svg>
      <span className="id-card-rig__anchor" aria-hidden="true" />

      <motion.div
        className="id-card"
        drag
        dragConstraints={{
          left: MAX_DRAG_LEFT,
          right: MAX_DRAG_RIGHT,
          top: -72,
          bottom: MAX_PULL,
        }}
        dragElastic={0.12}
        dragSnapToOrigin
        dragTransition={{ bounceStiffness: 380, bounceDamping: 24 }}
        style={{ x: dragX, y: dragY }}
        role="group"
        aria-label="ID card. Use arrow keys or drag in any direction; pull down and release to scroll home."
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        onDragEnd={(_, info) => {
          if (info.offset.y > SCROLL_HOME_THRESHOLD) {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        }}
      >
        <span className="id-card__clip id-card__clip--left" aria-hidden="true" />
        <span className="id-card__clip id-card__clip--right" aria-hidden="true" />
        <span className="id-card__header">
          <span>PENS / TELECOMMUNICATIONS</span>
          <span className="id-card__chip">01</span>
        </span>
        <span className="id-card__identity">
          <span className="id-card__portrait">
            <Image
              src="/profile.jpg"
              alt=""
              fill
              sizes="52px"
              draggable={false}
            />
          </span>
          <span className="id-card__details">
            <span className="id-card__name">Aryanto Tri Nashrullah</span>
            <span className="id-card__role">Engineering Student</span>
          </span>
        </span>
        <span className="id-card__footer">
          <span>STUDENT / PENS</span>
          <span className="id-card__barcode" aria-hidden="true" />
        </span>
      </motion.div>
    </motion.aside>
  );
}
