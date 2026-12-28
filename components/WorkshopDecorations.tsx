"use client";

import {
  motion,
  useScroll,
  useTransform,
} from "framer-motion";
import type { RefObject } from "react";
import DroneIcon from "./DroneIcon";
import usePrefersReducedMotion from "./usePrefersReducedMotion";

type WorkshopDecorationsProps = {
  targetRef: RefObject<HTMLElement | null>;
};

export default function WorkshopDecorations({
  targetRef,
}: WorkshopDecorationsProps) {
  const reduceMotion = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ["start start", "end start"],
  });

  const firstX = useTransform(scrollYProgress, [0, 0.5, 1], [-70, 150, 560]);
  const firstY = useTransform(scrollYProgress, [0, 0.5, 1], [15, -55, -140]);
  const firstRotation = useTransform(
    scrollYProgress,
    [0, 0.5, 1],
    [4, -4, -12],
  );
  const secondX = useTransform(scrollYProgress, [0, 0.5, 1], [90, -150, -540]);
  const secondY = useTransform(scrollYProgress, [0, 0.5, 1], [60, 10, -80]);
  const secondRotation = useTransform(
    scrollYProgress,
    [0, 0.5, 1],
    [-3, 6, 12],
  );
  const thirdX = useTransform(scrollYProgress, [0, 0.5, 1], [-40, 190, 420]);
  const thirdY = useTransform(scrollYProgress, [0, 0.5, 1], [-70, 30, -100]);
  const thirdRotation = useTransform(
    scrollYProgress,
    [0, 0.5, 1],
    [3, 0, -12],
  );

  const drones = [
    {
      id: "one",
      x: firstX,
      y: firstY,
      rotate: firstRotation,
    },
    {
      id: "two",
      x: secondX,
      y: secondY,
      rotate: secondRotation,
    },
    {
      id: "three",
      x: thirdX,
      y: thirdY,
      rotate: thirdRotation,
    },
  ];

  return (
    <div className="workshop-decor" aria-hidden="true">
      {drones.map((drone) => (
        <motion.div
          key={drone.id}
          className={`workshop-decor__drone workshop-decor__drone--${drone.id}`}
          style={{
            x: reduceMotion ? 0 : drone.x,
            y: reduceMotion ? 0 : drone.y,
            rotate: reduceMotion ? 0 : drone.rotate,
          }}
        >
          <div className="drone-icon">
            <DroneIcon className="workshop-decor__drone-art" />
            <span className="drone-propeller drone-propeller--front-left">
              <span className="drone-propeller__wash" />
            </span>
            <span className="drone-propeller drone-propeller--front-right">
              <span className="drone-propeller__wash" />
            </span>
            <span className="drone-propeller drone-propeller--rear-left">
              <span className="drone-propeller__wash" />
            </span>
            <span className="drone-propeller drone-propeller--rear-right">
              <span className="drone-propeller__wash" />
            </span>
          </div>
        </motion.div>
      ))}

      <svg
        className="workshop-decor__board"
        viewBox="0 0 130 100"
        fill="none"
      >
        <path d="M13 18h76l28 28v38H13z" stroke="#547461" strokeWidth="2" />
        <path d="M26 30h25v21H26zm50 27h22v15H76z" stroke="#547461" strokeWidth="2" />
        <path d="M51 40h15v23h10m-40-12v20h40m22-13h12M89 18v12h17" stroke="#b66643" strokeWidth="2" />
        <circle cx="21" cy="26" r="3" fill="#b66643" />
        <circle cx="111" cy="77" r="3" fill="#b66643" />
      </svg>

      <svg
        className="workshop-decor__circuit"
        viewBox="0 0 190 100"
        fill="none"
      >
        <path d="M2 50h32l14-14h28l12 12h26l14-14h60" />
        <path d="M30 50v29h28l13-13h24m-3-18v-24h23l11 11h25" />
        <path d="M103 66v22h32l12-12h40" />
        <circle cx="34" cy="50" r="3" />
        <circle cx="78" cy="36" r="3" />
        <circle cx="128" cy="34" r="3" />
        <circle cx="95" cy="66" r="3" />
        <circle cx="147" cy="76" r="3" />
      </svg>

      <p className="workshop-decor__code workshop-decor__code--top">
        <code>if (signal) connect(node);</code>
      </p>
      <p className="workshop-decor__code workshop-decor__code--bottom">
        <code>const packet = decode(rx);</code>
      </p>
    </div>
  );
}
