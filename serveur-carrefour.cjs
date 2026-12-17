const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const port = 8765;
const host = '127.0.0.1';
const origin = `http://${host}:${port}`;
const page = fs.readFileSync(path.join(__dirname, 'flemme-de-faire-les-courses.html'));
const scavio = 'https://api.scavio.dev/api/v1/carrefour/';
let driveRef;

function send(response, status, content) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  response.end(JSON.stringify(content));
}

function failure(message, status = 502) {
  return Object.assign(new Error(message), { status });
}

async function requestScavio(endpoint, key, payload) {
  let response;
  try {
    response = await fetch(scavio + endpoint, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20000),
      redirect: 'error'
    });
  } catch {
    throw failure('Scavio est inaccessible. Vérifie ta connexion Internet.');
  }
  if ([401, 403].includes(response.status)) throw failure('Scavio a refusé la clé API.', 401);
  if ([402, 429].includes(response.status)) throw failure('Vérifie ton quota de requêtes dans Scavio.', 429);
  if (!response.ok) throw failure('Scavio n’a pas pu lire le catalogue pour cette demande.');
  const result = await response.json();
  return result.data;
}

function findDrive(stores) {
  const store = stores.find(item =>
    String(item.address?.postal_code) === '59290' &&
    /wasquehal/i.test(item.slug || item.name || '') &&
    /cottignies/i.test(item.address.line1 || '')
  );
  const pickups = (store?.pickup_refs || []).filter(item =>
    /^\d+$/.test(item.ref) && !/pieton|piéton|livraison|delivery|ret(?:rait)?\s?2h/i.test(item.name + ' ' + item.type)
  );
  return pickups.find(item => /parking/i.test(item.name))?.ref ||
    (pickups.length === 1 ? pickups[0].ref : null);
}

function asProduct(item) {
  return {
    ean: String(item.ean),
    name: item.title,
    format: item.packaging || item.format || '',
    price: Number.isFinite(item.price) ? item.price : null,
    available: typeof item.available === 'boolean' ? item.available : null,
    category: item.category || 'Produits du Drive'
  };
}

async function search(key, query, pageNumber) {
  if (!driveRef) {
    const location = await requestScavio('stores', key, { postal_code: '59290', service: 'drive', limit: 20 });
    driveRef = findDrive(location?.stores || []);
    if (!driveRef) throw failure('Le point de retrait de l’avenue du Grand Cottignies est introuvable chez Scavio.');
  }
  const result = await requestScavio('search', key, {
    query, country: 'fr', store: driveRef, page: pageNumber
  });
  if (String(result?.store) !== String(driveRef) || !Array.isArray(result.items)) {
    throw failure('La réponse ne correspond pas au Drive de Wasquehal.');
  }
  return {
    totalPages: Math.min(result.total_pages || 1, 500),
    products: result.items.filter(item => /^\d{8,14}$/.test(item.ean) && typeof item.title === 'string')
      .filter(item => item.seller == null).map(asProduct)
  };
}

async function readBody(request) {
  let data = '';
  for await (const chunk of request) {
    data += chunk;
    if (data.length > 4096) throw failure('Requête trop longue.', 413);
  }
  try {
    return JSON.parse(data);
  } catch {
    throw failure('Requête illisible.', 400);
  }
}

async function handle(request, response) {
  if (request.headers.host !== `${host}:${port}`) return send(response, 403, {});
  if (request.method === 'GET' && request.url === '/') {
    response.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; form-action 'self' https://www.carrefour.fr; base-uri 'none'; frame-ancestors 'none'"
    });
    return response.end(page);
  }
  if (request.method !== 'POST' || request.url !== '/api/catalogue') return send(response, 404, {});
  if (request.headers.origin !== origin || request.headers['content-type'] !== 'application/json') {
    return send(response, 403, {});
  }
  const input = await readBody(request);
  if (!input || typeof input.key !== 'string' || !/^sk_[A-Za-z0-9_-]{1,250}$/.test(input.key)) {
    throw failure('Renseigne ta clé API Scavio.', 400);
  }
  const query = typeof input.query === 'string' ? input.query.trim() : '';
  if (!query || query.length > 200 || !Number.isInteger(input.page) || input.page < 1 || input.page > 500) {
    throw failure('Saisis un produit à rechercher.', 400);
  }
  return send(response, 200, await search(input.key, query, input.page));
}

if (require.main === module) {
  http.createServer((request, response) => {
    handle(request, response).catch(error => {
      if (!response.headersSent) send(response, error.status || 502, {
        error: error.status ? error.message : 'Le catalogue a renvoyé une réponse inattendue.'
      });
    });
  }).listen(port, host, () => process.stdout.write(`Ouvre ${origin} dans ton navigateur.\n`));
}

module.exports = { findDrive, handle };
