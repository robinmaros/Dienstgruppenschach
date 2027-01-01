// Verbindung zur Firebase Realtime Database. demo.js bietet dieselben Funktionen ohne Datenbank.
import * as FB from '../vendor/firebase.js';

export async function hash(...teile) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(teile.join('|')));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}

export const codeHash = code => hash('dgs-code', code.trim().toLowerCase());

export async function firebaseStore(config) {
  const app = FB.initializeApp(config), auth = FB.getAuth(app), db = FB.getDatabase(app);
  if (config.emulator) {
    FB.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    FB.connectDatabaseEmulator(db, '127.0.0.1', 9000);
  }
  const { user } = await FB.signInAnonymously(auth);
  const uid = user.uid, ref = p => FB.ref(db, p);
  const get = async p => { try { return (await FB.get(ref(p))).val(); } catch (e) { if (/permission/i.test(e.message)) return null; throw e; } };
  const update = m => FB.update(ref('/'), m);
  let skew = 0;
  FB.onValue(ref('.info/serverTimeOffset'), s => { skew = s.val() || 0; });

  // Ruft die Daten schon ab, während wer() noch prüft, wer angemeldet ist. Gibt eine Funktion zum Beenden zurück
  const vorab = () => { const l = ['players', 'games', 'offers', 'presence', 'admin'].map(k => FB.onValue(ref(k), () => {}, () => {})); return () => l.forEach(f => f()); };

  return {
    demo: false, vorab, TS: FB.serverTimestamp(), now: () => Date.now() + skew, update,
    on: (path, cb, err) => FB.onValue(ref(path), s => cb(s.val()), err),
    gegruendet: async () => !!(await get('founded')),
    // Gruppencode: der erste Aufruf legt ihn fest, danach muss er stimmen
    async beitreten(code) {
      const h = await codeHash(code);
      if (!await get('founded')) await update({ code: h, founded: true });
      await update({ ['members/' + uid]: h });
    },
    // Nur wer den aktuellen Code hat, darf lesen; nach einem Codewechsel müssen ihn alle neu eingeben
    istMitglied: async () => { try { await FB.get(ref('admin')); return true; } catch (e) { if (/permission/i.test(e.message)) return false; throw e; } },
    // Neue Namen legen ihre PIN hier fest, bekannte müssen sie treffen
    async anmelden(pid, name, pin, neu) {
      const h = await hash('dgs-pin', pid, pin);
      if (neu) await update({ ['pins/' + pid]: h });
      await update({ ['sessions/' + uid]: { pid, pin: h } });
      if (!await get('players/' + pid)) await update({ ['players/' + pid]: { name, seit: FB.serverTimestamp() } });
      if (await get('admin') == null) await update({ admin: pid }).catch(() => {});
    },
    async wer() {
      const s = await get('sessions/' + uid);
      const p = s && await get('players/' + s.pid); if (!p) return null;
      if (p.off === 'bann') return s.pid; // darf nichts schreiben, die App zeigt den Hinweis
      try { await update({ ['players/' + s.pid + '/gesehen']: FB.serverTimestamp() }); return s.pid; } catch { return null; } // PIN wurde zurückgesetzt
    },
    async abmelden(pid) { await update({ [`players/${pid}/gesehen`]: FB.serverTimestamp() }).catch(() => {}); return update({ [`presence/${pid}/${uid}`]: null, ['sessions/' + uid]: null }); },
    praesenz(pid) {
      const p = ref(`presence/${pid}/${uid}`);
      return FB.onValue(ref('.info/connected'), async s => {
        if (!s.val()) return;
        await FB.onDisconnect(p).remove();
        await FB.onDisconnect(ref(`players/${pid}/schaut`)).remove().catch(() => {}); // wer weg ist, schaut nicht mehr zu
        await FB.onDisconnect(ref(`players/${pid}/gesehen`)).set(FB.serverTimestamp()).catch(() => {}); // für „zuletzt online“
        update({ [`presence/${pid}/${uid}`]: true, [`players/${pid}/gesehen`]: FB.serverTimestamp() }).catch(() => {});
      });
    },
  };
}
