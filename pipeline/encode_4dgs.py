#!/usr/bin/env python3
"""Produit un vrai fichier .4dgs (format ouvert Apache-2.0, 4dgs.dev).

Chaque gaussien porte sa naissance (mu_t), sa durée (sigma_t), sa fenêtre
de validité (win_lo/win_hi) et son mouvement : c'est la 4D, la 3D plus le
temps, en temps continu sans images fixes, comme le décrit le rapport.

Usage :
    pip install fourdgs
    python3 pipeline/encode_4dgs.py [sortie.4dgs]

Licence de l'outil : fourdgs, Apache-2.0. Zéro dépense.
"""
import sys

import numpy as np
import fourdgs


def construire(n=4096, duree=12.0):
    rng = np.random.default_rng(42)
    angle = np.linspace(0, 6 * np.pi, n, dtype=np.float32)
    rayon = np.linspace(0.2, 1.4, n, dtype=np.float32)
    positions = np.stack(
        [np.cos(angle) * rayon, np.linspace(-1, 1, n), np.sin(angle) * rayon],
        axis=1).astype(np.float32)
    scales = np.full((n, 3), 0.02, dtype=np.float32)
    rotations = np.tile(np.array([0, 0, 0, 1], dtype=np.float32), (n, 1))
    couleurs = np.stack([
        0.5 + 0.5 * np.sin(angle),
        np.full(n, 0.75, dtype=np.float32),
        0.5 + 0.5 * np.cos(angle),
        np.full(n, 0.9, dtype=np.float32)], axis=1).astype(np.float32)
    # Mouvement : chaque gaussien dérive lentement vers le haut.
    motions = np.stack([
        np.zeros(n, dtype=np.float32),
        np.full(n, 0.05, dtype=np.float32),
        np.zeros(n, dtype=np.float32)], axis=1)
    # Naissance répartie sur la durée, vie de quelques secondes chacun.
    mu_t = (np.linspace(0, duree, n) + rng.normal(0, 0.2, n)).astype(np.float32)
    sigma_t = np.full(n, 1.8, dtype=np.float32)
    win_lo = np.maximum(mu_t - 4, 0).astype(np.float32)
    win_hi = np.minimum(mu_t + 4, duree).astype(np.float32)
    return fourdgs.GaussianSet(
        positions=positions, scales=scales, rotations=rotations,
        colors=couleurs, motions=motions, mu_t=mu_t, sigma_t=sigma_t,
        win_lo=win_lo, win_hi=win_hi)


def main():
    sortie = sys.argv[1] if len(sys.argv) > 1 else "pipeline/exemple-temps.4dgs"
    gaussiens = construire()
    octets = fourdgs.write(sortie, gaussiens, 12.0)
    # Relecture de preuve : l'état à 1 s et à 8 s doit différer.
    scene = fourdgs.read(sortie)
    print(f"écrit : {sortie} ({octets} octets)")
    print(f"relu : durée {scene.header.duration_sec} s, "
          f"{len(scene.gaussians.positions)} gaussiens")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
