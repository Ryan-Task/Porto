"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { CSSProperties } from "react";
import DroneIcon from "./DroneIcon";
import usePrefersReducedMotion from "./usePrefersReducedMotion";

const INTRO_DURATION = 2600;
const DRONE_COUNT = 12;

type IntroPhase = "assemble" | "cover" | "open" | "land" | "exit";

function getLetterStyle(index: number): CSSProperties {
  return {
    "--letter-index": index,
    "--letter-x": `${((index * 23) % 121) - 60}px`,
    "--letter-y": `${((index * 37) % 101) - 50}px`,
    "--letter-rotation": `${((index * 17) % 55) - 27}deg`,
  } as CSSProperties;
}

function renderLetters(phrase: string, startIndex: number) {
  let letterIndex = startIndex;

  return phrase.split(" ").map((word, wordIndex) => (
    <Fragment key={`${phrase}-${wordIndex}`}>
      {wordIndex > 0 && " "}
      <span className="intro-loader__word">
        {Array.from(word).map((letter) => {
          const style = getLetterStyle(letterIndex);
          letterIndex += 1;

          return (
            <span
              className="intro-loader__letter"
              key={`${wordIndex}-${letterIndex}`}
              style={style}
            >
              {letter}
            </span>
          );
        })}
      </span>
    </Fragment>
  ));
}

function getDroneStyle(index: number): CSSProperties {
  const angle = (index / DRONE_COUNT) * Math.PI * 2 - Math.PI / 2;
  const radiusX = index % 2 === 0 ? 42 : 48;
  const radiusY = index % 3 === 0 ? 38 : 45;
  const coverColumn = index % 4;
  const coverRow = Math.floor(index / 4);
  const homeX = Number((50 + Math.cos(angle) * radiusX).toFixed(2));
  const homeY = Number((50 + Math.sin(angle) * radiusY).toFixed(2));

  return {
    "--home-x": `${homeX}%`,
    "--home-y": `${homeY}%`,
    "--cover-x": `${12.5 + coverColumn * 25}%`,
    "--cover-y": `${16 + coverRow * 34}%`,
    "--drone-size": `${58 + (index % 3) * 13}px`,
    "--drone-angle": `${(index % 2 === 0 ? 1 : -1) * (18 + index * 7)}deg`,
    "--drone-exit-angle": `${(index % 2 === 0 ? 1 : -1) * (18 + index * 7) * 1.4}deg`,
    "--flight-delay": `${index * 18}ms`,
  } as CSSProperties;
}

export default function IntroLoader() {
  const [visible, setVisible] = useState(true);
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<IntroPhase>("assemble");
  const completed = useRef(false);
  const timers = useRef<number[]>([]);
  const prefersReducedMotion = usePrefersReducedMotion();

  const finish = useCallback((skip = false) => {
    if (completed.current) return;
    completed.current = true;

    const root = document.documentElement;
    root.classList.remove("intro-sequence-active");
    root.classList.add("intro-sequence-reveal");
    setProgress(100);
    setPhase("exit");

    if (skip) {
      setVisible(false);
    } else {
      timers.current.push(window.setTimeout(() => setVisible(false), 520));
    }

    timers.current.push(
      window.setTimeout(
        () => root.classList.remove("intro-sequence-reveal"),
        1800,
      ),
    );
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) return;

    const root = document.documentElement;
    const scheduledTimers = timers.current;
    root.classList.add("intro-sequence-active");
    let frame = 0;
    let startedAt = 0;

    const tick = (timestamp: number) => {
      if (!startedAt) startedAt = timestamp;

      const nextProgress = Math.min(
        100,
        Math.floor(((timestamp - startedAt) / INTRO_DURATION) * 100),
      );
      setProgress(nextProgress);

      const nextPhase: IntroPhase =
        nextProgress < 40
          ? "assemble"
          : nextProgress < 62
            ? "cover"
            : nextProgress < 86
              ? "open"
              : "land";
      setPhase((current) =>
        current === nextPhase ? current : nextPhase,
      );

      if (nextProgress >= 100) {
        finish();
      } else {
        frame = window.requestAnimationFrame(tick);
      }
    };

    frame = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(frame);
      scheduledTimers.forEach(window.clearTimeout);
      root.classList.remove(
        "intro-sequence-active",
        "intro-sequence-reveal",
      );
    };
  }, [finish, prefersReducedMotion]);

  if (!visible || prefersReducedMotion) return null;

  return (
    <div
      className={`intro-loader intro-loader--${phase}`}
      aria-label="Portfolio introduction"
    >
      <div className="intro-loader__masthead">
        <span>ARYANTO TRI NASHRULLAH</span>
        <span>PORTFOLIO / 2026</span>
      </div>

      <button
        className="intro-loader__skip"
        type="button"
        onClick={() => finish(true)}
      >
        Skip intro
      </button>

      <div className="intro-loader__headline" aria-hidden="true">
        <span className="intro-loader__line">
          {renderLetters("DIGITAL CRAFT.", 0)}
        </span>
        <span className="intro-loader__line intro-loader__line--accent">
          {renderLetters("GROUNDED IN ENGINEERING.", 14)}
        </span>
      </div>

      <div className="intro-loader__swarm" aria-hidden="true">
        <div className="intro-loader__veil" />
        {Array.from({ length: DRONE_COUNT }, (_, index) => (
          <div
            className="intro-loader__drone"
            key={index}
            style={getDroneStyle(index)}
          >
            <DroneIcon className="intro-loader__drone-art" />
            <span className="intro-loader__propeller intro-loader__propeller--front-left" />
            <span className="intro-loader__propeller intro-loader__propeller--front-right" />
            <span className="intro-loader__propeller intro-loader__propeller--rear-left" />
            <span className="intro-loader__propeller intro-loader__propeller--rear-right" />
          </div>
        ))}
      </div>

      <div
        className="intro-loader__progress"
        role="progressbar"
        aria-label="Portfolio intro"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
      >
        <div className="intro-loader__progress-copy">
          <span>ASSEMBLING THE SIGNAL</span>
          <span>{String(progress).padStart(2, "0")}%</span>
        </div>
        <div className="intro-loader__track">
          <span style={{ width: `${progress}%` }} />
        </div>
      </div>
    </div>
  );
}
