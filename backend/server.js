require('dotenv').config({ path: require('node:path').join(__dirname, '.env') });
const mongoose = require('mongoose');
const app = require('./app');

const port = process.env.PORT ? Number(process.env.PORT) : 3000;

async function start() {
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT mora biti cijeli broj između 1 i 65535.');
  }
  if (!process.env.MONGO_URI) throw new Error('Nedostaje MONGO_URI konfiguracija.');
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET mora imati najmanje 32 znaka.');
  }
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB je povezan.');
  const server = app.listen(port, () => {
    console.log(`Nagradna igra radi na http://localhost:${port}`);
  });

  async function shutdown() {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  }
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch(error => {
  console.error('Pokretanje poslužitelja nije uspjelo:', error.message);
  process.exitCode = 1;
});
