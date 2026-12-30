# Einrichtung (einmalig, etwa 10 Minuten)

### 1. Firebase (Datenbank)
1. https://console.firebase.google.com öffnen, **„Projekt erstellen“**, Name z. B. `dienstgruppenschach`.
   Google Analytics wird nicht gebraucht. Bitte ein eigenes Projekt nehmen, nicht das der Drohnenlage.
2. **Build → Authentication → Jetzt starten → Anmeldemethode → „Anonym“ aktivieren** → Speichern
3. **Build → Realtime Database → Datenbank erstellen**, Standort **Belgien (europe-west1)**, „Im gesperrten Modus starten“
4. Reiter **„Regeln“**: alles löschen, den kompletten Inhalt von `database.rules.json` einfügen, **„Veröffentlichen“**.
5. Zahnrad ⚙ → **Projekteinstellungen** → unten **„Meine Apps“** → Web-Symbol `</>` → Namen eingeben → „App registrieren“.
   Die angezeigten Werte in `public/config.js` eintragen, und zwar so:

   ```js
   export default {
     apiKey: "…",
     authDomain: "….firebaseapp.com",
     databaseURL: "https://…-default-rtdb.europe-west1.firebasedatabase.app",
     projectId: "…",
     appId: "…"
   };
   ```
   Fehlt `databaseURL`, steht sie oben in der Realtime Database.

### 2. GitHub Pages (Webseite)
Im Repository **Settings → Pages**, bei „Source“ **GitHub Actions** wählen. Danach veröffentlicht jeder Push auf `main` automatisch.
Der Link lautet `https://DEIN-NAME.github.io/Dienstgruppenschach/`.

### 3. Gruppe starten
1. **Als Erstes selbst öffnen**, bevor du den Link verteilst: Wer zuerst kommt, legt den Gruppencode fest und wird Verwalter.
2. Link und Gruppencode an die Dienstgruppe schicken. Jeder gibt seinen Namen ein und denkt sich eine PIN aus.

**PIN vergessen?** Als Verwalter das Profil öffnen → „PIN zurücksetzen“. Bei der nächsten Anmeldung wird eine neue festgelegt.

**Gruppencode ändern?** In der Firebase-Konsole unter „Daten“ die Einträge `code` und `founded` löschen und die App sofort selbst öffnen.
Alle Geräte brauchen danach den neuen Code. Spieler und Partien bleiben erhalten.

> Nach jeder Änderung an `database.rules.json` den Inhalt erneut unter „Regeln“ einfügen und veröffentlichen.
