const crypto = require('crypto');

const SESSION_COOKIE = 'propulse_session';
const SESSION_DAYS = 7;

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function validatePassword(password) {
  return typeof password === 'string'
    && password.length >= 12
    && /[a-z]/.test(password)
    && /[A-Z]/.test(password)
    && /\d/.test(password);
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  try {
    const [salt, expectedHex] = String(storedHash).split(':');
    const actual = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

function parseCookies(header = '') {
  return header.split(';').reduce((cookies, part) => {
    const separator = part.indexOf('=');
    if (separator < 0) return cookies;
    const key = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();
    if (key) cookies[key] = decodeURIComponent(value);
    return cookies;
  }, {});
}

function tokenHash(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function createSession(db, userId, req, res) {
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
  await db.run(
    `INSERT INTO sessions (token_hash, user_id, expires_at, ip_address, user_agent)
     VALUES (?, ?, ?, ?, ?)`,
    [tokenHash(token), userId, expiresAt, req.ip || null, req.get('user-agent') || null]
  );
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_DAYS * 86400000,
    path: '/',
  });
}

async function destroySession(db, req, res) {
  const token = parseCookies(req.headers.cookie)[SESSION_COOKIE];
  if (token) await db.run('DELETE FROM sessions WHERE token_hash = ?', [tokenHash(token)]);
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });
}

function authMiddleware(db) {
  return async (req, res, next) => {
    try {
      const token = parseCookies(req.headers.cookie)[SESSION_COOKIE];
      if (!token) return res.status(401).json({ error: 'Authentication required.' });

      const user = await db.get(
        `SELECT users.id, users.email, users.name, users.role, users.company_id,
                companies.name AS company_name
         FROM sessions
         JOIN users ON users.id = sessions.user_id
         JOIN companies ON companies.id = users.company_id
         WHERE sessions.token_hash = ?
           AND sessions.revoked_at IS NULL
           AND sessions.expires_at > CURRENT_TIMESTAMP
           AND users.status = 'active'`,
        [tokenHash(token)]
      );
      if (!user) return res.status(401).json({ error: 'Session is invalid or expired.' });

      req.auth = {
        userId: user.id,
        companyId: user.company_id,
        email: user.email,
        name: user.name,
        role: user.role,
        companyName: user.company_name,
      };
      next();
    } catch (error) {
      next(error);
    }
  };
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.auth || !roles.includes(req.auth.role)) {
      return res.status(403).json({ error: 'You do not have permission to perform this action.' });
    }
    next();
  };
}

module.exports = {
  authMiddleware,
  createSession,
  destroySession,
  hashPassword,
  normalizeEmail,
  requireRole,
  validatePassword,
  verifyPassword,
};

