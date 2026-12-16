const { URL } = require('node:url');
const fs = require('node:fs');
const url = new URL(process.env.EXPO_PUBLIC_BASE_URL);
if (url.username || url.password || url.search || url.hash || url.pathname !== '/') throw new Error('Use a backend origin without credentials or a path');
const parts = url.hostname.split('.').map(Number);
const privateHost = parts.length === 4 && parts.every((n) => Number.isInteger(n) && n >= 0 && n <= 255) &&
  (parts[0] === 10 || (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) || (parts[0] === 192 && parts[1] === 168));
if (url.protocol !== 'https:' && !(url.protocol === 'http:' && privateHost)) throw new Error('Use HTTPS or a private LAN IPv4 address');
if (url.protocol === 'http:') fs.appendFileSync(process.env.GITHUB_ENV, `TRIPSHARE_LAN_HOST=${url.hostname}\n`);
