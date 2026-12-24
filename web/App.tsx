import React, { useEffect, useRef, useState } from "react";
import { Player, type CallbackListener, type PlayerRef } from "@remotion/player";
import { FractalpusExplainer } from "../src/FractalpusExplainer";
import {
  ACT_LIST,
  TOTAL_FRAMES,
  VIDEO_FPS,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
  framesToSeconds,
  type ActKey,
} from "../src/types/storyboard";

function formatTimestamp(frame: number): string {
  const totalSeconds = Math.floor(framesToSeconds(frame));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

function getActForFrame(frame: number): ActKey {
  for (let i = ACT_LIST.length - 1; i >= 0; i -= 1) {
    if (frame >= ACT_LIST[i].startFrame) {
      return ACT_LIST[i].key;
    }
  }
  return ACT_LIST[0].key;
}

export const App: React.FC = () => {
  const playerRef = useRef<PlayerRef>(null);
  const [activeAct, setActiveAct] = useState<ActKey>(ACT_LIST[0].key);
  const [currentFrame, setCurrentFrame] = useState<number>(0);

  useEffect(() => {
    const player = playerRef.current;
    if (!player) {
      return;
    }

    const onFrameUpdate: CallbackListener<"frameupdate"> = (event) => {
      const nextFrame = event.detail.frame;
      setCurrentFrame(nextFrame);
      setActiveAct(getActForFrame(nextFrame));
    };

    player.addEventListener("frameupdate", onFrameUpdate);
    return () => {
      player.removeEventListener("frameupdate", onFrameUpdate);
    };
  }, []);

  const handleJump = (startFrame: number, key: ActKey) => {
    setActiveAct(key);
    setCurrentFrame(startFrame);
    playerRef.current?.seekTo(startFrame);
  };

  return (
    <div className="app-shell">
      <div className="app-inner">
        <header className="app-header">
          <div className="brand-group">
            <span className="brand-eyebrow">
              <span className="brand-dot" />
              1080p · 60fps · {formatTimestamp(TOTAL_FRAMES)}
            </span>
            <h1 className="brand-title">Fractalpus — Animated Explainer</h1>
            <p className="brand-subtitle">
              Programmatic Remotion &amp; Python synth explainer orchestrated by Fractalpus itself.
            </p>
          </div>

          <nav className="header-links" aria-label="Repositories">
            <a
              className="repo-link repo-link--primary"
              href="https://github.com/josh-p-dev/Fractalpus"
              target="_blank"
              rel="noreferrer"
            >
              josh-p-dev/Fractalpus ↗
            </a>
            <a
              className="repo-link"
              href="https://github.com/josh-p-dev/fractalpus_demo_vid"
              target="_blank"
              rel="noreferrer"
            >
              fractalpus_demo_vid ↗
            </a>
          </nav>
        </header>

        <main className="viewport-frame">
          <div className="viewport-inner">
            <Player
              ref={playerRef}
              component={FractalpusExplainer}
              inputProps={{ audioSrc: "./audio/soundtrack.mp3" }}
              durationInFrames={TOTAL_FRAMES}
              fps={VIDEO_FPS}
              compositionWidth={VIDEO_WIDTH}
              compositionHeight={VIDEO_HEIGHT}
              controls
              style={{
                width: "100%",
                aspectRatio: "16 / 9",
              }}
            />
          </div>
        </main>

        <section className="chapters-section" aria-label="Act Chapters">
          <div className="chapters-header">
            <h2 className="chapters-title">Chapters</h2>
            <span className="chapters-meta">
              {formatTimestamp(currentFrame)} / {formatTimestamp(TOTAL_FRAMES)} · Frame{" "}
              {currentFrame}
            </span>
          </div>

          <div className="chapters-grid">
            {ACT_LIST.map((act, index) => {
              const isActive = activeAct === act.key;
              const num = (index + 1).toString().padStart(2, "0");
              return (
                <button
                  key={act.key}
                  type="button"
                  className={`chapter-btn${isActive ? " chapter-btn--active" : ""}`}
                  onClick={() => handleJump(act.startFrame, act.key)}
                  aria-pressed={isActive}
                >
                  <span className="chapter-top">
                    <span className="chapter-num">{num}</span>
                    <span className="chapter-time">{formatTimestamp(act.startFrame)}</span>
                  </span>
                  <span className="chapter-label">{act.label}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
