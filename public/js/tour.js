// Inhalte der Einführung. Begrüßung und letzter Schritt richten sich danach, wer sich anmeldet und wie es gerade steht.
export const gruss = (name, stunde) => stunde >= 5 && stunde < 11 ? `Guten Morgen, ${name}!` : stunde >= 11 && stunde < 18 ? `Hallo ${name}!` : stunde >= 18 && stunde < 23 ? `Guten Abend, ${name}!` : `Na ${name}, Nachtschicht?`;
const siege = n => n === 1 ? '1 Sieg' : `${n} Siegen`;

// x: { name, stunde, platz (0 = noch keiner), siege, leute (andere Mitspieler), koenig, vor (steht direkt über mir), ruf (hat mich herausgefordert), dran (Partien, in denen ich am Zug bin), admin }
export function begruessung(x) {
  if (x.platz === 1) return `Du sitzt auf dem Thron${x.siege ? `, mit ${siege(x.siege)}` : ''}. ${x.leute === 1 ? 'Eine Person will' : `${x.leute} Leute wollen`} ihn dir wegnehmen. Hier siehst du in einer Minute, was die App alles kann.`;
  if (x.platz) return `Du stehst auf Platz ${x.platz}${x.siege ? ` und hast schon ${x.siege === 1 ? '1 Sieg' : `${x.siege} Siege`} geholt` : ''}. Auf dem Thron sitzt ${x.koenig}. Ein einziger Sieg gegen ${x.koenig}, und er gehört dir. Hier siehst du in einer Minute, wie alles funktioniert.`;
  if (!x.leute) return 'Schön, dass du da bist. Du bist die erste Person hier. In einer Minute kennst du die App.';
  return `Schön, dass du dabei bist. ${x.leute === 1 ? 'Eine Person ist' : `${x.leute} Leute sind`} schon da${x.koenig ? `, und auf dem Thron sitzt gerade ${x.koenig}` : ', und der Thron ist noch frei'}. In einer Minute kennst du die App.`;
}
export function schluss(x) {
  if (x.ruf) return { text: `${x.ruf} hat dich schon herausgefordert. Nimmst du an?`, knopf: 'Zur Herausforderung', a: 'spielen' };
  if (x.dran) return { text: x.dran === 1 ? 'In einer Partie bist du gerade am Zug.' : `In ${x.dran} Partien bist du gerade am Zug.`, knopf: 'Zu deinen Partien', a: 'spielen' };
  if (!x.leute) return { text: 'Schick deiner Dienstgruppe den Link, dann habt ihr gleich Gegner. Bis dahin kannst du gegen den Bot üben.', knopf: 'Link teilen', a: 'einladen' };
  if (x.platz === 1) return { text: 'Halte den Thron. Fordere alle heraus, wer sich traut, nimmt an.', knopf: 'Alle herausfordern', a: 'fordern', v: '*' };
  if (x.vor) return { text: `Direkt über dir steht ${x.vor}. Ein Sieg, und der Platz gehört dir.`, knopf: `${x.vor} herausfordern`, a: 'fordern', v: 'vor' };
  return { text: 'Such dir jemanden aus oder fordere alle heraus. Wer zuerst annimmt, spielt gegen dich.', knopf: 'Erste Partie starten', a: 'fordern', v: '*' };
}
export function schritte(x) {
  const s = schluss(x);
  return [
    { art: 'gruss', titel: gruss(x.name, x.stunde), text: begruessung(x) },
    { art: 'zug', titel: 'So ziehst du', text: 'Tippe eine Figur an und dann das Zielfeld, oder zieh sie dorthin. Probier es aus: Setz Schwarz mit der weißen Dame in einem Zug matt.' },
    { art: 'fordern', titel: 'Online oder am Brett', text: 'Mit „Herausfordern“ spielt jeder auf seinem Handy. Ohne Uhr hast du 24 Stunden pro Zug. Wer länger nicht zieht, verliert die Partie.', zusatz: 'Habt ihr an einem echten Brett gespielt? Trag das Ergebnis ein. Es zählt, sobald dein Gegner bestätigt.' },
    { art: 'thron', titel: 'Hol dir den Thron', text: 'Schlägst du jemanden, der über dir steht, nimmst du sofort seinen Platz ein. Wer die Nummer 1 schlägt, sitzt auf dem Thron.', zusatz: 'Den Monatspokal bekommt, wer am längsten oben bleibt.' },
    { art: 'mehr', titel: 'Das geht auch noch', liste: [['b', 'Gegen den Bot üben', 'Zählt nicht und niemand sieht es'], ['n', 'Spaßpartien', 'Nebel, Chaos und mehr, zählen nicht für den Thron'], ['q', 'Taler und Laden', 'Verdienen, Kopfgeld aussetzen, wetten, Profilbild kaufen'], ['r', 'Partie analysieren', 'Zeigt nach dem Spiel den entscheidenden Fehler'], ['r', 'Eigenes Design', 'Farben, Materialien und ganze Welten'], ['k', 'Turniere', 'Jeder gegen jeden, zu finden unter Rangliste'], ...(x.admin ? [['p', 'Nur für dich als Verwalter', 'Auf deinem Profil: PINs zurücksetzen und Daten sichern']] : [])] },
    { art: 'los', titel: `Du bist dran, ${x.name}`, ...s },
  ];
}
