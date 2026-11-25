export function youtubeVideoId(value) {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    const hosts = ["youtube.com", "www.youtube.com", "m.youtube.com", "www.youtube-nocookie.com"];
    const path = url.pathname.split("/").filter(Boolean);
    const id = url.hostname === "youtu.be" && path.length === 1 ? path[0]
      : hosts.includes(url.hostname) && url.pathname === "/watch" ? url.searchParams.get("v")
      : hosts.includes(url.hostname) && path.length === 2 && ["embed", "shorts", "live"].includes(path[0]) ? path[1]
      : null;
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export async function fetchYouTubeMetadata(id, signal) {
  const apiKey = import.meta.env.VITE_YOUTUBE_API_KEY;
  if (apiKey) {
    const params = new URLSearchParams({ part: "snippet", id, key: apiKey });
    const response = await fetch(`https://www.googleapis.com/youtube/v3/videos?${params}`, { signal });
    if (response.ok) {
      const { items } = await response.json();
      const snippet = items?.[0]?.snippet;
      if (snippet?.title) {
        const description = snippet.description?.replace(/\s+/g, " ").trim();
        return {
          title: snippet.title,
          summary: description
            ? description.length > 240 ? `${description.slice(0, 237).replace(/\s+\S*$/, "")}…` : description
            : videoDescription(snippet.title, snippet.channelTitle),
        };
      }
    }
  }

  const params = new URLSearchParams({ url: `https://www.youtube.com/watch?v=${id}`, format: "json" });
  const response = await fetch(`https://www.youtube.com/oembed?${params}`, { signal });
  if (!response.ok) throw new Error("YouTube metadata unavailable");
  const { title, author_name } = await response.json();
  if (!title) throw new Error("YouTube title unavailable");
  return { title, summary: videoDescription(title, author_name) };
}

function videoDescription(title, channel) {
  return channel ? `Watch “${title}” by ${channel}.` : `Watch “${title}.”`;
}
