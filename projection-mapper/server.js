#!/usr/bin/env node
// Projection Mapper: local Wi-Fi server (no dependencies, Node.js 16+)
//   node server.js            -> http://localhost:8080
//   PORT=9000 node server.js  -> another port
// Open the editor on the laptop, and http://<laptop-ip>:8080/?output on any
// screen in the same Wi-Fi network (projector browser, TV stick, phone, PC).
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');

const PORT = Number(process.env.PORT) || 8080;
const ROOT = __dirname;
const MEDIA = path.join(ROOT, 'media');
fs.mkdirSync(MEDIA, { recursive: true });

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.ogv': 'video/ogg',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml' };

let latest = null;            // last project state sent by the editor
const outputs = new Set();    // connected output screens (Server-Sent Events)

function lanIPs() {
  return Object.values(os.networkInterfaces()).flat()
    .filter(i => i && (i.family === 'IPv4' || i.family === 4) && !i.internal).map(i => i.address);
}
function readBody(req, limit) {
  return new Promise((ok, fail) => {
    const chunks = []; let size = 0;
    req.on('data', c => { size += c.length; if (size > limit) { fail(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => ok(Buffer.concat(chunks))); req.on('error', fail);
  });
}
function serveFile(req, res, file) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('Not found'); }
    const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
    if (range) { // needed for video seeking / looping on some browsers
      let start = range[1] ? +range[1] : 0, end = range[2] ? +range[2] : st.size - 1;
      if (!range[1] && range[2]) { start = st.size - +range[2]; end = st.size - 1; }
      if (start >= st.size || start > end) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
      end = Math.min(end, st.size - 1);
      res.writeHead(206, { 'Content-Type': type, 'Content-Length': end - start + 1, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Accept-Ranges': 'bytes' });
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = decodeURIComponent(url.pathname);
  try {
    if (p === '/api/info') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      return res.end(JSON.stringify({ ips: lanIPs(), port: PORT, outputs: outputs.size }));
    }
    if (p === '/api/events') { // output screens subscribe here
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
      res.write('retry: 1000\n\n');
      if (latest) res.write(`data: ${latest}\n\n`);
      outputs.add(res);
      const ping = setInterval(() => res.write(': ping\n\n'), 15000);
      req.on('close', () => { clearInterval(ping); outputs.delete(res); });
      return;
    }
    if (p === '/api/state' && req.method === 'POST') { // editor pushes the project
      const body = (await readBody(req, 5e6)).toString('utf8');
      JSON.parse(body); // validate
      latest = body.replace(/\n/g, ' ');
      for (const o of outputs) o.write(`data: ${latest}\n\n`);
      res.writeHead(204); return res.end();
    }
    if (p === '/api/media' && req.method === 'POST') { // editor uploads a video / image for the screens
      const ext = (path.extname(url.searchParams.get('name') || '').toLowerCase().match(/^\.[a-z0-9]{1,5}$/) || ['.bin'])[0];
      const name = crypto.randomBytes(8).toString('hex') + ext;
      const out = fs.createWriteStream(path.join(MEDIA, name));
      req.pipe(out);
      out.on('finish', () => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ url: '/media/' + name })); });
      out.on('error', e => { res.writeHead(500); res.end(String(e)); });
      return;
    }
    if (p.startsWith('/media/')) return serveFile(req, res, path.join(MEDIA, path.basename(p)));
    if (p === '/' || p === '/index.html') return serveFile(req, res, path.join(ROOT, 'index.html'));
    res.writeHead(404); res.end('Not found');
  } catch (e) {
    res.writeHead(400); res.end(String(e.message || e));
  }
});

server.listen(PORT, '0.0.0.0', () => {
  const ips = lanIPs();
  console.log('\n  Projection Mapper is running\n');
  console.log(`  Editor (this computer):   http://localhost:${PORT}/`);
  for (const ip of ips) console.log(`  Projector / other screen: http://${ip}:${PORT}/?output`);
  if (!ips.length) console.log('  (No Wi-Fi/LAN address found. Connect this computer to Wi-Fi.)');
  console.log('\n  Both devices must be on the same Wi-Fi. Press Ctrl+C to stop.\n');
});
