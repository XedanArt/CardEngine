/**
 * Registre des cartes, validation de deck et decks de départ.
 *
 * Collection totale : 60 cartes différentes (30 par archétype),
 * chaque deck de départ = les 30 cartes de son archétype.
 */

import type { Archetype, CardDef } from "../types";
import MESOZOIC from "./mesozoic";
import HUNTERS from "./hunters";

/** Toutes les cartes connues, indexées par id. */
export const ALL_CARDS: readonly CardDef[] = [...MESOZOIC, ...HUNTERS];

const BY_ID: ReadonlyMap<string, CardDef> = new Map(ALL_CARDS.map((c) => [c.id, c]));

export function getCard(id: string): CardDef {
  const card = BY_ID.get(id);
  if (!card) throw new Error(`Carte inconnue : ${id}`);
  return card;
}

export function cardsOfArchetype(archetype: Archetype): CardDef[] {
  return ALL_CARDS.filter((c) => c.archetype === archetype);
}

/* ------------------------------------------------------------------ */
/* Validation de deck (règles du cahier des charges, adaptées 30/archétype) */
/* ------------------------------------------------------------------ */

export interface DeckValidation {
  ok: boolean;
  errors: string[];
}

/**
 * Restrictions 🧪 (adaptées à une collection de 60 au lieu de 100) :
 * - Un seul archétype par deck.
 * - Max 2 exemplaires d'une carte ; max 1 pour les cartes UNIQUE.
 * - 30 cartes exactement (taille fixe au MVP).
 */
export function validateDeck(deckIds: readonly string[]): DeckValidation {
  const errors: string[] = [];
  const counts = new Map<string, number>();
  let archetypes = new Set<Archetype>();
  let unitCount = 0;

  for (const id of deckIds) {
    const card = BY_ID.get(id);
    if (!card) {
      errors.push(`Carte inconnue : ${id}`);
      continue;
    }
    archetypes.add(card.archetype);
    if (card.kind === "unit") unitCount++;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }

  if (deckIds.length !== 30) errors.push(`Un deck doit contenir 30 cartes (trouvé : ${deckIds.length}).`);
  if (archetypes.size > 1) errors.push("Un seul archétype principal par deck est autorisé au MVP.");
  for (const [id, n] of counts) {
    const card = BY_ID.get(id)!;
    const limit = card.unique ? 1 : 2;
    if (n > limit) errors.push(`${card.name} : ${n} exemplaires (max ${limit}).`);
  }

  return { ok: errors.length === 0, errors };
}

/* ------------------------------------------------------------------ */
/* Decks de départ : chaque archetype = ses 30 cartes.                  */
/* ------------------------------------------------------------------ */

function fullArchetypeDeck(archetype: Archetype): string[] {
  return cardsOfArchetype(archetype).map((c) => c.id);
}

export const STARTER_DECKS: Record<Archetype, string[]> = {
  mesozoic: fullArchetypeDeck("mesozoic"),
  hunters: fullArchetypeDeck("hunters"),
};