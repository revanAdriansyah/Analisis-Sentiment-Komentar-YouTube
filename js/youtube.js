/**
 * SentiVibe — YouTube Data API v3 Client
 */

const YouTubeClient = (() => {

  function extractVideoId(input) {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
      /^([a-zA-Z0-9_-]{11})$/
    ];
    for (const pattern of patterns) {
      const match = input.match(pattern);
      if (match) return match[1];
    }
    return null;
  }

  async function getVideoInfo(videoId, apiKey) {
    const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${videoId}&key=${apiKey}`;
    const res = await fetch(url);
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error?.message || `API Error ${res.status}`);
    }
    const data = await res.json();
    if (!data.items?.length) throw new Error('Video not found');
    const item = data.items[0];
    return {
      id: videoId,
      title: item.snippet.title,
      channel: item.snippet.channelTitle,
      thumbnail: item.snippet.thumbnails?.maxres?.url
              || item.snippet.thumbnails?.high?.url
              || item.snippet.thumbnails?.medium?.url,
      publishedAt: item.snippet.publishedAt,
      viewCount: parseInt(item.statistics.viewCount || 0),
      commentCount: parseInt(item.statistics.commentCount || 0),
      likeCount: parseInt(item.statistics.likeCount || 0)
    };
  }

  async function getComments(videoId, apiKey, maxCount = 50) {
    const comments = [];
    let pageToken = null;

    while (comments.length < maxCount) {
      const remaining = maxCount - comments.length;
      const pageSize = Math.min(remaining, 100);
      let url = `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&videoId=${videoId}&maxResults=${pageSize}&order=relevance&key=${apiKey}`;
      if (pageToken) url += `&pageToken=${pageToken}`;

      const res = await fetch(url);
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message || `API Error ${res.status}`);
      }
      const data = await res.json();

      for (const item of data.items || []) {
        const c = item.snippet.topLevelComment.snippet;
        comments.push({
          id: item.id,
          text: c.textDisplay.replace(/<[^>]+>/g, ''),
          author: c.authorDisplayName,
          likeCount: c.likeCount || 0,
          publishedAt: c.publishedAt
        });
      }

      pageToken = data.nextPageToken;
      if (!pageToken || comments.length >= maxCount) break;
    }

    return comments.slice(0, maxCount);
  }

  function formatNumber(n) {
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
    if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
    return n.toString();
  }

  return { extractVideoId, getVideoInfo, getComments, formatNumber };
})();

export default YouTubeClient;
