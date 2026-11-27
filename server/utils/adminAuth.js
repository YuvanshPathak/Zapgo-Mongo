// server/utils/adminAuth.js
// Admin credentials and session tokens live only on the server.
//
// ADMIN_USERS         "username:password" pairs separated by ";"
// ADMIN_TOKEN_SECRET  random string of at least 32 characters, used to sign tokens

const crypto = require('crypto');

const TOKEN_LIFETIME_MS = 2 * 60 * 60 * 1000; // 2 hours
const MIN_SECRET_LENGTH = 32;

function getAdmins() {
  return (process.env.ADMIN_USERS || '')
    .split(';')
    .map((pair) => {
      const colon = pair.indexOf(':');
      if (colon === -1) return null;
      return { username: pair.slice(0, colon).trim(), password: pair.slice(colon + 1) };
    })
    .filter((admin) => admin && admin.username && admin.password);
}

function getSigningKey() {
  const key = process.env.ADMIN_TOKEN_SECRET || '';
  return key.length >= MIN_SECRET_LENGTH ? key : null;
}

function isConfigured() {
  return Boolean(getSigningKey()) && getAdmins().length > 0;
}

// Compares fixed-length digests so response time does not reveal how much matched.
function safeEqual(a, b) {
  const digest = (value) => crypto.createHash('sha256').update(value).digest();
  return crypto.timingSafeEqual(digest(a), digest(b));
}

function checkCredentials(username, password) {
  let matched = false;
  for (const admin of getAdmins()) {
    const sameUser = safeEqual(admin.username, username);
    const samePassword = safeEqual(admin.password, password);
    if (sameUser && samePassword) matched = true;
  }
  return matched;
}

function sign(payload, key) {
  return crypto.createHmac('sha256', key).update(payload).digest('base64url');
}

function issueToken(username) {
  const expiresAt = Date.now() + TOKEN_LIFETIME_MS;
  const payload = Buffer.from(JSON.stringify({ sub: username, exp: expiresAt })).toString('base64url');
  return { token: `${payload}.${sign(payload, getSigningKey())}`, expiresAt };
}

// Returns { username } for a valid, unexpired token, otherwise null.
function readToken(token) {
  const key = getSigningKey();
  const [payload, signature, extra] = String(token).split('.');
  if (!key || !payload || !signature || extra !== undefined) return null;
  if (!safeEqual(signature, sign(payload, key))) return null;

  try {
    const { sub, exp } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof exp !== 'number' || exp <= Date.now()) return null;
    // Removing a user from ADMIN_USERS also ends that user's session.
    if (!getAdmins().some((admin) => admin.username === sub)) return null;
    return { username: sub };
  } catch {
    return null;
  }
}

module.exports = { isConfigured, checkCredentials, issueToken, readToken };
