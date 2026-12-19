// PRISME — WAN 2.2 intégré, gratuitement, honnêtement.
// Modèle : Wan2.2-TI2V-5B d'Alibaba, licence Apache-2.0 (vérifié sur le
// dépôt officiel Wan-Video/Wan2.2 le 2026-12-19). Texte et image vers
// vidéo, 720p 24 images/s sur le papier, clips courts en file gratuite.
// Matériel réel : au moins 24 Go de mémoire graphique avec le script
// officiel (RTX 4090 citée), 80 Go pour les gros modèles A14B. Ni le
// téléphone ni cette machine ne peuvent le faire tourner : PRISME envoie
// donc la demande à des espaces gratuits ZeroGPU vérifiés, essaie le
// suivant si l'un bloque, et importe le vrai résultat dans le studio
// vidéo (clipping, scène 4D, voix ancrées ensuite). Aucune fausse
// génération, aucun compte créé, aucune dépense. L'espace officiel
// Wan-AI/Wan-2.2-5B est en pause (lu le 2026-12-19) : on ne le promet pas.

export const ESPACES_WAN = [
  { nom: 'Xaled Wan2.2 Video Studio', hote: 'https://xaled-wan2-2-ti2v-5b.hf.space' },
  { nom: 'vg044 Wan Reels', hote: 'https://vg044-wan-reels.hf.space' },
  { nom: 'mdtbmw Wan 2.2', hote: 'https://mdtbmw-mdtbmw-wan22.hf.space' },
  { nom: 'ABPro123 Wan 2.2 ZeroGPU', hote: 'https://abpro123-wan22-zerogpu.hf.space' },
];

// Choisit l'entrée de génération dans la description Gradio de l'espace.
export function choisirEntree(info) {
  const entrees = (info && info.named_endpoints) || {};
  const noms = Object.keys(entrees);
  const prefere = ['/generate', '/generate_video', '/predict', '/run'];
  for (const p of prefere) if (entrees[p]) return { nom: p, parametres: entrees[p].parameters || [] };
  const candidat = noms.find((n) => /gener|video|predict|run/i.test(n));
  if (candidat) return { nom: candidat, parametres: entrees[candidat].parameters || [] };
  return null;
}

// Construit la demande selon les noms de réglages de l'espace, sans deviner
// au-delà : chaque réglage inconnu garde sa valeur par défaut déclarée.
export function construireDemande(parametres, demande) {
  const { prompt, image, vertical } = demande;
  return parametres.map((p) => {
    const nom = String(p.parameter_name || p.label || '').toLowerCase();
    const defaut = p.parameter_default;
    if (/negat/.test(nom)) return 'flou, déformé, texte, logo, filigrane, basse qualité';
    if (/first_frame|last_frame/.test(nom)) return defaut ?? null;
    if (/image|photo|depart|start_image/.test(nom) && !/prompt/.test(nom)) return image || null;
    if (/prompt|texte|description|scene/.test(nom)) return prompt;
    if (/randomize|aleatoire/.test(nom)) return defaut ?? false;
    if (/num_frames|frames|frame_count/.test(nom)) return defaut ?? 49;
    const choix = (p.type && p.type.enum) || null;
    if (choix) {
      const trouve = (motifs) => choix.find((c) => motifs.some((m) => String(c).toLowerCase().includes(m)));
      if (/aspect|aspect_ratio|format|orientation/.test(nom))
        return trouve(vertical ? ['portrait', '9:16'] : ['landscape', '16:9']) ?? defaut;
      if (/resolution/.test(nom))
        return trouve(vertical ? ['480x832'] : ['832x480']) ?? trouve(['480p']) ?? defaut;
      if (/duration|duree|length|second/.test(nom))
        return choix.find((c) => /^3(\s*s(ec|econdes?)?)?$/i.test(String(c).trim())) ?? defaut;
      return defaut ?? choix[0];
    }
    if (/aspect|aspect_ratio|format|orientation/.test(nom)) return vertical ? '9:16' : '16:9';
    if (/width|largeur/.test(nom)) return vertical ? 480 : 832;
    if (/height|hauteur/.test(nom)) return vertical ? 832 : 480;
    if (/duration|duree|second/.test(nom)) return defaut ?? 3;
    if (/frame|num_frames|length/.test(nom)) return defaut ?? 49;
    if (/step|etape/.test(nom)) return defaut ?? 20;
    if (/guidance|cfg/.test(nom)) return defaut ?? 5;
    if (/seed|graine/.test(nom)) return defaut ?? 42;
    return defaut ?? null;
  });
}

// Retrouve l'adresse de la vidéo dans la réponse, quelle que soit sa forme.
export function trouverVideo(reponse, hote) {
  const vu = new Set();
  const chercher = (v) => {
    if (!v || vu.has(v)) return null;
    if (typeof v === 'string') {
      if (/\.(mp4|webm|mov)(\?|$)/i.test(v)) return v.startsWith('http') ? v : hote + v;
      return null;
    }
    if (typeof v === 'object') {
      vu.add(v);
      if (typeof v.url === 'string' && /\.(mp4|webm|mov)(\?|$)/i.test(v.url))
        return v.url.startsWith('http') ? v.url : hote + v.url;
      if (typeof v.path === 'string' && /\.(mp4|webm|mov)$/i.test(v.path))
        return hote + '/gradio_api/file=' + v.path;
      for (const cle of Object.keys(v)) { const r = chercher(v[cle]); if (r) return r; }
    }
    return null;
  };
  return chercher(reponse);
}

async function envoyerImage(hote, fichier, entetes = {}) {
  const corps = new FormData();
  corps.append('files', fichier, fichier.name || 'depart.png');
  const r = await fetch(hote + '/gradio_api/upload', { method: 'POST', body: corps, headers: entetes });
  if (!r.ok) throw new Error('image refusée (' + r.status + ')');
  const chemins = await r.json();
  const chemin = Array.isArray(chemins) ? chemins[0] : chemins;
  return { path: chemin, orig_name: fichier.name || 'depart.png', meta: { _type: 'gradio.FileData' } };
}

export async function genererSurEspace(espace, demande, direEtat, jeton) {
  const entetes = jeton ? { Authorization: 'Bearer ' + jeton } : {};
  const hote = espace.hote.replace(/\/$/, '');
  direEtat('Je demande à ' + espace.nom + '…');
  const rInfo = await fetch(hote + '/gradio_api/info', { headers: entetes, signal: AbortSignal.timeout(30000) });
  if (!rInfo.ok) throw new Error(espace.nom + ' ne répond pas (' + rInfo.status + ')');
  const entree = choisirEntree(await rInfo.json());
  if (!entree) throw new Error(espace.nom + ' : pas d’entrée de génération lisible');
  let image = null;
  const veutImage = entree.parametres.some((p) =>
    /image|photo|depart|start_image/i.test(String(p.parameter_name || p.label || '')) &&
    !/prompt|first_frame|last_frame/i.test(String(p.parameter_name || p.label || '')));
  if (demande.fichierImage && veutImage) {
    direEtat('J’envoie ton image de départ à ' + espace.nom + '…');
    image = await envoyerImage(hote, demande.fichierImage, entetes);
  }
  const data = construireDemande(entree.parametres, { ...demande, image });
  const rAppel = await fetch(hote + '/gradio_api/call' + entree.nom, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...entetes },
    body: JSON.stringify({ data }), signal: AbortSignal.timeout(60000),
  });
  if (!rAppel.ok) throw new Error(espace.nom + ' refuse la demande (' + rAppel.status + ')' +
      (rAppel.status === 403 ? ' : compte gratuit Hugging Face requis, colle ton jeton ci-dessous' : ''));
  const { event_id: evenement } = await rAppel.json();
  if (!evenement) throw new Error(espace.nom + ' : pas de numéro de file');
  direEtat('En file gratuite sur ' + espace.nom + '… ça peut prendre quelques minutes.');
  const rFlux = await fetch(hote + '/gradio_api/call' + entree.nom + '/' + evenement, { headers: entetes, signal: AbortSignal.timeout(600000) });
  if (!rFlux.ok || !rFlux.body) throw new Error(espace.nom + ' : file illisible (' + rFlux.status + ')');
  const lecteur = rFlux.body.getReader();
  const decodeur = new TextDecoder();
  let tampon = '', dernierEvenement = '';
  for (;;) {
    const { done, value } = await lecteur.read();
    if (done) break;
    tampon += decodeur.decode(value, { stream: true });
    const lignes = tampon.split('\n');
    tampon = lignes.pop() || '';
    for (const ligne of lignes) {
      if (ligne.startsWith('event:')) dernierEvenement = ligne.slice(6).trim();
      if (ligne.startsWith('data:')) {
        const texte = ligne.slice(5).trim();
        if (dernierEvenement === 'error') throw new Error(espace.nom + ' : ' + texte.slice(0, 180));
        if (dernierEvenement === 'complete') {
          const video = trouverVideo(JSON.parse(texte), hote);
          if (video) return video;
          throw new Error(espace.nom + ' a fini sans vidéo lisible');
        }
        if (dernierEvenement === 'heartbeat') direEtat('Toujours en file sur ' + espace.nom + '… je reste là.');
      }
    }
  }
  throw new Error(espace.nom + ' : la file s’est fermée sans résultat');
}

// ---------- Interface PRISME (navigateur seulement) ----------
if (typeof document !== 'undefined') {
  const $ = (s) => document.querySelector(s);
  const dire = (t) => { const s = $('#status'); if (!s) return; s.textContent = t; s.classList.add('visible'); setTimeout(() => s.classList.remove('visible'), 3500); };
  let fichierImage = null;
  let vertical = true;
  const CLE_FILE = 'prisme-wan-file-v1';
  const CLE_ESPACE = 'prisme-wan-espace-v1';
  const CLE_JETON = 'prisme-wan-jeton-v1';
  const lireFile = () => { try { return JSON.parse(localStorage.getItem(CLE_FILE) || '[]'); } catch (_) { return []; } };
  const ecrireFile = (f) => { try { localStorage.setItem(CLE_FILE, JSON.stringify(f.slice(-20))); } catch (_) {} };
  const etat = (t) => { const e = $('#wan-etat'); if (e) e.textContent = t; dire(t); };

  $('#wan-image')?.addEventListener('click', () => $('#wan-fichier')?.click());
  $('#wan-fichier')?.addEventListener('change', (e) => {
    fichierImage = e.target.files?.[0] || null;
    const z = $('#wan-image-etat');
    if (z) z.textContent = fichierImage
      ? 'Image de départ prête : ' + fichierImage.name + '. Elle partira seulement vers l’espace gratuit choisi, quand tu lanceras.'
      : 'Sans image : WAN invente tout depuis tes mots. Avec image : il l’anime.';
  });
  $('#wan-format')?.addEventListener('click', (e) => {
    vertical = !vertical;
    e.currentTarget.lastChild.textContent = vertical ? ' Vertical' : ' Horizontal';
    e.currentTarget.setAttribute('aria-pressed', String(vertical));
  });
  $('#wan-espace-ok')?.addEventListener('click', () => {
    const adresse = ($('#wan-espace')?.value || '').trim().replace(/\/$/, '');
    if (!/^https:\/\/[a-z0-9-]+\.hf\.space$/i.test(adresse)) {
      etat('Adresse non reconnue : elle doit ressembler à https://ton-nom-ton-espace.hf.space');
      return;
    }
    try { localStorage.setItem(CLE_ESPACE, adresse); } catch (_) {}
    etat('Ton espace WAN est gardé : PRISME l’essaiera en premier, gratuitement.');
  });
  $('#wan-jeton-ok')?.addEventListener('click', () => {
    const jeton = ($('#wan-jeton')?.value || '').trim();
    if (!/^hf_[A-Za-z0-9]{10,}$/.test(jeton)) {
      etat('Jeton non reconnu : il commence par hf_ et vient de huggingface.co, Réglages, Jetons d’accès.');
      return;
    }
    try { localStorage.setItem(CLE_JETON, jeton); } catch (_) {}
    if ($('#wan-jeton')) $('#wan-jeton').value = '';
    etat('Jeton gardé sur ton téléphone seulement. Lance ta vidéo WAN.');
  });
  $('#wan-jeton-oublier')?.addEventListener('click', () => {
    try { localStorage.removeItem(CLE_JETON); } catch (_) {}
    etat('Jeton oublié de ce téléphone. Si tu l\'avais déjà utilisé, révoque-le aussi sur huggingface.co, Réglages, Jetons d\'accès.');
  });
  $('#wan-file')?.addEventListener('click', () => {
    const file = lireFile();
    if (!file.length) { etat('Ta file WAN est vide : écris ta vidéo et lance-la.'); return; }
    const dernier = file[file.length - 1];
    etat('File WAN : ' + file.length + ' demande(s). Dernière : « ' + dernier.prompt.slice(0, 60) +
      ' » — ' + dernier.statut + '.');
  });
  $('#wan-copier')?.addEventListener('click', async () => {
    const prompt = ($('#wan-prompt')?.value || '').trim();
    const texte = 'WAN 2.2 TI2V-5B (Apache-2.0)\nPrompt: ' + prompt +
      '\nFormat: ' + (vertical ? '480x832 vertical' : '832x480 horizontal') +
      '\nFrames: 49, 24 fps, steps 20\nImage de départ: ' + (fichierImage ? fichierImage.name : 'aucune');
    try { await navigator.clipboard.writeText(texte); etat('Demande WAN copiée : colle-la dans ton espace ou ton cahier Colab.'); }
    catch (_) { etat('Copie impossible ici : ta demande reste écrite dans la case.'); }
  });

  $('#wan-lancer')?.addEventListener('click', async () => {
    const prompt = ($('#wan-prompt')?.value || '').trim();
    if (!prompt) { etat('Écris d’abord ta vidéo en quelques mots, puis lance.'); $('#wan-prompt')?.focus(); return; }
    const bouton = $('#wan-lancer');
    bouton.disabled = true;
    const demande = { prompt, fichierImage, vertical };
    const file = lireFile();
    const travail = { prompt, statut: 'en file', quand: new Date().toISOString() };
    file.push(travail); ecrireFile(file);
    const espaces = [...ESPACES_WAN];
    try {
      const perso = localStorage.getItem(CLE_ESPACE);
      if (perso) espaces.unshift({ nom: 'ton espace WAN', hote: perso });
    } catch (_) {}
    const erreurs = [];
    try {
      for (const espace of espaces) {
        try {
          // Ton jeton ne part JAMAIS vers les espaces publics des autres :
          // seulement vers TON espace personnel, si tu en as gardé un.
          let jeton = null;
          if (espace.nom === 'ton espace WAN') {
            try { jeton = localStorage.getItem(CLE_JETON); } catch (_) {}
          }
          const url = await genererSurEspace(espace, demande, etat, jeton);
          travail.statut = 'terminée sur ' + espace.nom; ecrireFile(file);
          etat('Vidéo WAN reçue de ' + espace.nom + ' : je l’ouvre dans ton studio. Clip, scène 4D et voix ancrées sont prêts.');
          window.__prismeChargerVideo?.(url, 'Ta vidéo WAN 2.2, créée gratuitement');
          return;
        } catch (e) {
          erreurs.push(e.message);
          etat(espace.nom + ' bloque (' + e.message.slice(0, 90) + '). J’essaie le suivant…');
        }
      }
      travail.statut = 'bloquée : ' + erreurs.join(' | ').slice(0, 200); ecrireFile(file);
      etat('Les files gratuites bloquent pour le moment, rien n’est simulé. Ta demande est gardée dans ta file : réessaie plus tard, ou ouvre ton moteur gratuit préparé ci-dessous.');
    } finally {
      bouton.disabled = false;
    }
  });
}
