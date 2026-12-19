// Stockage local résilient : OPFS d'abord, IndexedDB en repli
// (navigation privée Safari). Tout reste sur le téléphone.
export async function garderLocal(nom, octets) {
  try {
    const racine = await navigator.storage.getDirectory();
    const f = await racine.getFileHandle(nom, { create: true });
    const w = await f.createWritable(); await w.write(octets); await w.close();
    return 'opfs';
  } catch (_) {
    return new Promise((res, rej) => {
      const r = indexedDB.open('prisme', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('fichiers');
      r.onsuccess = () => { const tx = r.result.transaction('fichiers','readwrite');
        tx.objectStore('fichiers').put(octets, nom);
        tx.oncomplete = () => res('indexeddb'); tx.onerror = () => rej(tx.error); };
      r.onerror = () => rej(r.error);
    });
  }
}
