"use client";

import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";

const ROUND_SECONDS = 45;
const STARTING_HULL = 3;

export type DroneWarScore = {
  id: string;
  player_name: string;
  score: number;
  created_at: string;
};

type GameStatus = "ready" | "running" | "over";
type Bullet = { x: number; y: number };
type EnemyShot = { x: number; y: number; vx: number; vy: number };
type EnemyPlane = {
  x: number;
  y: number;
  vy: number;
  fireIn: number;
  phase: number;
};
type GameState = {
  playerX: number;
  playerY: number;
  width: number;
  height: number;
  bullets: Bullet[];
  enemyShots: EnemyShot[];
  enemies: EnemyPlane[];
  elapsed: number;
  spawnIn: number;
  shotIn: number;
  keys: Set<string>;
  pointerX: number | null;
  pointerY: number | null;
  pointerDown: boolean;
  score: number;
  hull: number;
  damageCooldown: number;
};

type DroneWarGameProps = {
  loadScores: () => Promise<DroneWarScore[]>;
  saveScore: (playerName: string, score: number) => Promise<DroneWarScore>;
};

function drawPlane(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  cockpitColor: string,
  size: number,
  facingDown: boolean,
  angle: number,
) {
  context.save();
  context.translate(x, y);
  context.rotate((facingDown ? Math.PI : 0) + angle);
  context.fillStyle = color;

  context.beginPath();
  context.moveTo(0, -size * 1.35);
  context.lineTo(size * 0.2, -size * 0.28);
  context.lineTo(size * 1.18, size * 0.25);
  context.lineTo(size * 1.1, size * 0.52);
  context.lineTo(size * 0.2, size * 0.36);
  context.lineTo(size * 0.16, size * 0.95);
  context.lineTo(0, size * 0.74);
  context.lineTo(-size * 0.16, size * 0.95);
  context.lineTo(-size * 0.2, size * 0.36);
  context.lineTo(-size * 1.1, size * 0.52);
  context.lineTo(-size * 1.18, size * 0.25);
  context.lineTo(-size * 0.2, -size * 0.28);
  context.closePath();
  context.fill();

  context.fillStyle = cockpitColor;
  context.beginPath();
  context.ellipse(0, -size * 0.25, size * 0.12, size * 0.26, 0, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export default function DroneWarGame({
  loadScores,
  saveScore,
}: DroneWarGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<GameState | null>(null);
  const [gameStatus, setGameStatus] = useState<GameStatus>("ready");
  const [score, setScore] = useState(0);
  const [hull, setHull] = useState(STARTING_HULL);
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);
  const [finalScore, setFinalScore] = useState(0);
  const [scores, setScores] = useState<DroneWarScore[]>([]);
  const [scoresLoading, setScoresLoading] = useState(true);
  const [scoresUnavailable, setScoresUnavailable] = useState(false);
  const [playerName, setPlayerName] = useState("");
  const [scoreSaving, setScoreSaving] = useState(false);
  const [scoreSaved, setScoreSaved] = useState(false);
  const [scoreStatus, setScoreStatus] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const rows = await loadScores();
        if (active) setScores(rows.slice(0, 5));
      } catch (error: unknown) {
        console.error("Could not load drone war scores:", error);
        if (active) setScoresUnavailable(true);
      } finally {
        if (active) setScoresLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [loadScores]);

  useEffect(() => {
    if (gameStatus !== "running") return;

    const canvasElement = canvasRef.current;
    if (!canvasElement) {
      setGameStatus("over");
      return;
    }
    const contextElement = canvasElement.getContext("2d");
    const initialGame = gameRef.current;
    if (!contextElement || !initialGame) {
      setGameStatus("over");
      return;
    }

    const canvas = canvasElement;
    const context = contextElement;
    const game = initialGame;

    let animationFrame = 0;
    let previousTime = performance.now();
    let shownSecond = ROUND_SECONDS;

    function finishRound() {
      const currentGame = gameRef.current;
      if (!currentGame) return;
      setFinalScore(currentGame.score);
      setScore(currentGame.score);
      setGameStatus("over");
    }

    function draw(timestamp: number) {
      const currentGame = gameRef.current;
      if (!currentGame) return;

      const bounds = canvas.getBoundingClientRect();
      const width = bounds.width;
      const height = bounds.height;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      const pixelWidth = Math.round(width * pixelRatio);
      const pixelHeight = Math.round(height * pixelRatio);

      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }

      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

      const delta = Math.min((timestamp - previousTime) / 1000, 0.05);
      previousTime = timestamp;
      currentGame.width = width;
      currentGame.height = height;
      currentGame.elapsed += delta;

      const left = currentGame.keys.has("arrowleft") || currentGame.keys.has("a");
      const right =
        currentGame.keys.has("arrowright") || currentGame.keys.has("d");
      const up = currentGame.keys.has("arrowup") || currentGame.keys.has("w");
      const down = currentGame.keys.has("arrowdown") || currentGame.keys.has("s");
      const moveSpeed = 280 * delta;
      currentGame.damageCooldown = Math.max(
        0,
        currentGame.damageCooldown - delta,
      );

      if (left) currentGame.playerX -= moveSpeed;
      if (right) currentGame.playerX += moveSpeed;
      if (up) currentGame.playerY -= moveSpeed;
      if (down) currentGame.playerY += moveSpeed;

      if (currentGame.pointerDown) {
        if (currentGame.pointerX !== null) {
          currentGame.playerX = currentGame.pointerX;
        }
        if (currentGame.pointerY !== null) {
          currentGame.playerY = currentGame.pointerY;
        }
      }

      currentGame.playerX = Math.max(
        20,
        Math.min(width - 20, currentGame.playerX),
      );
      currentGame.playerY = Math.max(
        height * 0.57,
        Math.min(height - 25, currentGame.playerY),
      );

      currentGame.spawnIn -= delta;
      if (currentGame.spawnIn <= 0 && currentGame.enemies.length < 12) {
        currentGame.enemies.push({
          x: Math.max(
            28,
            Math.min(
              width - 28,
              currentGame.playerX + (Math.random() - 0.5) * width * 0.72,
            ),
          ),
          y: -24,
          vy: 48 + Math.random() * 25 + currentGame.elapsed * 0.5,
          fireIn: 2.5 + Math.random() * 1.6,
          phase: Math.random() * Math.PI * 2,
        });
        currentGame.spawnIn = Math.max(0.72, 1.15 - currentGame.elapsed * 0.006);
      }

      currentGame.shotIn -= delta;
      if (currentGame.shotIn <= 0) {
        currentGame.bullets.push({
          x: currentGame.playerX,
          y: currentGame.playerY - 16,
        });
        currentGame.shotIn = 0.2;
      }

      currentGame.bullets.forEach((bullet) => {
        bullet.y -= 430 * delta;
      });

      for (let bulletIndex = currentGame.bullets.length - 1; bulletIndex >= 0; bulletIndex -= 1) {
        const bullet = currentGame.bullets[bulletIndex];
        let hit = false;

        for (let enemyIndex = currentGame.enemies.length - 1; enemyIndex >= 0; enemyIndex -= 1) {
          const enemy = currentGame.enemies[enemyIndex];
          if (Math.hypot(enemy.x - bullet.x, enemy.y - bullet.y) < 19) {
            currentGame.enemies.splice(enemyIndex, 1);
            currentGame.score += 1;
            setScore(currentGame.score);
            hit = true;
            break;
          }
        }

        if (hit || bullet.y < -10) {
          currentGame.bullets.splice(bulletIndex, 1);
        }
      }

      for (let enemyIndex = currentGame.enemies.length - 1; enemyIndex >= 0; enemyIndex -= 1) {
        const enemy = currentGame.enemies[enemyIndex];
        enemy.phase += delta * 2.2;
        enemy.x +=
          (currentGame.playerX - enemy.x) * delta * 0.25 +
          Math.sin(enemy.phase) * delta * 18;
        enemy.y += enemy.vy * delta;
        enemy.fireIn -= delta;

        if (enemy.fireIn <= 0) {
          const aimX = currentGame.playerX - enemy.x;
          const aimY = currentGame.playerY - enemy.y;
          const length = Math.max(1, Math.hypot(aimX, aimY));
          currentGame.enemyShots.push({
            x: enemy.x,
            y: enemy.y + 8,
            vx: (aimX / length) * 105,
            vy: (aimY / length) * 105,
          });
          enemy.fireIn = 2.8 + Math.random() * 1.4;
        }

        if (enemy.y > height + 12) {
          currentGame.enemies.splice(enemyIndex, 1);
        } else if (
          Math.hypot(enemy.x - currentGame.playerX, enemy.y - currentGame.playerY) < 21
        ) {
          currentGame.enemies.splice(enemyIndex, 1);
          if (currentGame.damageCooldown === 0) {
            currentGame.hull -= 1;
            currentGame.damageCooldown = 0.9;
            setHull(currentGame.hull);
          }
        }
      }

      for (let shotIndex = currentGame.enemyShots.length - 1; shotIndex >= 0; shotIndex -= 1) {
        const shot = currentGame.enemyShots[shotIndex];
        shot.x += shot.vx * delta;
        shot.y += shot.vy * delta;
        if (Math.hypot(shot.x - currentGame.playerX, shot.y - currentGame.playerY) < 17) {
          currentGame.enemyShots.splice(shotIndex, 1);
          if (currentGame.damageCooldown === 0) {
            currentGame.hull -= 1;
            currentGame.damageCooldown = 0.9;
            setHull(currentGame.hull);
          }
        } else if (
          shot.x < -10 ||
          shot.x > width + 10 ||
          shot.y > height + 10
        ) {
          currentGame.enemyShots.splice(shotIndex, 1);
        }
      }

      const remaining = Math.max(
        0,
        Math.ceil(ROUND_SECONDS - currentGame.elapsed),
      );
      if (remaining !== shownSecond) {
        shownSecond = remaining;
        setSecondsLeft(remaining);
      }

      context.fillStyle = "#17251f";
      context.fillRect(0, 0, width, height);
      for (let star = 0; star < 42; star += 1) {
        const x = (star * 73 + 19) % width;
        const speed = 18 + (star % 4) * 7;
        const y = (star * 47 + currentGame.elapsed * speed) % height;
        context.fillStyle =
          star % 6 === 0 ? "rgba(231, 178, 92, 0.8)" : "rgba(242, 239, 232, 0.55)";
        context.fillRect(x, y, star % 6 === 0 ? 2 : 1, star % 6 === 0 ? 2 : 1);
      }

      currentGame.enemies.forEach((enemy) => {
        drawPlane(
          context,
          enemy.x,
          enemy.y,
          "#b66643",
          "#f0c16a",
          10,
          true,
          Math.sin(enemy.phase) * 0.12,
        );
      });
      currentGame.bullets.forEach((bullet) => {
        context.fillStyle = "#f0c16a";
        context.fillRect(bullet.x - 2, bullet.y - 7, 4, 14);
        context.fillStyle = "rgba(240, 193, 106, 0.3)";
        context.fillRect(bullet.x - 5, bullet.y - 11, 10, 22);
      });
      currentGame.enemyShots.forEach((shot) => {
        context.beginPath();
        context.fillStyle = "#c86243";
        context.arc(shot.x, shot.y, 3, 0, Math.PI * 2);
        context.fill();
      });
      drawPlane(
        context,
        currentGame.playerX,
        currentGame.playerY,
        "#e8e4da",
        "#b66643",
        14,
        false,
        0,
      );

      if (currentGame.elapsed >= ROUND_SECONDS || currentGame.hull <= 0) {
        setSecondsLeft(remaining);
        finishRound();
        return;
      }

      animationFrame = window.requestAnimationFrame(draw);
    }

    function onKeyDown(event: KeyboardEvent) {
      const key = event.key.toLowerCase();
      const eventTarget = event.target;
      if (
        eventTarget instanceof HTMLElement &&
        eventTarget.closest(
          "input, textarea, select, button, [contenteditable='true']",
        )
      ) {
        return;
      }

      if (
        key.startsWith("arrow") ||
        ["w", "a", "s", "d"].includes(key)
      ) {
        event.preventDefault();
        game.keys.add(key);
      }
    }

    function onKeyUp(event: KeyboardEvent) {
      game.keys.delete(event.key.toLowerCase());
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    animationFrame = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [gameStatus]);

  const topScore = scores[scores.length - 1]?.score ?? 0;
  const qualifiesForTopFive =
    !scoresLoading &&
    !scoresUnavailable &&
    finalScore > 0 &&
    (scores.length < 5 || finalScore > topScore);

  function startRound() {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    gameRef.current = {
      playerX: width / 2,
      playerY: height - 38,
      width,
      height,
      bullets: [],
      enemyShots: [],
      enemies: [],
      elapsed: 0,
      spawnIn: 0.4,
      shotIn: 0,
      keys: new Set<string>(),
      pointerX: null,
      pointerY: null,
      pointerDown: false,
      score: 0,
      hull: STARTING_HULL,
      damageCooldown: 0,
    };
    setScore(0);
    setHull(STARTING_HULL);
    setSecondsLeft(ROUND_SECONDS);
    setFinalScore(0);
    setScoreSaved(false);
    setScoreStatus(null);
    setGameStatus("running");
    canvas.focus();
  }

  function setPointer(event: PointerEvent<HTMLCanvasElement>) {
    const game = gameRef.current;
    if (!game) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    game.pointerX = event.clientX - bounds.left;
    game.pointerY = event.clientY - bounds.top;
  }

  function handlePointerDown(event: PointerEvent<HTMLCanvasElement>) {
    if (gameStatus !== "running") return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setPointer(event);
    if (gameRef.current) gameRef.current.pointerDown = true;
  }

  function handlePointerMove(event: PointerEvent<HTMLCanvasElement>) {
    if (gameRef.current?.pointerDown) setPointer(event);
  }

  function handlePointerUp(event: PointerEvent<HTMLCanvasElement>) {
    if (gameRef.current) gameRef.current.pointerDown = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  async function submitScore(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = playerName.trim();
    if (!cleanName || !finalScore || !qualifiesForTopFive) return;

    setScoreSaving(true);
    setScoreStatus(null);
    try {
      const savedScore = await saveScore(cleanName, finalScore);
      setScores((current) =>
        [savedScore, ...current]
          .sort((first, second) => second.score - first.score)
          .slice(0, 5),
      );
      setPlayerName("");
      setScoreSaved(true);
      setScoreStatus("Score saved to the leaderboard.");
    } catch (error: unknown) {
      console.error("Could not save drone war score:", error);
      setScoreStatus("Score could not be saved. Please try again.");
    } finally {
      setScoreSaving(false);
    }
  }

  return (
    <section className="community-panel drone-war" aria-labelledby="drone-war-title">
      <div className="community-panel__heading">
        <div>
          <p className="community-panel__eyebrow">QUICK GAME</p>
          <h3 id="drone-war-title">War Flight</h3>
        </div>
        <span className="drone-war__round">
          {gameStatus === "running" ? "LIVE" : "45 SEC"}
        </span>
      </div>

      <p className="community-panel__copy">
        Pilot a classic fighter through the incoming formation. Your cannons
        fire automatically while you steer.
      </p>

      <div className="drone-war__hud" aria-live="polite">
        <div>
          <span>SCORE</span>
          <strong>{score.toString().padStart(2, "0")}</strong>
        </div>
        <div>
          <span>HULL</span>
          <strong>{hull}/3</strong>
        </div>
        <div>
          <span>TIME</span>
          <strong>{secondsLeft.toString().padStart(2, "0")}</strong>
        </div>
      </div>

      <div className="drone-war__screen">
        <canvas
          ref={canvasRef}
          className="drone-war__canvas"
          role="img"
          aria-label="War Flight arcade game. Drag to steer your fighter; its cannons fire automatically."
          tabIndex={0}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />
        {gameStatus !== "running" && (
          <div className="drone-war__overlay">
            <p>{gameStatus === "ready" ? "PILOT READY" : "MISSION COMPLETE"}</p>
            <strong>
              {gameStatus === "ready"
                ? "Defend the signal."
                : `You shot down ${finalScore} ${finalScore === 1 ? "plane" : "planes"}.`}
            </strong>
            <span>Drag to steer. Your cannons fire automatically.</span>
            <button
              className="community-button"
              type="button"
              onClick={startRound}
            >
              {gameStatus === "ready" ? "Start mission" : "Fly again"}
            </button>
          </div>
        )}
      </div>

      <div className="drone-war__mobile-controls">
        <span>DRAG OR USE ARROW KEYS</span>
        <span>AUTO FIRE</span>
      </div>

      {gameStatus === "over" && finalScore > 0 && !scoreSaved && (
        <form className="drone-war__save-form" onSubmit={submitScore}>
          <p>
            {scoresLoading
              ? "Checking the leaderboard..."
              : scoresUnavailable
                ? "Leaderboard unavailable. Your score was not saved."
                : qualifiesForTopFive
                  ? "You made the top five. Add your pilot name to save your score."
                  : "Play again to reach the top five."}
          </p>
          {qualifiesForTopFive && (
            <div className="drone-war__save-fields">
              <input
                aria-label="Pilot name for the leaderboard"
                autoComplete="nickname"
                maxLength={32}
                required
                value={playerName}
                onChange={(event) => setPlayerName(event.target.value)}
              />
              <button
                className="community-button"
                type="submit"
                disabled={scoreSaving || scoresUnavailable}
              >
                {scoreSaving ? "Saving…" : "Save score"}
              </button>
            </div>
          )}
          {scoreStatus && (
            <p className="drone-war__status" role="status">
              {scoreStatus}
            </p>
          )}
        </form>
      )}

      <div className="drone-war__leaderboard">
        <div className="drone-war__leaderboard-heading">
          <h4>Top five pilots</h4>
          <span>BEST SCORES</span>
        </div>
        {scoresLoading ? (
          <p className="drone-war__empty">Loading scores…</p>
        ) : scoresUnavailable ? (
          <p className="drone-war__empty">
            Leaderboard is unavailable right now.
          </p>
        ) : scores.length === 0 ? (
          <p className="drone-war__empty">
            No scores yet. Be the first pilot.
          </p>
        ) : (
          <ol className="drone-war__scores">
            {scores.map((item, index) => (
              <li key={item.id}>
                <span className="drone-war__rank">
                  {(index + 1).toString().padStart(2, "0")}
                </span>
                <span className="drone-war__avatar" aria-hidden="true">
                  {initials(item.player_name)}
                </span>
                <strong>{item.player_name}</strong>
                <span className="drone-war__points">{item.score}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
