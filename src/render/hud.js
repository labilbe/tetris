/** Panneau lateral et overlay : score, niveau, pause, fin de partie. */

import { STATUS } from '../engine/constants.js';

const OVERLAY_TEXT = {
  [STATUS.PAUSED]: 'Pause',
  [STATUS.OVER]: 'Partie terminée',
};

/** En reseau, le resultat prime sur l'etat du plateau. */
const OUTCOME_TEXT = {
  won: 'Gagné !',
  lost: 'Perdu',
  // A plus de deux, on sort de la partie sans qu'elle soit finie pour autant.
  eliminated: 'Éliminé — la partie continue',
};

/**
 * Classe du claquement sur le chiffre du niveau. Elle est retiree avant d'etre
 * remise : une animation CSS ne repart pas si la classe y est deja.
 */
const MONTE = 'monte';

/**
 * @param {Record<string, HTMLElement> & { onNiveau?: () => void }} elements
 */
export function createHud({
  score,
  lines,
  level,
  toggle,
  overlay,
  overlayText,
  resume,
  toMenu,
  onNiveau = () => {},
}) {
  let shown = null; // evite de reecrire le DOM a chaque frame
  let niveau = null; // dernier niveau vu, pour ne le signaler qu'une fois

  /**
   * Le niveau vient de monter : le chiffre claque, et l'appelant est prevenu
   * pour le son.
   *
   * Le niveau change au milieu d'une partie ou l'on regarde tomber les pieces,
   * pas le panneau lateral. Sans ce claquement, la seule des trois mesures qui
   * change quelque chose au jeu — les pieces tombent plus vite, et les voisins
   * prennent des blocs — montait en silence.
   */
  function franchi() {
    // Retirer, forcer un calcul de style, remettre : sinon le navigateur ne
    // voit qu'un etat inchange et l'animation ne rejoue pas au niveau suivant.
    level.classList.remove(MONTE);
    void level.offsetWidth;
    level.classList.add(MONTE);

    onNiveau();
  }

  return {
    /**
     * @param {import('../engine/state.js').GameState} state
     * @param {'won' | 'lost' | 'eliminated' | null} [outcome] issue d'une partie en reseau
     */
    update(state, outcome = null) {
      score.textContent = state.score;
      lines.textContent = state.lines;
      level.textContent = state.level;

      // Strictement superieur : une partie neuve repart du niveau 1, et cette
      // chute-la n'est pas un niveau franchi. La premiere image non plus, d'ou
      // le niveau inconnu au depart.
      if (niveau !== null && state.level > niveau) franchi();
      niveau = state.level;

      const key = outcome ?? state.status;
      if (key === shown) return;
      shown = key;

      toggle.textContent = state.status === STATUS.PAUSED ? 'Reprendre' : 'Pause';
      toggle.disabled = state.status === STATUS.OVER || outcome !== null;

      const text = OUTCOME_TEXT[outcome] ?? OVERLAY_TEXT[state.status];

      // L'overlay recouvre le panneau : sans ce bouton, une partie en pause
      // n'offrirait plus aucun moyen de reprendre a la souris.
      resume.hidden = outcome !== null || state.status !== STATUS.PAUSED;
      // Le retour au menu est le seul autre choix : c'est la qu'on rechoisit le
      // mode, et relancer seul une partie en reseau n'aurait pas de sens.
      toMenu.hidden = !text;

      overlayText.textContent = text ?? '';
      overlay.hidden = !text;
    },
  };
}
