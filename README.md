# Dienstgruppenschach

Schach für die Dienstgruppe, als Web-App auf Android, iPhone und PC. Sie lässt sich zum Startbildschirm hinzufügen.

- **Anmelden** mit Gruppencode, Name und eigener PIN
- **Einführung** mit persönlicher Begrüßung beim ersten Öffnen, im Profil wiederholbar (`public/js/tour.js`)
- **Herausfordern:** eine Person oder alle; ohne Uhr (24 Stunden pro Zug, danach endet die Partie von selbst, `public/js/frist.js`), 5, 10 oder 15 min + 10 s
- **Online spielen**, jeder auf seinem Gerät, mit allen Schachregeln, Remisangebot, Aufgabe, Revanche und Zuschauen
- **Ergebnisse vom echten Brett eintragen.** Sie zählen, sobald der Gegner bestätigt.
- **Üben gegen den Bot** in vier Stärken. Zählt nicht und bleibt auf dem Gerät, außer man teilt das Ergebnis (`players/<name>/bot`).
- **Designs pro Person:** 8 Farben, 4 Materialien, 7 Welten mit bewegtem Hintergrund und eigenen Schlageffekten (abschaltbar); Brett, Figuren und Hintergrund frei mischbar
- **Thron:** Wer jemanden schlägt, der weiter oben steht, nimmt dessen Platz ein. Monatspokal für die längste Zeit auf dem Thron
- **Elo-Rangliste** mit Verlauf und direktem Vergleich
- **Turniere** (jeder gegen jeden) mit Pokalen im Profil, dazu 56 Erfolge in Bronze, Silber und Gold (`public/js/ehren.js`)
- **Spaßpartien** ohne Wertung: Chaos, Bauernschlacht, Vorgabe, Nebel, König des Hügels, Drei Schachs, Joker (`public/js/modi.js`)
- **Dienstpass**: jeden Monat eine Saison mit 20 Stufen, Wochenaufgaben und einer Goldspur gegen Taler. Themen stehen in `public/js/pass.js`, Bilder in `public/js/saisonbilder.js`
- **Taler** (Spielgeld): Laden mit Profilbildern, Rahmen, goldenen Figuren und Titeln, dazu Kopfgelder, Wetten und Geschenke untereinander oder vom Verwalter und Orden, die man nur anderen verleihen kann, und Trostpreise nach Niederlagen, dazu ein Beutezähler fürs Profil (`public/js/taler.js`)
- **Zuschauen** bei laufenden Partien: alle sehen, wer zuschaut; Zuschauer dürfen reagieren, abschaltbar
- **Trainer** gegen den Bot: warnt vor groben Fehlern
- **Partie-Analyse:** Der Bot zeigt den entscheidenden Fehler und den besseren Zug, gerechnet auf dem eigenen Gerät
- **Chat** für die ganze Gruppe und in jeder Partie, auch für Zuschauer (`public/js/chat.js`); der Verwalter kann Nachrichten löschen
- **Reaktionen** während der Partie, dazu Emojis mit Auftritt aus dem Laden (`public/js/emoji.js`, gezeichnet in `public/js/szenen.js`)
- **Benachrichtigungen** bei geschlossener App, sobald der Verwalter den Weiterleiter eingerichtet hat

## Elo

Start bei 1200. K-Faktor 40 in den ersten 10 Partien, danach 20. Die Wertung wird nicht gespeichert, sondern immer aus allen
bestätigten Partien berechnet (`public/js/elo.js`). Wird eine Partie gelöscht, stimmt die Rangliste sofort wieder.

## Verwalter

Die erste Person, die sich anmeldet, wird Verwalter. Auf den Profilseiten kann sie PINs zurücksetzen und Spieler ausblenden,
in den Partien Ergebnisse löschen oder bestätigen, Turniere anlegen und auf dem eigenen Profil eine Sicherung herunterladen.
Die Sicherung enthält Spieler und Partien, aber keine PINs, keinen Gruppencode und keine Push-Zugänge. Zurückspielen geht in der
Firebase-Konsole: die Abschnitte `players` und `games` der Datei jeweils beim gleichnamigen Knoten importieren.

Den Gruppencode kennt nur, wer ihn festgelegt hat. Ist er vergessen, führt „Neuer Gruppencode“ auf dem Profil durch den Wechsel in der Firebase-Konsole.

## Benachrichtigungen

Browser dürfen die Push-Server nicht direkt ansprechen. Deshalb reicht ein kleiner Cloudflare Worker (`push-dienst/`) die Nachrichten
durch. Verschlüsselt und signiert wird in der App (`public/js/push.js`), der Worker kann nichts mitlesen. Eingerichtet wird er auf dem
Profil des Verwalters. Der Code zum Einfügen bei Cloudflare liegt als Kopie in `public/weiterleiter.txt`. Die Schlüssel entstehen dabei in der App und liegen unter `players/<Verwalter>/push`, lesbar nur für
Mitglieder der Gruppe. Geräte liegen unter `players/<name>/geraete`, die Auswahl der Themen unter `players/<name>/pushwahl` (Liste und Voreinstellung in `ARTEN`, `public/js/push.js`). Wer das Repo kopiert, passt `SEITE` in `push-dienst/src/index.js` (und der Kopie) sowie `APP` in `push-dienst/wrangler.jsonc` an.

## Aufbau

Einrichtung: siehe [EINRICHTUNG.md](EINRICHTUNG.md). Kein Build-Schritt für die App selbst; `npm start` startet sie lokal.
Solange in `public/config.js` `null` steht, läuft eine Demo ohne Datenbank.

| Was | Wo |
| --- | --- |
| Oberfläche und Ablauf | `public/js/app.js`, `public/style.css` |
| Brett | `public/js/brett.js` |
| Designs / Figuren / Hintergründe | `public/js/design.js` / `public/js/figuren.js` / `tools/szenen.js`, `tools/bilder.js` |
| Animationen | `public/js/effekte.js` |
| Materialfiguren | `tools/figuren2d.js` → `public/bilder/figuren` |
| Bot | `public/js/engine.js` (Suche), `public/js/bot.js` (Hintergrundprozess) |
| Ideen und Fehler | `public/js/meldung.js` |
| Taler / Kontoauszug | `public/js/taler.js` / `public/js/konto.js` |
| Analyse / Wertungen / Push | `public/js/analyse.js` / `public/js/ehren.js` / `public/js/push.js`, `push-dienst/` |
| Datenbank / Demo | `public/js/store.js` / `public/js/demo.js` |
| Sicherheitsregeln (Quelle) | `tools/rules.js`, danach `npm run build:rules` |

Tests: `npm test` (Elo, Bot, Wertungen, Push), `npm run test:rules` (Regeln im Firebase-Emulator, braucht Java 21).

Schachregeln: [chess.js](https://github.com/jhlywa/chess.js) (BSD-2). Figuren: Cburnett u. a., Wikimedia Commons, CC BY-SA 3.0,
angepasst von shaack; der Springer der übrigen Sätze ist davon abgeleitet. Alle anderen Figuren und Hintergründe sind eigene Zeichnungen.
Schriften: Barlow, Cinzel, MedievalSharp, Orbitron, Mochiy Pop One, Bangers, Kiwi Maru (OFL).

Bei jeder neuen Version: `CACHE` in `public/sw.js` hochzählen und in `public/js/neues.js` eintragen, was sich geändert hat. Jeder Spieler sieht beim Öffnen alles seit seinem letzten Besuch.
