const http = require('http');
const path = require('path');
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');

const PORT = process.env.PORT || 3000;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'case.db');

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new DatabaseSync(DB_PATH);

db.exec(`
  CREATE TABLE IF NOT EXISTS timeline_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    case_tag TEXT NOT NULL,
    entry_date TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    case_tag TEXT NOT NULL,
    doc_date TEXT,
    category TEXT,
    file_name TEXT,
    description TEXT,
    link_url TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS contacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    case_tag TEXT NOT NULL,
    contact_date TEXT,
    agency TEXT,
    person TEXT,
    method TEXT,
    reference_number TEXT,
    notes TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS eprns (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    case_tag TEXT NOT NULL,
    sent_date TEXT,
    recipient TEXT,
    method TEXT,
    status TEXT DEFAULT 'sent',
    follow_up_date TEXT,
    notes TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
`);

function send(res, status, body, contentType = 'application/json') {
  res.writeHead(status, {
    'Content-Type': contentType,
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => (data += chunk));
    req.on('end', () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

const TABLES = {
  timeline: { table: 'timeline_entries', fields: ['case_tag', 'entry_date', 'title', 'description'] },
  documents: { table: 'documents', fields: ['case_tag', 'doc_date', 'category', 'file_name', 'description', 'link_url'] },
  contacts: { table: 'contacts', fields: ['case_tag', 'contact_date', 'agency', 'person', 'method', 'reference_number', 'notes'] },
  eprns: { table: 'eprns', fields: ['case_tag', 'sent_date', 'recipient', 'method', 'status', 'follow_up_date', 'notes'] },
};

function handleApi(req, res, resource, id) {
  const config = TABLES[resource];
  if (!config) return send(res, 404, { error: 'Unknown resource' });
  const { table, fields } = config;

  if (req.method === 'GET' && !id) {
    const rows = db.prepare(`SELECT * FROM ${table} ORDER BY id DESC`).all();
    return send(res, 200, rows);
  }

  if (req.method === 'POST' && !id) {
    return readBody(req).then((body) => {
      const cols = fields.filter((f) => body[f] !== undefined);
      if (cols.length === 0) return send(res, 400, { error: 'No fields provided' });
      const placeholders = cols.map(() => '?').join(', ');
      const stmt = db.prepare(`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`);
      const result = stmt.run(...cols.map((c) => body[c]));
      const row = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(result.lastInsertRowid);
      send(res, 201, row);
    }).catch((e) => send(res, 400, { error: e.message }));
  }

  if (req.method === 'PUT' && id) {
    return readBody(req).then((body) => {
      const cols = fields.filter((f) => body[f] !== undefined);
      if (cols.length === 0) return send(res, 400, { error: 'No fields provided' });
      const setClause = cols.map((c) => `${c} = ?`).join(', ');
      const stmt = db.prepare(`UPDATE ${table} SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`);
      stmt.run(...cols.map((c) => body[c]), id);
      const row = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(id);
      if (!row) return send(res, 404, { error: 'Not found' });
      send(res, 200, row);
    }).catch((e) => send(res, 400, { error: e.message }));
  }

  if (req.method === 'DELETE' && id) {
    db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id);
    return send(res, 200, { deleted: true, id: Number(id) });
  }

  return send(res, 405, { error: 'Method not allowed' });
}

const MIME = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

function serveStatic(req, res, urlPath) {
  let filePath = urlPath === '/' ? '/index.html' : urlPath;
  filePath = path.join(__dirname, 'public', filePath);
  if (!filePath.startsWith(path.join(__dirname, 'public'))) {
    return send(res, 403, 'Forbidden', 'text/plain');
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      return send(res, 404, 'Not found', 'text/plain');
    }
    const ext = path.extname(filePath);
    send(res, 200, data, MIME[ext] || 'application/octet-stream');
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === 'OPTIONS') {
    return send(res, 204, '');
  }

  if (url.pathname.startsWith('/api/')) {
    const parts = url.pathname.split('/').filter(Boolean); // ['api', 'resource', 'id?']
    const resource = parts[1];
    const id = parts[2];
    return handleApi(req, res, resource, id);
  }

  return serveStatic(req, res, url.pathname);
});

server.listen(PORT, () => {
  console.log(`Case site server running on port ${PORT}`);
  console.log(`Database at ${DB_PATH}`);
});
