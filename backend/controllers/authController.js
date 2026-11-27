const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const httpError = require('../utils/httpError');

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/api/admin',
  maxAge: 8 * 60 * 60 * 1000
};

async function login(req, res) {
  const { username, password } = req.body;
  if (typeof username !== 'string' || typeof password !== 'string') {
    throw httpError(400, 'Unesite korisničko ime i lozinku.');
  }
  if (!process.env.ADMIN_USERNAME || !process.env.ADMIN_PASSWORD_HASH) {
    throw httpError(503, 'Prijava administratora nije konfigurirana.');
  }

  const passwordMatches = await bcrypt.compare(password, process.env.ADMIN_PASSWORD_HASH);
  if (username !== process.env.ADMIN_USERNAME || !passwordMatches) {
    throw httpError(401, 'Korisničko ime ili lozinka nisu ispravni.');
  }

  const token = jwt.sign(
    { sub: process.env.ADMIN_USERNAME },
    process.env.JWT_SECRET,
    { expiresIn: '8h', issuer: 'nagradna-igra' }
  );
  res.cookie('adminToken', token, COOKIE_OPTIONS);
  res.json({ message: 'Uspješna prijava.' });
}

function logout(req, res) {
  res.clearCookie('adminToken', {
    httpOnly: COOKIE_OPTIONS.httpOnly,
    secure: COOKIE_OPTIONS.secure,
    sameSite: COOKIE_OPTIONS.sameSite,
    path: COOKIE_OPTIONS.path
  });
  res.json({ message: 'Odjavljeni ste.' });
}

function checkSession(req, res) {
  const token = req.cookies.adminToken;
  if (!token) return res.json({ authenticated: false });
  try {
    jwt.verify(token, process.env.JWT_SECRET, { issuer: 'nagradna-igra' });
    return res.json({ authenticated: true });
  } catch {
    res.clearCookie('adminToken', {
      httpOnly: COOKIE_OPTIONS.httpOnly,
      secure: COOKIE_OPTIONS.secure,
      sameSite: COOKIE_OPTIONS.sameSite,
      path: COOKIE_OPTIONS.path
    });
    return res.json({ authenticated: false });
  }
}

module.exports = { checkSession, login, logout };
