/**
 * Tests du panneau lateral, sur le seul point qui ne se verifie pas a l'oeil :
 * le niveau franchi.
 *
 * Le claquement et son son partent d'un changement de chiffre, et `update` est
 * appele a chaque image — soixante fois par seconde. Ce qu'un essai au clavier
 * ne montrerait pas, c'est qu'ils ne partent pas deux fois pour le meme niveau,
 * ni au retour au menu quand le compteur retombe a 1.
 *
 * Le DOM est remplace par des objets nus : le panneau n'en lit que `textContent`
 * et `classList`, et ces tests n'ont donc pas besoin d'un navigateur.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { STATUS } from '../src/engine/constants.js';
import { createHud } from '../src/render/hud.js';

/** Un element de remplacement, qui retient ce qu'on lui ecrit. */
function element() {
  const classes = new Set();
  return {
    textContent: '',
    hidden: false,
    disabled: false,
    classList: {
      add: (nom) => classes.add(nom),
      remove: (nom) => classes.delete(nom),
      contains: (nom) => classes.has(nom),
    },
  };
}

function panneau() {
  const level = element();
  const sons = [];
  const hud = createHud({
    score: element(),
    lines: element(),
    level,
    toggle: element(),
    overlay: element(),
    overlayText: element(),
    resume: element(),
    toMenu: element(),
    onNiveau: () => sons.push(true),
  });

  return { hud, level, sons };
}

/** Juste ce que le panneau lit d'un etat de partie. */
function etat(niveau) {
  return { score: 0, lines: 0, level: niveau, status: STATUS.PLAYING };
}

describe('le niveau franchi', () => {
  it('fait claquer le chiffre et part en son', () => {
    const { hud, level, sons } = panneau();

    hud.update(etat(1));
    assert.equal(sons.length, 0, 'la premiere image ne franchit rien');
    assert.ok(!level.classList.contains('monte'));

    hud.update(etat(2));
    assert.equal(sons.length, 1);
    assert.ok(level.classList.contains('monte'));
  });

  it('ne part qu une fois par niveau', () => {
    const { hud, sons } = panneau();

    hud.update(etat(1));
    hud.update(etat(2));
    // Les images qui suivent, pendant les dix lignes du niveau : le chiffre est
    // reecrit a chacune, et rien ne doit repartir.
    for (let i = 0; i < 100; i += 1) hud.update(etat(2));

    assert.equal(sons.length, 1);
  });

  it('repart au niveau suivant', () => {
    const { hud, sons } = panneau();

    hud.update(etat(1));
    hud.update(etat(2));
    hud.update(etat(2));
    hud.update(etat(3));

    assert.equal(sons.length, 2);
  });

  it('ne part pas quand une partie neuve retombe au niveau 1', () => {
    const { hud, sons } = panneau();

    hud.update(etat(1));
    hud.update(etat(5));
    assert.equal(sons.length, 1);

    // Retour au menu, puis nouvelle partie : le compteur redescend, et une
    // descente n'est pas un niveau franchi.
    hud.update(etat(1));
    hud.update(etat(1));
    assert.equal(sons.length, 1);
  });
});
