// middleware/verifyAdmin.js
// Checks the admin session token in the Authorization header.
// Used by admin-only routes where Firebase Auth is not available
// (admin logs in via username/password, not Firebase).

const { readToken } = require('../utils/adminAuth');

const verifyAdmin = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }

  const admin = readToken(authHeader.slice('Bearer '.length));

  if (!admin) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }

  req.admin = admin;
  next();
};

module.exports = verifyAdmin;
