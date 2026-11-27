const jwt = require('jsonwebtoken');

module.exports = function requireAdmin(req, res, next) {
  const token = req.cookies.adminToken;
  if (!token) {
    return res.status(401).json({ error: 'Potrebna je prijava administratora.' });
  }

  try {
    jwt.verify(token, process.env.JWT_SECRET, { issuer: 'nagradna-igra' });
    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Prijava je istekla. Prijavite se ponovno.' });
    }
    return next(error);
  }
};
