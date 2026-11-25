import { useEffect, useRef, useState } from "react";
import { FiPlay } from "react-icons/fi";

let playerApi;
function loadPlayerApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  playerApi ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    const deadline = window.setTimeout(() => finish(new Error("Player timed out")), 12000);
    const polling = window.setInterval(() => {
      if (window.YT?.Player) finish();
    }, 100);
    function finish(error) {
      clearTimeout(deadline);
      clearInterval(polling);
      if (error) {
        script.remove();
        reject(error);
      } else resolve(window.YT);
    }
    script.onerror = () => finish(new Error("Player unavailable"));
    document.head.append(script);
  }).catch((error) => {
    playerApi = undefined;
    throw error;
  });
  return playerApi;
}

function clock(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
}

export default function DonorYouTube({ videoId, playback }) {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [progress, setProgress] = useState(() => playback.get(videoId) || { time: 0, duration: 0 });
  const mount = useRef(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let player;
    let timer;
    const host = mount.current;
    const initialTime = playback.get(videoId)?.time || 0;
    const deadline = window.setTimeout(() => setFailed(true), 15000);
    function measure() {
      if (cancelled) return;
      const duration = player?.getDuration?.();
      const time = player?.getCurrentTime?.();
      if (Number.isFinite(duration) && duration > 0 && Number.isFinite(time)) {
        const next = { time: Math.min(time, duration), duration };
        playback.set(videoId, next);
        setProgress(next);
      }
    }
    loadPlayerApi().then((api) => {
      if (cancelled || !host) return;
      const target = document.createElement("div");
      host.append(target);
      player = new api.Player(target, {
        videoId,
        width: "100%",
        height: "100%",
        playerVars: { playsinline: 1, origin: window.location.origin, start: Math.floor(initialTime) },
        events: {
          onReady: () => {
            if (cancelled) return;
            clearTimeout(deadline);
            setReady(true);
            setFailed(false);
            measure();
            timer = window.setInterval(measure, 500);
          },
          onStateChange: measure,
          onError: () => {
            if (cancelled) return;
            clearTimeout(deadline);
            setFailed(true);
          },
        },
      });
    }).catch(() => {
      clearTimeout(deadline);
      if (!cancelled) setFailed(true);
    });
    return () => {
      cancelled = true;
      clearTimeout(deadline);
      clearInterval(timer);
      player?.destroy?.();
      host?.replaceChildren();
    };
  }, [open, playback, videoId]);

  return (
    <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3" aria-label="Watch & Learn">
      <h4 className="font-bold">Watch &amp; Learn</h4>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="relative grid aspect-video w-full place-items-center overflow-hidden rounded-xl bg-slate-900 text-white">
          <img src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`} alt="" className="absolute inset-0 h-full w-full object-cover opacity-70" />
          <span className="relative inline-flex items-center gap-2 rounded-full bg-black/75 px-4 py-2 text-sm font-bold">
            <FiPlay aria-hidden="true" /> {progress.time && progress.time < progress.duration ? "Resume video" : "Open video"}
          </span>
        </button>
      ) : <div className="lh-enter relative aspect-video overflow-hidden rounded-xl bg-slate-900">
        <div ref={mount} className="absolute inset-0" />
        {!ready && !failed && <span role="status" className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-white">Loading video…</span>}
      </div>}
      {failed && <p role="status" className="text-sm text-rose-800">This video could not play inside the preview.</p>}
      {progress.duration > 0 && <div className="space-y-1">
        <progress aria-label="Video playback position" className="block h-2 w-full accent-rose-700" value={progress.time} max={progress.duration} />
        <p className="text-xs text-slate-600">{clock(progress.time)} / {clock(progress.duration)}</p>
      </div>}
      <a href={`https://www.youtube.com/watch?v=${videoId}`} target="_blank" rel="noreferrer" className="inline-block text-sm font-semibold text-rose-800 underline">Open on YouTube</a>
    </section>
  );
}
