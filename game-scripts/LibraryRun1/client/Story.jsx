import React, { useEffect, useRef, useState } from "react";

export function StoryView({ gameState, onAction, music, isExiting }) {
  const sceneId = gameState.story.sceneId;
  const pageIndex = gameState.story.index;
  const page = gameState.story.pages[pageIndex];
  const [revealedCount, setRevealedCount] = useState(1);
  const [entryFx, setEntryFx] = useState(null);
  const entryKey = `${sceneId}:${pageIndex}`;
  const lastEntryFxKeyRef = useRef(null);
  const lastPageEffectKeyRef = useRef(null);

  useEffect(() => {
    setRevealedCount(1);
  }, [sceneId, pageIndex]);

  useEffect(() => {
    const effectKey = `${entryKey}:${page.musicEffect || "none"}:${page.sampleTrack || "none"}`;
    if (lastPageEffectKeyRef.current === effectKey) {
      return;
    }
    if (page.musicEffect) {
      music?.runPageMusicEffect?.(page.musicEffect);
    }
    if (page.sampleTrack) {
      music?.playSample?.(page.sampleTrack);
    }
    lastPageEffectKeyRef.current = effectKey;
  }, [entryKey, music, page.musicEffect, page.sampleTrack]);

  useEffect(() => {
    if (!page.entryTransition) {
      setEntryFx(null);
      return undefined;
    }
    if (lastEntryFxKeyRef.current === entryKey) {
      setEntryFx(null);
      return undefined;
    }
    lastEntryFxKeyRef.current = entryKey;
    setEntryFx(page.entryTransition);
    const duration = page.entryTransition === "blood-entry" ? 900 : 1100;
    const timer = setTimeout(() => setEntryFx(null), duration);
    return () => clearTimeout(timer);
  }, [entryKey, page.entryTransition]);

  const done = revealedCount >= page.paragraphs.length;

  const handleAdvance = () => {
    if (entryFx || isExiting) {
      return;
    }
    if (!done) {
      setRevealedCount((value) => Math.min(value + 1, page.paragraphs.length));
      return;
    }
    const duration = page.exitTransition ? (page.exitTransitionDuration || 1300) : 0;
    onAction("next-story", { sceneId, pageIndex }, duration);
  };

  return (
    <>
      <div className="story-shell" onClick={handleAdvance} role="button" tabIndex={0}>
        <div className="story-noise" />
        {entryFx === "blood-entry" ? <div className="story-entry-bloodflash" /> : null}
        {entryFx === "black-fade" ? <div className="story-scene-transition enter" /> : null}
        {isExiting ? (
          <div className="story-scene-transition exit" />
        ) : null}
        <div className={`story-page ${page.tone === "unlock-red" ? "tone-red" : ""}`.trim()}>
          <div className="story-index">{String(pageIndex + 1).padStart(2, "0")}</div>
          <div className="story-body">
            {page.paragraphs.slice(0, entryFx ? 0 : revealedCount).map((paragraph, index) => (
              <p
                key={`${pageIndex}-${index}`}
                className={`story-paragraph fade-in ${page.paragraphTones?.[index] === "red" ? "tone-red" : ""}`.trim()}
              >
                {paragraph}
              </p>
            ))}
          </div>
          <div className="story-hint">
            {done ? "点击进入下一页" : "点击阅读下一段剧情"}
          </div>
        </div>
      </div>
    </>
  );
}
