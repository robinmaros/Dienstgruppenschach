// Erzeugt database.rules.json (npm run build:rules). Regeln hier ändern, nicht in der JSON-Datei.
import { writeFileSync } from 'node:fs';

const member = `auth != null && root.child('members').child(auth.uid).exists() && root.child('members').child(auth.uid).val() === root.child('code').val()`;
const me = `root.child('sessions').child(auth.uid).child('pid').val()`;
const player = `${member} && root.child('sessions').child(auth.uid).exists() && root.child('pins').child(${me}).val() === root.child('sessions').child(auth.uid).child('pin').val() && root.child('players').child(${me}).child('off').val() !== 'bann'`;
const admin = `(${player} && root.child('admin').val() === ${me})`;
// Wer gebannt ist (off === 'bann'), kann nichts mehr schreiben, auch den Bann nicht selbst aufheben
// Stellvertreter: ernennt nur der Verwalter. Sie verwalten alle außer ihm selbst, bei ihm dürfen sie nur Geschenke, Titel und Turniere ablegen
const stellv = `(${player} && root.child('vertreter').child(${me}).val() === true)`;
const chef = `$pid === root.child('admin').val()`, nichtChef = `$pid !== root.child('admin').val()`;
const leitet = `(root.child('admin').val() === ${me} || root.child('vertreter').child(${me}).val() === true)`;
const self = `auth != null && auth.uid === $uid`;
const o = f => `data.child('${f}').val()`, n = f => `newData.child('${f}').val()`;
const same = (...f) => f.map(x => `${n(x)} === ${o(x)}`).join(' && ');
const any = (...x) => '(' + x.map(e => `(${e})`).join(' || ') + ')';
const all = (...x) => x.map(e => `(${e})`).join(' && ');

const offer = `root.child('offers').child($id)`;
const offerVal = f => `${offer}.child('${f}').val()`;
const isPlayer = `${o('w')} === ${me} || ${o('b')} === ${me}`;
const winMe = `${n('res')} === (${o('w')} === ${me} ? '1-0' : '0-1')`;
const lossMe = `${n('res')} === (${o('w')} === ${me} ? '0-1' : '1-0')`;
const turnClock = `(${o('turn')} === ${o('w')} ? ${o('wt')} : ${o('bt')})`;
const moved = `${n('n')} === ${o('n')} + 1`;
const still = same('n', 'moves', 'turn', 'wt', 'bt', 'last');

// Annahme einer Herausforderung
const accept = all(`!data.exists()`, `${n('kind')} === 'online' && ${n('status')} === 'live'`, `${offer}.exists()`,
  `${offerVal('to')} === ${me} || ${offerVal('to')} === '*'`, `${offerVal('from')} !== ${me}`,
  any(`${n('w')} === ${me} && ${n('b')} === ${offerVal('from')} && ${offerVal('col')} !== 'w'`,
      `${n('b')} === ${me} && ${n('w')} === ${offerVal('from')} && ${offerVal('col')} !== 'b'`),
  `${n('turn')} === ${n('w')} && ${n('n')} === 0 && ${n('moves')} === ''`,
  `${n('tc')} === ${offerVal('tc')} && ${n('inc')} === ${offerVal('inc')} && ${n('wt')} === ${n('tc')} && ${n('bt')} === ${n('tc')} && ${n('last')} === now`,
  `!newData.child('res').exists() && !newData.child('draw').exists()`);

// Ergebnis einer echten Partie eintragen (zählt erst nach Bestätigung)
const report = all(`!data.exists()`, `${n('kind')} === 'real' && ${n('status')} === 'pending' && ${n('by')} === ${me} && ${n('end')} === now`,
  `${n('w')} === ${me} || ${n('b')} === ${me}`, `${n('w')} !== ${n('b')}`,
  `root.child('players').child(${n('w')}).exists() && root.child('players').child(${n('b')}).exists()`,
  `newData.child('res').exists()`);

// Züge und Partieende
const move = all(moved, `${o('turn')} === ${me}`, `${n('turn')} === (${o('w')} === ${me} ? ${o('b')} : ${o('w')})`,
  `${n('moves')}.beginsWith(${o('moves')}) && ${n('moves')}.length > ${o('moves')}.length`, `${n('last')} === now`,
  // Die Uhr des Gegners bleibt, die eigene steigt höchstens um den Bonus
  `(${o('w')} === ${me} ? ${n('bt')} === ${o('bt')} : ${n('wt')} === ${o('wt')})`,
  `(${o('w')} === ${me} ? ${n('wt')} <= ${o('wt')} + ${o('inc')} : ${n('bt')} <= ${o('bt')} + ${o('inc')})`);
const TAGE14 = 14 * 864e5;
const ending = any(
  all(moved, `${n('why')} === 'matt'`, winMe),
  all(moved, `${n('why')} === 'patt' || ${n('why')} === 'remis'`, `${n('res')} === '1/2-1/2'`),
  all(still, `${n('why')} === 'aufgabe'`, lossMe),
  all(still, `${n('why')} === 'einigung' && ${n('res')} === '1/2-1/2'`, `data.child('draw').exists() && ${o('draw')} !== ${me}`),
  all(still, `${n('why')} === 'zeit'`, `${o('n')} >= 2`,
    `${n('res')} === '1/2-1/2' || ${n('res')} === (${o('turn')} === ${o('w')} ? '0-1' : '1-0')`,
    any(`${o('tc')} > 0 && now - ${o('last')} >= ${turnClock}`, `${o('tc')} === 0 && now - ${o('last')} > ${TAGE14}`)));
const play = all(`data.exists() && newData.exists()`, `${o('kind')} === 'online' && ${o('status')} === 'live'`, isPlayer,
  same('kind', 'w', 'b', 'tc', 'inc', 'start'), any(move, still),
  `!newData.child('draw').exists() || ${n('draw')} === ${me} || ${n('draw')} === ${o('draw')}`,
  any(`${n('status')} === 'live' && !newData.child('res').exists()`, all(`${n('status')} === 'done' && ${n('end')} === now`, ending)));
const abort = all(`data.exists() && !newData.exists()`, `${o('kind')} === 'online' && ${o('status')} === 'live' && ${o('n')} < 2`, isPlayer);

// Eingetragenes Ergebnis bestätigen, ablehnen oder zurückziehen
const confirm = all(`data.exists()`, `${o('status')} === 'pending'`, isPlayer,
  any(`!newData.exists()`, all(`${o('by')} !== ${me}`, `${n('status')} === 'done'`, same('kind', 'w', 'b', 'res', 'by', 'end'))));

// Verwalter: löschen oder Eingetragenes bestätigen, aber keine Partie verändern
const verwalten = all(leitet, `data.exists()`,
  any(`!newData.exists()`, all(`${o('status')} === 'pending' && ${n('status')} === 'done'`, same('kind', 'w', 'b', 'res', 'by', 'end'))));

// Vergabe durch Stellvertreter: nur im eigenen Namen, nicht an sich selbst, fremde Einträge bleiben
const vergabe = { $id: { '.write': all(stellv, chef, `!data.exists() || ${o('von')} === ${me}`, `!newData.exists() || (${n('von')} === ${me} && ${n('an')} !== ${me})`) } };

const rules = { rules: {
  code: { '.write': `auth != null && !data.exists() && newData.isString() && newData.val().length === 64` },
  founded: { '.read': 'auth != null', '.write': `auth != null && !data.exists() && newData.val() === true && newData.parent().child('code').exists()` },
  members: { $uid: { '.read': self, '.write': self, '.validate': `newData.val() === root.child('code').val()` } },
  admin: { '.read': member, '.write': `${player} && !data.exists() && newData.val() === ${me}` },
  vertreter: { '.read': member, $pid: { '.write': `${admin} && ${nichtChef} && (!newData.exists() || (newData.val() === true && root.child('players').child($pid).exists()))` } },
  pins: { $pid: { '.write': any(`${member} && !data.exists()`, `${admin} && !newData.exists()`, `${stellv} && ${nichtChef} && !newData.exists()`), '.validate': `newData.isString() && newData.val().length === 64` } },
  sessions: { $uid: { '.read': self, '.write': self, '.validate': `newData.hasChildren(['pid', 'pin']) && newData.child('pin').val() === root.child('pins').child(newData.child('pid').val()).val()` } },
  players: { '.read': member, $pid: {
    '.write': any(`${player} && ${me} === $pid && newData.exists()`, `${admin} && newData.exists()`, `${stellv} && ${nichtChef} && newData.exists()`),
    turnier: { '.write': `${stellv} && ${chef}` }, taler: { geschenk: vergabe, verleih: vergabe },
    '.validate': `newData.child('name').isString() && newData.child('name').val().length > 0 && newData.child('name').val().length <= 24` } },
  presence: { '.read': member, $pid: { $uid: { '.write': `${self} && (!newData.exists() || (${player} && ${me} === $pid))`, '.validate': 'newData.val() === true' } } },
  offers: { '.read': member, $id: {
    '.write': `${player} && ` + any(
      `!data.exists() && ${n('from')} === ${me}`,
      `data.exists() && !newData.exists() && (${o('from')} === ${me} || ${o('to')} === ${me} || ${leitet} || newData.parent().parent().child('games').child($id).exists())`),
    '.validate': all(`${n('to')} === '*' || root.child('players').child(${n('to')}).exists()`, `${n('to')} !== ${n('from')}`,
      `newData.child('col').val().matches(/^[wbr]$/)`, `newData.child('tc').isNumber() && ${n('tc')} >= 0 && newData.child('inc').isNumber() && ${n('inc')} >= 0`, `${n('ts')} === now`) } },
  games: { '.read': member, $id: {
    '.write': `${player} && ` + any(accept, report, play, abort, confirm, verwalten),
    '.validate': all(`newData.child('kind').val().matches(/^(online|real)$/)`, `newData.child('status').val().matches(/^(live|pending|done)$/)`,
      `!newData.child('res').exists() || newData.child('res').val().matches(/^(1-0|0-1|1\\/2-1\\/2)$/)`,
      `!newData.child('moves').exists() || (newData.child('moves').isString() && ${n('moves')}.length < 6000)`) } },
} };
// Die Kopie in public/ kopiert der Verwalter in der App
for (const f of ['database.rules.json', 'public/regeln.txt']) writeFileSync(f, JSON.stringify(rules, null, 2) + '\n');
