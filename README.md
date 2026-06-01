# YouTube Fetcher

Fetch YouTube video metadata using oEmbed API.

## Usage

```bash
npm install
node src/fetcher.js <youtube-url>
```

## API

```javascript
const fetcher = require('./src/fetcher');
fetcher.fetchVideo('https://www.youtube.com/watch?v=VIDEO_ID')
  .then(video => console.log(video));
```

## Returns

- title
- author_name
- author_url
- thumbnail_url
- html (embed)

## No API Key Needed

Uses YouTube's public oEmbed endpoint.