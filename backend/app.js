const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');

const app = express();
const frontendPath = path.resolve(__dirname, '../frontend');
const staticPath = fs.existsSync(path.join(frontendPath, 'dist'))
  ? path.join(frontendPath, 'dist')
  : frontendPath;

app.disable('x-powered-by');
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", 'https://cdn.jsdelivr.net'],
      fontSrc: ["'self'", 'https://cdn.jsdelivr.net', 'data:'],
      imgSrc: ["'self'", 'data:'],
      scriptSrc: ["'self'"]
    }
  }
}));
app.use(express.json({ limit: '20kb' }));
app.use(cookieParser());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api', require('./routes/public'));
app.use('/api/admin', require('./routes/admin'));
app.use(express.static(staticPath, { extensions: ['html'] }));
app.get('/admin', (req, res) => res.sendFile(path.join(staticPath, 'admin.html')));
app.use('/api', (req, res) => res.status(404).json({ error: 'API ruta nije pronađena.' }));
app.use((req, res) => res.status(404).send('Stranica nije pronađena.'));

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.status || (error.name === 'ValidationError' ? 400 : 500);
  if (status >= 500) console.error(error);
  res.status(status).json({
    error: status >= 500 ? 'Došlo je do pogreške na poslužitelju.' : error.message
  });
});

module.exports = app;
