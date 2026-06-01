/**
 * YouTube Video Fetcher
 * Uses YouTube oEmbed API - no API key needed
 */

const https = require('https');

/**
 * Extract video ID from YouTube URL
 */
function extractVideoId(url) {
  // Handle youtu.be format
  if (url.includes('youtu.be/')) {
    const match = url.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
    if (match) return match[1];
  }
  // Handle youtube.com watch/embed/v format
  const match = url.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
  if (match) return match[1];
  // Handle bare video ID
  if (url.length === 11 && /^[a-zA-Z0-9_-]+$/.test(url)) {
    return url;
  }
  return null;
}

/**
 * Fetch video metadata using oEmbed API
 */
function fetchVideo(url) {
  return new Promise((resolve, reject) => {
    const videoId = extractVideoId(url);
    if (!videoId) {
      return reject(new Error('Invalid YouTube URL'));
    }
    
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent('https://www.youtube.com/watch?v=' + videoId)}&format=json`;
    
    https.get(oembedUrl, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const video = JSON.parse(data);
          video.videoId = videoId;
          resolve(video);
        } catch(e) {
          reject(new Error('Failed to parse response'));
        }
      });
    }).on('error', reject);
  });
}

/**
 * Fetch multiple videos
 */
async function fetchVideos(urls) {
  return Promise.all(urls.map(url => fetchVideo(url).catch(e => ({ error: e.message, url }))));
}

// Export
module.exports = { fetchVideo, fetchVideos, extractVideoId };

// CLI
if (require.main === module) {
  const url = process.argv[2];
  if (!url) {
    console.log('Usage: node src/fetcher.js <youtube-url>');
    process.exit(1);
  }
  fetchVideo(url)
    .then(v => console.log(JSON.stringify(v, null, 2)))
    .catch(e => { console.error(e.message); process.exit(1); });
}