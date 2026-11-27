# Nagradna igra

Web aplikacija za dnevne nogometne prognoze. Korisnički dio i administratorski dashboard poslužuje Express; podaci o utakmicama, sudionicima i postavkama spremaju se u MongoDB.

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
