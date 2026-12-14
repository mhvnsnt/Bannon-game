#!/usr/bin/env node
/* http_relay.cjs — let a headless Chromium in this container load a REMOTE http:// or https:// game
 * build (e.g. the hosted playable link) through the session's agent proxy.
 *
 * The agent proxy accepts ONLY CONNECT (banked in CLAUDE.md, tools/research/browser_proxy.cjs).
 * Chromium sends plain `GET http://host/path` to an HTTP proxy, which the agent proxy rejects, so:
 *   - CONNECT host:port  -> tunnelled through a CONNECT on the agent proxy (browser does its own TLS)
 *   - plain GET/POST     -> a CONNECT tunnel to host:80 is opened on the agent proxy and the request
 *                           is replayed through it with an origin-form path, response piped back
 *   - Chromium telemetry -> answered locally (204), never forwarded
 * The upstream is read from HTTPS_PROXY on every connection (the port is per session — never copy it).
 * Usage as a library: const r = await require('./http_relay.cjs').start(); ... r.url, r.close()
 */
const http = require('http');
const net = require('net');
const { URL } = require('url');

function upstream(){
  const raw = process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY || process.env.http_proxy || '';
  if (!raw) return null;
  try{ const u = new URL(raw); return { host: u.hostname, port: +u.port || 80 }; }catch(e){ return null; }
}
const TELEMETRY = /(^|\.)(google|gstatic|googleapis|gvt1|gvt2|doubleclick|mozilla|firefox)\.(com|net|org)$/i;

function tunnel(host, port, cb){
  const up = upstream();
  if (!up) return cb(new Error('no upstream proxy'));
  const sock = net.connect(up.port, up.host, () => {
    sock.write('CONNECT ' + host + ':' + port + ' HTTP/1.1\r\nHost: ' + host + ':' + port + '\r\nProxy-Connection: keep-alive\r\n\r\n');
  });
  let banner = Buffer.alloc(0), done = false;
  const onData = chunk => {
    if (done) return;
    banner = Buffer.concat([banner, chunk]);
    const end = banner.indexOf('\r\n\r\n');
    if (end < 0) return;
    done = true; sock.removeListener('data', onData);
    const status = banner.slice(0, end).toString('latin1');
    if (!/^HTTP\/1\.[01] 200/.test(status)){ sock.destroy(); return cb(new Error('CONNECT refused: ' + status.split('\r\n')[0])); }
    const rest = banner.slice(end + 4);
    cb(null, sock, rest);
  };
  sock.on('data', onData);
  sock.on('error', e => { if (!done){ done = true; cb(e); } });
}

function start({ port = 0, verbose = false } = {}){
  const log = (...a) => { if (verbose) console.error('[http_relay]', ...a); };
  const server = http.createServer((req, res) => {
    let u; try{ u = new URL(req.url); }catch(e){ res.writeHead(400); return res.end(); }
    if (TELEMETRY.test(u.hostname)){ res.writeHead(204, { 'content-length': 0 }); return res.end(); }
    tunnel(u.hostname, +u.port || 80, (err, sock) => {
      if (err){ log('plain fail', u.host, err.message); res.writeHead(502); return res.end(); }
      const headers = Object.assign({}, req.headers); delete headers['proxy-connection']; headers.host = u.host; headers.connection = 'close';
      const preq = http.request({ createConnection: () => sock, host: u.hostname, path: u.pathname + u.search, method: req.method, headers }, pres => {
        res.writeHead(pres.statusCode, pres.headers); pres.pipe(res);
      });
      preq.on('error', e => { log('plain req error', e.message); try{ res.writeHead(502); res.end(); }catch(_){} });
      req.pipe(preq);
    });
  });
  server.on('connect', (req, clientSocket, head) => {
    const [host, portStr] = req.url.split(':');
    if (TELEMETRY.test(host)){ clientSocket.end('HTTP/1.1 502 Blocked\r\n\r\n'); return; }
    tunnel(host, +portStr || 443, (err, sock, rest) => {
      if (err){ log('connect fail', host, err.message); try{ clientSocket.end('HTTP/1.1 502 Bad Gateway\r\n\r\n'); }catch(_){} return; }
      clientSocket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
      if (rest && rest.length) clientSocket.write(rest);
      if (head && head.length) sock.write(head);
      sock.pipe(clientSocket); clientSocket.pipe(sock);
      const kill = () => { try{ sock.destroy(); }catch(_){} try{ clientSocket.destroy(); }catch(_){} };
      sock.on('error', kill); clientSocket.on('error', kill);
    });
  });
  return new Promise(r => server.listen(port, '127.0.0.1', () => {
    const p = server.address().port;
    r({ url: 'http://127.0.0.1:' + p, port: p, close: () => server.close() });
  }));
}
module.exports = { start };
if (require.main === module){ start({ port: +(process.argv[2] || 0), verbose: true }).then(r => console.log('relay', r.url)); }
