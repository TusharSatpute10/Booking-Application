import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';

const files = {
  '/': ['index.html', 'text/html'],
  '/app.js': ['app.js', 'text/javascript'],
  '/style.css': ['style.css', 'text/css']
};

function run(command, args, input) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['pipe', 'pipe', 'inherit'], timeout: 20000 });
    let output = '';
    child.on('error', reject);
    child.stdout.setEncoding('utf8').on('data', chunk => output += chunk);
    child.on('close', code => code === 0 ? resolve(output) : reject(new Error(command + ' failed')));
    child.stdin.on('error', reject);
    child.stdin.end(input);
  });
}

createServer(async (req, res) => {
  const reply = (status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(data));
  };
  try {
    if (req.method === 'GET' && Object.hasOwn(files, req.url)) {
      const [file, type] = files[req.url];
      const content = await readFile('public/' + file);
      res.writeHead(200, { 'Content-Type': type + '; charset=utf-8' });
      return res.end(content);
    }
    const route = req.method + ' ' + req.url;
    const action = {
      'GET /api/dashboard': 'dashboard',
      'POST /api/bookings': 'booking',
      'POST /api/orders': 'order'
    }[route];
    if (!action) return reply(404, { error: 'Page not found.' });
    let body = {};
    if (req.method === 'POST') {
      if (req.headers['content-type']?.split(';')[0] !== 'application/json')
        return reply(415, { error: 'Expected JSON.' });
      let raw = '';
      req.setEncoding('utf8');
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 8192) return reply(413, { error: 'Entry too long.' });
      }
      try { body = JSON.parse(raw); }
      catch { return reply(400, { error: 'Invalid request.' }); }
      const qty = String(body?.qty ?? '');
      if (/[^0-9.]/.test(qty) || !['string','number'].includes(typeof body?.qty))
        return reply(400, { error: 'Enter a quantity greater than zero.' });
      const error = await run('java', ['-cp', 'build', 'Quantity'], qty);
      if (error) return reply(400, { error });
      body.qty = qty;
    }
    const result = JSON.parse(await run(process.platform === 'win32' ? 'python' : 'python3', ['database.py', action], JSON.stringify(body)));
    reply(result.error ? 400 : 200, result);
  } catch (err) {
    console.error(err);
    reply(500, { error: 'Could not reach the booking service. Check the connection and reload.' });
  }
}).listen(process.env.PORT || 3000, process.env.APP_HOST || '127.0.0.1');
