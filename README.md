# Dienstgruppenschach

Schach für die Dienstgruppe, als Web-App auf Android, iPhone und PC. Sie lässt sich zum Startbildschirm hinzufügen.

- **Anmelden** mit Gruppencode, Name und eigener PIN
- **Herausfordern:** eine Person oder alle; ohne Uhr (bis 14 Tage pro Zug), 5, 10 oder 15 min + 10 s
- **Online spielen**, jeder auf seinem Gerät, mit allen Schachregeln, Remisangebot, Aufgabe, Revanche und Zuschauen
- **Ergebnisse vom echten Brett eintragen.** Sie zählen, sobald der Gegner bestätigt.
- **Üben gegen den Bot** in vier Stärken. Zählt nicht und bleibt auf dem Gerät, außer man teilt das Ergebnis (`players/<name>/bot`).
- **Designs pro Person:** 8 Farben, 4 Materialien, 6 Welten mit bewegtem Hintergrund und eigenen Schlageffekten (abschaltbar); Brett, Figuren und Hintergrund frei mischbar
- **Elo-Rangliste** mit Verlauf und direktem Vergleich

## Elo

Start bei 1200. K-Faktor 40 in den ersten 10 Partien, danach 20. Die Wertung wird nicht gespeichert, sondern immer aus allen
bestätigten Partien berechnet (`public/js/elo.js`). Wird eine Partie gelöscht, stimmt die Rangliste sofort wieder.

## Verwalter

Die erste Person, die sich anmeldet, wird Verwalter. Auf den Profilseiten kann sie PINs zurücksetzen und Spieler ausblenden,
in den Partien Ergebnisse löschen oder bestätigen.

## Aufbau

Einrichtung: siehe [EINRICHTUNG.md](EINRICHTUNG.md). Kein Build-Schritt für die App selbst; `npm start` startet sie lokal.
Solange in `public/config.js` `null` steht, läuft eine Demo ohne Datenbank.

| Was | Wo |
| --- | --- |
| Oberfläche und Ablauf | `public/js/app.js`, `public/style.css` |
| Brett | `public/js/brett.js` |
| Designs / Figuren / Hintergründe | `public/js/design.js` / `public/js/figuren.js` / `tools/szenen.js`, `tools/bilder.js` |
| Animationen | `public/js/effekte.js` |
| Materialfiguren (3D) | `tools/figuren3d.js` → `public/bilder/figuren` |
| Bot | `public/js/engine.js` (Suche), `public/js/bot.js` (Hintergrundprozess) |
| Datenbank / Demo | `public/js/store.js` / `public/js/demo.js` |
| Sicherheitsregeln (Quelle) | `tools/rules.js`, danach `npm run build:rules` |

Tests: `npm test` (Elo, Bot), `npm run test:rules` (Regeln im Firebase-Emulator, braucht Java 21).

Schachregeln: [chess.js](https://github.com/jhlywa/chess.js) (BSD-2). Figuren: Cburnett u. a., Wikimedia Commons, CC BY-SA 3.0,
angepasst von shaack; der Springer der übrigen Sätze ist davon abgeleitet. Alle anderen Figuren und Hintergründe sind eigene Zeichnungen.
Schriften: Barlow, Cinzel, MedievalSharp, Orbitron, Mochiy Pop One, Bangers, Kiwi Maru (OFL).
