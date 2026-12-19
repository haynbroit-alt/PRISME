//! Cœur PRISME partagé Android/iOS/Web. Surface grossière volontaire :
//! peu d'appels, gros messages, jamais de jargon vers l'interface.
uniffi::setup_scaffolding!();

/// État simple de la scène, lu par l'interface native.
#[derive(uniffi::Record)]
pub struct EtatScene {
    pub points: u32,
    pub temps_secondes: f64,
}

#[uniffi::export]
pub fn etat_initial() -> EtatScene {
    EtatScene { points: 0, temps_secondes: 5.0 }
}

/// Export .glb : même contrat que la PWA (68 octets par point, repli couleur).
#[uniffi::export]
pub fn octets_par_point() -> u32 { 68 }
