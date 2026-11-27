const { isConfigured, checkCredentials, issueToken } = require('../utils/adminAuth');

// ── POST /api/admin/login ─────────────────────────────────────────────────────
// Checks the username and password on the server and returns a short-lived token.
const login = (req, res) => {
  if (!isConfigured()) {
    console.error('Admin login unavailable: set ADMIN_USERS and ADMIN_TOKEN_SECRET.');
    return res.status(503).json({ success: false, error: 'Admin login is not configured on the server' });
  }

  const { username, password } = req.body || {};
  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ success: false, error: 'Username and password are required' });
  }

  if (!checkCredentials(username, password)) {
    return res.status(401).json({ success: false, error: 'Invalid username or password' });
  }

  res.status(200).json({ success: true, ...issueToken(username) });
};

module.exports = { login };
