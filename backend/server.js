/*
 * NAGRADNA IGRA — POSLUŽITELJ
 *
 * Aplikacija za dnevne nogometne prognoze. Poslužitelj pokreće Express,
 * povezuje se s MongoDB bazom, izlaže javni dio za sudionike i administratorski
 * API te poslužuje korisničko sučelje iz ../frontend. Ako postoji izgrađena
 * verzija frontend/dist, poslužuje se ona; inače se koristi ../frontend.
 *
 * POSTAVLJANJE
 * 1. Instalirajte Node.js i pokrenite MongoDB (lokalno ili koristite MongoDB
 *    Atlas), pa iz korijena projekta instalirajte ovisnosti:
 *       npm install --prefix backend
 *       npm install --prefix frontend
 * 2. Napravite datoteku backend/.env. Poslužitelj učitava konfiguraciju upravo
 *    iz te datoteke. Obvezne vrijednosti:
 *       MONGO_URI=mongodb://127.0.0.1:27017/nagradna-igra
 *       JWT_SECRET=nasumican-tajni-string-od-najmanje-32-znaka
 *    Opcionalno:
 *       PORT=3000
 *       ADMIN_USERNAME=admin
 *       ADMIN_PASSWORD_HASH=<bcrypt hash lozinke administratora>
 *    PORT je zadano 3000. Za administratorsku prijavu postavite korisničko
 *    ime i bcrypt hash lozinke. Hash izradite u interaktivnom terminalu:
 *       npm --prefix backend run admin:hash
 *    Skripta traži lozinku od najmanje 12 znakova i ispisuje hash; unesite ga
 *    kao ADMIN_PASSWORD_HASH u backend/.env. Ne pohranjujte običnu lozinku.
 *
 * POKRETANJE
 *    Iz korijena projekta:
 *       npm start                  (poslužitelj)
 *       npm run dev                (poslužitelj s automatskim restartom)
 *       npm test                   (backend testovi)
 *    Ili iz mape backend: npm start / npm run dev / npm test.
 *    Po uspješnom pokretanju otvorite http://localhost:3000. Za razvoj
 *    frontend sučelja pokrenite i `npm run dev:frontend` iz korijena te
 *    otvorite http://localhost:5173; Vite prosljeđuje /api zahtjeve na
 *    poslužitelj na portu 3000. Produkcijski frontend možete izgraditi s
 *    `npm run build:frontend`; tada će ga Express posluživati iz frontend/dist.
 *    Provjera dostupnosti API-ja: GET /api/health.
 *
 * KORIŠTENJE
 * - Sudionik na početnoj stranici odabire ponuđene utakmice, unosi prognoze
 *   za utakmice kojima rok nije istekao, zatim email i šalje prijavu.
 *   Ista email adresa može sudjelovati jednom po danu.
 * - Administrator otvara /admin i prijavljuje se postavljenim podacima.
 *   Može odabrati datum, dodati do 10 utakmica dnevno, urediti ili obrisati
 *   utakmicu prije početka, te podesiti koliko minuta prije početka se zatvara
 *   prognoziranje (zadano 60; dozvoljeno 0–1440 minuta).
 * - Unos novih utakmica zaključava se kad počne najkasnija utakmica tog dana.
 *   Stvarne rezultate administrator unosi nakon početka utakmice. Dashboard
 *   prikazuje poredak i, nakon unosa svih rezultata, pogođene i promašene
 *   prognoze. Ako postoje sudionici koji su sve pogodili, pobjednik se
 *   nasumično izvlači i izbor se trajno sprema za taj datum.
 * - Odigranu utakmicu moguće je ukloniti nakon unosa rezultata; pripadajuće
 *   prognoze uklanjaju se iz prijava, a poredak se ponovno izračunava.
 *
 * Zaštita administratorskog API-ja koristi potpisanu sesijsku cookie, JWT_SECRET
 * i bcrypt hash. Administratorska prijava ograničena je na 10 pokušaja u
 * 15 minuta. Prije produkcijske uporabe postavite sigurne tajne, HTTPS i
 * odgovarajuću MongoDB instancu.
 *
 * Aplikaciju je razvio Nenad Kežić.
 */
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
