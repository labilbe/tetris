/**
 * Effets sonores : de courts sons de synthese, joues a l'instant ou ils sont
 * demandes.
 *
 * Separe de music.js, qui lit un fichier et tient un planificateur reveille
 * toutes les vingt-cinq millisecondes. Ici rien n'est prevu a l'avance : un
 * evenement arrive, le son part, et il ne reste rien a entretenir entre deux.
 *
 * Pas de deblocage a negocier non plus, contrairement a la musique : un effet
 * ne part qu'en pleine partie, donc toujours apres le clic qui l'a lancee. Le
 * contexte se cree au premier son, et s'il etait malgre tout refuse le jeu n'en
 * souffrirait pas — un effet qui manque ne se remarque qu'une fois, et rien
 * dans la partie n'en depend.
 *
 * Couche locale au meme titre que le rendu : elle n'est jamais consultee par le
 * moteur, et rien de ce qu'elle joue ne transite par le reseau.
 */

/**
 * Les trois notes du niveau franchi : sol, do, sol — une quarte puis une
 * quinte, l'accord le plus net qu'on puisse monter en trois notes.
 *
 * Elles montent, et c'est tout le propos : le joueur n'a pas a reconnaitre un
 * motif, il doit entendre que quelque chose a progresse. Dans le registre aigu,
 * bien au-dessus de la basse du morceau, pour passer par-dessus la musique
 * plutot que de se melanger a elle.
 */
const NIVEAU = [784, 1047, 1568];

/** Ecart entre deux notes : assez court pour s'entendre comme un seul geste. */
const NIVEAU_ECART = 0.06;

/** Duree d'une note, extinction comprise. */
const NIVEAU_DUREE = 0.18;

/**
 * @param {object} [options]
 * @param {number} [options.volume] entre 0 et 1
 */
export function createSfx({ volume = 0.22 } = {}) {
  /** @type {AudioContext | null} */
  let context = null;
  let master = null;
  let enabled = false;

  /** @returns {AudioContext | null} null quand le navigateur n'en donne pas. */
  function ensureContext() {
    if (context) return context;

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;

    context = new AudioContextClass();
    master = context.createGain();
    master.gain.value = volume;
    master.connect(context.destination);

    return context;
  }

  /**
   * Une note carree, attaque immediate et extinction exponentielle.
   *
   * Exponentielle, et jamais une coupure nette : arreter un oscillateur sur une
   * amplitude non nulle produit un clic — audible, et d'autant plus genant que
   * ces sons-la sont courts et qu'on n'entendrait plus que lui.
   *
   * @param {number} frequence en hertz
   * @param {number} quand date dans l'horloge audio
   */
  function blip(frequence, quand) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = 'square';
    oscillator.frequency.value = frequence;

    gain.gain.setValueAtTime(0.0001, quand);
    gain.gain.exponentialRampToValueAtTime(1, quand + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, quand + NIVEAU_DUREE);

    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(quand);
    oscillator.stop(quand + NIVEAU_DUREE + 0.02);
  }

  return {
    /**
     * Les effets suivent le reglage du son, comme la musique : couper le son
     * veut dire le silence, pas la musique en moins.
     * @param {boolean} value
     */
    setEnabled(value) {
      enabled = value;
    },

    /**
     * Le niveau vient de monter : trois notes qui montent avec lui.
     *
     * Appele depuis la boucle de jeu, ou le contexte audio est deja debloque.
     * Si le navigateur le refusait quand meme (onglet jamais touche), resume()
     * est demande sans etre attendu : ce son-ci se perd, les suivants passent.
     */
    niveau() {
      if (!enabled) return;
      if (!ensureContext()) return;
      if (context.state !== 'running') context.resume();

      const depart = context.currentTime + 0.01;
      NIVEAU.forEach((frequence, i) => blip(frequence, depart + i * NIVEAU_ECART));
    },
  };
}
