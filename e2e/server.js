import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const page = new URL('../app/index.html', import.meta.url);

createServer(async (req, res) => {
  if (new URL(req.url, 'http://x').pathname !== '/') {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(await readFile(page));
}).listen(Number(process.argv[2]), '127.0.0.1');
