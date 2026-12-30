import React, { useEffect, useMemo, useRef, useState } from "react";
const { buildAssetUrl, resolveMusicTrack } = require("../data/music");

import { easeInOutCubic } from "./animationTiming";

export function MusicPlayIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="music-icon" stroke="currentColor" strokeWidth="1.7">
      <path d="M8 6.5v11l9-5.5-9-5.5Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function MusicPauseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="music-icon" stroke="currentColor" strokeWidth="1.7">
      <rect x="7" y="6" width="3.5" height="12" rx="1" fill="currentColor" stroke="none" />
      <rect x="13.5" y="6" width="3.5" height="12" rx="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function useStageMusic(gameState) {
  const audioRef = useRef(null);
  const sampleRef = useRef(null);
  const musicFxRef = useRef(null);
  const musicFadeInRef = useRef(null);
  const suppressTrackNoticeKeyRef = useRef(null);
  const [enabled, setEnabled] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [notice, setNotice] = useState(null);
  const track = useMemo(() => resolveMusicTrack(gameState), [gameState]);

  const maybeShowTrackNotice = (nextTrack, setter) => {
    if (!nextTrack) {
      return;
    }
    if (suppressTrackNoticeKeyRef.current && suppressTrackNoticeKeyRef.current === nextTrack.key) {
      suppressTrackNoticeKeyRef.current = null;
      return;
    }
    suppressTrackNoticeKeyRef.current = null;
    setter(nextTrack);
  };

  useEffect(() => {
    if (!notice) {
      return undefined;
    }
    const timer = setTimeout(() => setNotice(null), 10000);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !track) {
      return undefined;
    }

    if (!track.fileName) {
      if (musicFxRef.current) {
        clearInterval(musicFxRef.current);
        musicFxRef.current = null;
      }
      if (musicFadeInRef.current) {
        clearInterval(musicFadeInRef.current);
        musicFadeInRef.current = null;
      }
      audio.pause();
      audio.currentTime = 0;
      audio.removeAttribute("src");
      audio.load();
      setIsPlaying(false);
      return undefined;
    }

    let cancelled = false;
    if (musicFxRef.current) {
      clearInterval(musicFxRef.current);
      musicFxRef.current = null;
    }
    if (musicFadeInRef.current) {
      clearInterval(musicFadeInRef.current);
      musicFadeInRef.current = null;
    }
    audio.pause();
    audio.currentTime = 0;
    audio.src = buildAssetUrl(track.fileName);
    audio.loop = true;
    audio.preload = "auto";
    const targetVolume = typeof track.volume === "number" ? track.volume : 1;
    audio.volume = 0;
    audio.playbackRate = 1;
    if ("preservesPitch" in audio) {
      audio.preservesPitch = false;
    }
    if ("mozPreservesPitch" in audio) {
      audio.mozPreservesPitch = false;
    }
    if ("webkitPreservesPitch" in audio) {
      audio.webkitPreservesPitch = false;
    }

    const tryPlay = () => {
      if (!enabled) {
        audio.pause();
        setIsPlaying(false);
        return;
      }

      const playPromise = audio.play();
      if (playPromise?.then) {
        playPromise
          .then(() => {
            if (cancelled) {
              return;
            }
            setIsPlaying(true);
            maybeShowTrackNotice(track, setNotice);
            const startedAt = Date.now();
            musicFadeInRef.current = setInterval(() => {
              const raw = Math.min((Date.now() - startedAt) / 3000, 1);
              const eased = easeInOutCubic(raw);
              audio.volume = targetVolume * eased;
              if (raw >= 1) {
                clearInterval(musicFadeInRef.current);
                musicFadeInRef.current = null;
                audio.volume = targetVolume;
              }
            }, 40);
          })
          .catch(() => {
            if (cancelled) {
              return;
            }
            setIsPlaying(false);
          });
      } else {
        setIsPlaying(!audio.paused);
        maybeShowTrackNotice(track, setNotice);
      }
    };

    tryPlay();

    const resumeOnGesture = () => {
      if (audio.paused && enabled) {
        tryPlay();
      }
    };

    window.addEventListener("pointerdown", resumeOnGesture);
    window.addEventListener("keydown", resumeOnGesture);

    return () => {
      cancelled = true;
      if (musicFadeInRef.current) {
        clearInterval(musicFadeInRef.current);
        musicFadeInRef.current = null;
      }
      audio.pause();
      window.removeEventListener("pointerdown", resumeOnGesture);
      window.removeEventListener("keydown", resumeOnGesture);
    };
  }, [track?.key, enabled]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }
    const sync = () => setIsPlaying(!audio.paused);
    audio.addEventListener("play", sync);
    audio.addEventListener("pause", sync);
    return () => {
      audio.removeEventListener("play", sync);
      audio.removeEventListener("pause", sync);
    };
  }, []);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }
    if (!track?.fileName) {
      setEnabled((value) => !value);
      setIsPlaying(false);
      return;
    }
    if (enabled && !audio.paused) {
      audio.pause();
      setEnabled(false);
      setIsPlaying(false);
      return;
    }
    setEnabled(true);
    if (audio.src !== buildAssetUrl(track.fileName)) {
      audio.src = buildAssetUrl(track.fileName);
    }
    const playPromise = audio.play();
    if (playPromise?.then) {
      playPromise
        .then(() => {
          setIsPlaying(true);
          maybeShowTrackNotice(track, setNotice);
        })
        .catch(() => {
          setIsPlaying(false);
        });
    } else {
      setIsPlaying(true);
      maybeShowTrackNotice(track, setNotice);
    }
  };

  const playSample = (trackKey) => {
    const sample = sampleRef.current;
    if (!sample || !enabled || !trackKey) {
      return;
    }
    suppressTrackNoticeKeyRef.current = track?.key || null;
    sample.pause();
    sample.currentTime = 0;
    sample.src = buildAssetUrl(`${trackKey}.mp3`);
    sample.preload = "auto";
    sample.volume = 0.95;
    sample.play().catch(() => {});
  };

  const runPageMusicEffect = (effect) => {
    const audio = audioRef.current;
    if (!audio || !enabled || !effect) {
      return;
    }
    if (effect === "fade-out-slow" || effect === "slow-fade-out-long" || effect === "fade-out-long") {
      if (musicFxRef.current) {
        clearInterval(musicFxRef.current);
        musicFxRef.current = null;
      }
      if (musicFadeInRef.current) {
        clearInterval(musicFadeInRef.current);
        musicFadeInRef.current = null;
      }
      const startVolume = audio.volume;
      const startRate = audio.playbackRate || 1;
      const shouldSlowRate = effect === "slow-fade-out-long";
      const durationMs = effect === "fade-out-long"
        ? 4200
        : (shouldSlowRate ? 2600 : 2200);
      const startedAt = Date.now();
      if (shouldSlowRate) {
        if ("preservesPitch" in audio) {
          audio.preservesPitch = false;
        }
        if ("mozPreservesPitch" in audio) {
          audio.mozPreservesPitch = false;
        }
        if ("webkitPreservesPitch" in audio) {
          audio.webkitPreservesPitch = false;
        }
      }
      musicFxRef.current = setInterval(() => {
        const raw = Math.min((Date.now() - startedAt) / durationMs, 1);
        const eased = easeInOutCubic(raw);
        audio.playbackRate = shouldSlowRate
          ? startRate - (startRate - 0.64) * eased
          : startRate;
        audio.volume = Math.max(0, startVolume * (1 - eased));
        if (raw >= 1) {
          clearInterval(musicFxRef.current);
          musicFxRef.current = null;
          audio.pause();
          audio.volume = 0;
          audio.playbackRate = 1;
          setIsPlaying(false);
        }
      }, 40);
    }
  };

  return {
    audioRef,
    sampleRef,
    enabled,
    isPlaying,
    notice,
    setNotice,
      track,
      toggle,
      playSample,
    runPageMusicEffect,
  };
}
