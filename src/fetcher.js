/**
 * YouTube Video Fetcher
 * Uses YouTube oEmbed API - no API key needed
 */

const https = require('https');

/**
 * Extract video ID from various YouTube URL formats
 */
function extractVideoId(url) {
  const patterns = [
    /(?:youtube\.com/watch\?v=|youtu\.be/|youtube\.com/embed\/|youtube\.com/v/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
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
    
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`;
    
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
    console.log('Usage: node fetcher.js <youtube-url>');
    process.exit(1);
  }
  fetchVideo(url)
    .then(v => console.log(JSON.stringify(v, null, 2)))
    .catch(e => { console.error(e.message); process.exit(1); });
}