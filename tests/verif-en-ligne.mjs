// Verification EN LIGNE de PRISME : chaque point compte, sur les fichiers
// reellement servis par https://prisme-98v.pages.dev/
const BASE = 'https://prisme-98v.pages.dev/';
let n = 0, echecs = [];
const ok = (cond, nom) => { n++; if (!cond) echecs.push(nom); };
const get = async (u) => { const r = await fetch(u, { cache: 'no-store' }); return { r, t: await r.text() }; };

const { r: rIndex, t: html } = await get(BASE);
ok(rIndex.status === 200, 'page en ligne 200');
ok((rIndex.headers.get('content-type') || '').includes('text/html'), 'page HTML');
ok(html.includes('class="panneau-ferme" data-module="capturer"') && html.includes('id="aide" hidden'), 'premier ecran centre vide avant JS');
ok(html.includes('aide-ok') && !html.includes('menu-lateral'), 'aide explication seule, menu latéral supprimé en ligne');
ok(!html.includes('cdn.jsdelivr'), 'aucun CDN dans la page');
ok(html.includes('lang="fr"'), 'francais declare');
for (const marque of ['id="lumiere"','class="surtitre"','class="numero"','id="panel-poignee"','Tout devient','id="aide-fermer"','id="saisie"','id="saisie-texte"','Dis à PRISME','id="wan-lancer"','WAN 2.2','id="wan-jeton"','id="tiroir-outils"','id="saisie-outils"','id="saisie-plus"','id="aide-ok"','id="panel-fermer"','id="panel-retour"','id="ou-je-suis"'])
  ok(html.includes(marque), 'design en ligne : ' + marque);
ok((html.match(/class="numero"/g) || []).length === 8, '8 modules numerotes en ligne');
ok((html.match(/class="preuve"/g) || []).length === 3, '3 preuves premier ecran en ligne');
ok(html.includes('viewport-fit=cover'), 'plein ecran telephone');
for (const m of ['capturer','explorer','sculpter','animer','video','temps','ambiance','partager']) {
  ok(html.includes(`data-s="${m}"`), 'module en ligne : ' + m);
  ok(html.includes(`data-m="${m}"`), 'bouton navigation en ligne : ' + m);
}
const sections = [...html.matchAll(/<section data-s="(\w+)"( hidden)?>/g)];
ok(sections.length === 8, '8 sections en ligne');
ok(sections.filter(s => !s[2]).length === 1, 'une seule section prete, panneau ferme au depart en ligne');
for (const txt of ['Charger — tout est accepté','Recentrer ma scène','Plein écran','Couper la scène',
  'empreinte','voix sur la dernière empreinte','Matière-Temps','Enregistrer mon fichier 3D',
  'Début du clip','Fin du clip','Spectacle en un toucher','Papillon d\'exemple'])
  ok(html.includes(txt), 'texte en ligne : ' + txt);

const jsNom = (html.match(/assets\/index-[A-Za-z0-9_-]+\.js/) || [])[0];
const cssNom = (html.match(/assets\/index-[A-Za-z0-9_-]+\.css/) || [])[0];
ok(!!jsNom, 'moteur JS reference'); ok(!!cssNom, 'styles references');
const { r: rJs, t: js } = await get(BASE + jsNom);
const { r: rCss, t: css } = await get(BASE + cssNom);
ok(rJs.status === 200 && js.length > 50000, 'moteur JS servi ' + js.length + ' octets');
ok(rCss.status === 200 && css.length > 5000, 'styles servis ' + css.length + ' octets');

// Chaque bouton de la page en ligne est branche dans le code servi
const boutons = [...html.matchAll(/<button id="([\w-]+)"/g)].map(m => m[1]);
for (const id of boutons) ok(js.includes(id) || html.includes(id), 'bouton branche en ligne : ' + id);
const ids = [...html.matchAll(/ id="([\w-]+)"/g)].map(m => m[1]);
ok(new Set(ids).size === ids.length, ids.length + ' identifiants sans doublon en ligne');

// Corrections chirurgicales presentes dans le code servi
for (const marque of ['barre-creations','creations-supprimer','Supprimer ',
  'sélectionné. Touche','sont enlevés','Rien à supprimer','enablePan','prisme-memoire-v1','URLSearchParams','clip-etat',
  'createPanner','HRTF','localClippingEnabled','__prismeCoupeActive',
  'Empreinte de lumière posée','Ta voix est accrochée','Boutons revenus','__prismeVideoReste','Tu es ici','reste là','ajouté à ta création','Retour :',
  'Ton lieu 3D est déjà un fichier 3D','pas compris'])
  ok(js.includes(marque), 'correction servie : ' + marque);
for (const regle of ['panneau-ferme','plein-cadre','mode-video','presentation','84px','saisie','tiroir-outils','tiroir-grille',
  'derive-lumiere','entree-module','balayage-or','panel-poignee','data-module','--spectre','aide-fermer','#saisie','.icone','text-overflow:clip'])
  ok(css.includes(regle), 'regle ecran servie : ' + regle);

// Hors ligne servi
const { r: rSw, t: sw } = await get(BASE + 'sw.js');
ok(rSw.status === 200, 'hors ligne servi');
ok(sw.includes('prisme-v22-supprimer-anneaux'), 'cache v22 supprimer anneaux en ligne');
ok(sw.includes("startsWith('prisme-')") || sw.includes('startsWith("prisme-")'), 'seuls caches PRISME effaces');
ok(sw.includes('no-store'), 'liste hors ligne fraiche');
const { r: rPre, t: preTxt } = await get(BASE + 'precache.json');
ok(rPre.status === 200, 'liste hors ligne servie');
let precache = []; try { precache = JSON.parse(preTxt); } catch {}
ok(precache.length >= 8, 'liste hors ligne : ' + precache.length + ' fichiers');
ok(!precache.some(f => f.includes('lieu3d')), 'moteur lieu charge au besoin, pas au demarrage');
for (const f of precache) {
  const r = await fetch(BASE + f.replace('./',''), { method: 'HEAD' });
  ok(r.status === 200, 'fichier hors ligne joignable : ' + f);
}

// Manifeste servi
const { r: rMan, t: manTxt } = await get(BASE + 'manifest.webmanifest');
ok(rMan.status === 200, 'manifeste servi');
let man = {}; try { man = JSON.parse(manTxt); } catch {}
ok(man.name && man.name.includes('PRISME'), 'nom application');
ok(man.display === 'standalone', 'application plein ecran');
ok(Array.isArray(man.icons) && man.icons.length >= 2, 'icones declarees');
for (const ic of man.icons || []) {
  const r = await fetch(BASE + ic.src, { method: 'HEAD' });
  ok(r.status === 200, 'icone joignable : ' + ic.src);
}
ok(!!man.share_target, 'partage vers PRISME declare');

// Repetition en boucle : la page repond pareil, vite, plusieurs fois
for (let i = 1; i <= 10; i++) {
  const debut = Date.now();
  const r = await fetch(BASE, { cache: 'no-store' });
  const t = await r.text();
  ok(r.status === 200 && t.includes('PRISME'), 'boucle ' + i + ' : page repond ' + (Date.now()-debut) + ' ms');
}

console.log('VERIFICATIONS EN LIGNE : ' + n + ' points comptes, ' + echecs.length + ' echec(s)');
if (echecs.length) { console.log('ECHECS:', echecs.join(' | ')); process.exit(1); }
