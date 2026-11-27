# Nagradna igra

Web aplikacija za dnevne nogometne prognoze. Korisnički dio i administratorski dashboard poslužuje Express; podaci o utakmicama, sudionicima i postavkama spremaju se u MongoDB.

## Pokretanje

Potrebni su Node.js 18+ i lokalni MongoDB ili MongoDB Atlas.

1. Instalirajte backend i frontend pakete:

   ```sh
   npm install --prefix backend
   npm install --prefix frontend
   ```

2. Uredite već pripremljenu datoteku `backend/.env` i postavite svoju MongoDB adresu u `MONGO_URI`. Lokalno je unaprijed postavljena na `mongodb://127.0.0.1:27017/nagradna-igra`, a port je `3000`.
3. Za promjenu početne admin lozinke generirajte novi bcrypt hash:

   ```sh
   npm run admin:hash --prefix backend
   ```

   Kopirajte hash u `ADMIN_PASSWORD_HASH` u `.env` i po želji promijenite `ADMIN_USERNAME`. `JWT_SECRET` je već nasumično generiran.
4. Pokrenite MongoDB. Zatim u odvojenim terminalima pokrenite backend s nodemonom i frontend:

   ```sh
   npm run dev
   npm run dev:frontend
   ```

`npm run dev` pokreće backend kroz nodemon, a `npm run dev:frontend` pokreće frontend. Frontend je dostupan na `http://localhost:5173`, a admin sučelje na `http://localhost:5173/admin.html`. Vite prosljeđuje API zahtjeve backendu na portu 3000. Backend također poslužuje obje stranice: `http://localhost:3000` i `http://localhost:3000/admin`.

Početna admin prijava: **username `admin`**, **password `NagradnaIgra2026!`**. Promijeni je prije javne/produkcijske upotrebe.

Bootstrap 5.3 se učitava s jsDelivr CDN-a. Za potpuno offline korištenje preuzmite Bootstrap i poslužite njegove CSS datoteke lokalno.

## Korištenje

- Administrator može dodati do 10 utakmica po datumu, čak i nakon što su korisnici počeli slati prognoze. Unos utakmica zaključava se kad počne utakmica s najkasnijim početkom. Korisničke prognoze i dalje se zatvaraju zasebno prema postavljenom broju minuta prije početka (zadano 60).
- Drugi korak prikazuje sve utakmice koje još nisu počele. Ako je rok za prognozu pojedine utakmice prošao, ona ostaje vidljiva, ali nije moguće unijeti prognozu za nju.
- Korisnici unose prognozu za svaku otvorenu utakmicu, zatim email. Ista email adresa može sudjelovati jednom po danu.
- Kasnije dodane utakmice ne mijenjaju prognoze sudionika koji su već poslali prijavu; vidljive su sudionicima koji prijavu pošalju nakon dodavanja.
- Administrator unosi stvarni rezultat nakon početka utakmice. Dashboard prikazuje poredak prema točnim rezultatima te, kad su svi rezultati uneseni, popise svih pogođenih i svih promašenih prognoza.
- Nakon unosa svih stvarnih rezultata sustav automatski nasumično odabere jednog pobjednika iz skupine sudionika koji su sve pogodili. Izbor se sprema po datumu i ne može se ponovno izvući.
- Nakon što spremi stvarni rezultat, administrator može ukloniti odigranu utakmicu; prognoza te utakmice uklanja se iz svih prijava, a poredak se ponovno izračunava.
- Administrator može otvoriti prognoze uz email sudionika, urediti ili ukloniti pojedinu prognozu te spremiti stvarni rezultat utakmice. Poredak se nakon promjene ponovno izračunava; ako se ukloni zadnja prognoza, uklanja se i prijava sudionika za taj dan.
- Promjene vremena početka i brisanje utakmice ograničeni su nakon početka ili zaprimanja prognoza, kako se ne bi narušili postojeći unosi.

Pokrenite provjere pomoću `npm test`.
