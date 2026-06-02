/**
 * YouTube Video Fetcher - Multiple Methods
 * Methods: oEmbed, Invidious, yt-dlp
 */

const https = require('https');
const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);
const fs = require('fs');

/**
 * Method 1: oEmbed - always works
 */
function fetchOembed(videoId) {
  return new Promise((resolve, reject) => {
    const url = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`;
    https.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch(e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

/**
 * Method 2: Invidious API
 */
function fetchInvidious(videoId) {
  return new Promise((resolve, reject) => {
    const servers = ['https://invidious.snopyta.org', 'https://yewtu.be'];
    let idx = 0;
    
    function tryServer() {
      if (idx >= servers.length) {
        reject(new Error('All Invidious servers failed'));
        return;
      }
      
      const url = `${servers[idx++]}/api/v1/videos/${videoId}`;
      https.get(url, (res) => {
        let data = '';
        res.on('data', c => data += c);
        res.on('end', () => {
          try {
            const json = JSON.parse(data);
            resolve({
              title: json.title,
              author: json.author,
              description: json.description?.substring(0, 500),
              views: json.viewCount,
              likes: json.likeCount,
              published: json.published
            });
          } catch(e) {
            tryServer();
          }
        });
      }).on('error', tryServer);
    }
    tryServer();
  });
}

/**
 * Method 3: Extract video ID
 */
function extractVideoId(url) {
  if (url.length === 11 && /^[a-zA-Z0-9_-]+$/.test(url)) return url;
  const match = url.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
  if (match) return match[1];
  if (url.includes('youtu.be/')) {
    const match2 = url.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
    if (match2) return match2[1];
  }
  return null;
}

/**
 * Main fetch function
 */
async function fetchVideo(url, options = {}) {
  const videoId = extractVideoId(url);
  if (!videoId) throw new Error('Invalid YouTube URL');
  
  const result = { videoId, methods: {} };
  
  // Try oEmbed
  try {
    result.oembed = await fetchOembed(videoId);
    result.methods.oembed = 'success';
  } catch(e) {
    result.methods.oembed = 'failed: ' + e.message;
  }
  
  // Try Invidious
  try {
    result.invidious = await fetchInvidious(videoId);
    result.methods.invidious = 'success';
  } catch(e) {
    result.methods.invidious = 'failed: ' + e.message;
  }
  
  // Try yt-dlp for transcript
  if (options.transcript) {
    try {
      const cmd = `yt-dlp --skip-download --write-subs --sub-lang en --sub-format vtt --output /tmp/${videoId}.%(ext)s https://youtube.com/watch?v=${videoId}`;
      await execAsync(cmd, { timeout: 30000 });
      
      const vttPath = `/tmp/${videoId}.en.vtt`;
      if (fs.existsSync(vttPath)) {
        let content = fs.readFileSync(vttPath, 'utf8');
        content = content.replace(/^WEBVTT.*\n/m, '').replace(/^NOTE.*\n/m, '').replace(/^\d+:\d+\.\d+ --> .*\n/g, '');
        result.transcript = content.trim().substring(0, 2000);
        result.methods.transcript = 'success';
      }
    } catch(e) {
      result.methods.transcript = 'failed: ' + e.message;
    }
  }
  
  return result;
}

/**
 * Fetch just transcript
 */
async function fetchTranscript(videoId) {
  const cmd = `yt-dlp --skip-download --write-subs --sub-lang en --sub-format vtt --output /tmp/${videoId}.%(ext)s https://youtube.com/watch?v=${videoId}`;
  await execAsync(cmd, { timeout: 60000 });
  
  const vttPath = `/tmp/${videoId}.en.vtt`;
  if (fs.existsSync(vttPath)) {
    let content = fs.readFileSync(vttPath, 'utf8');
    content = content.replace(/^WEBVTT.*\n/m, '').replace(/^NOTE.*\n/m, '');
    return content.trim();
  }
  throw new Error('No subtitles available');
}

module.exports = { fetchVideo, fetchTranscript, extractVideoId, fetchOembed, fetchInvidious };

if (require.main === module) {
  const url = process.argv[2];
  const opts = { transcript: true };
  
  fetchVideo(url || 'dQw4w9WgXcQ', opts)
    .then(r => console.log(JSON.stringify(r, null, 2)))
    .catch(e => { console.error(e.message); process.exit(1); });
}