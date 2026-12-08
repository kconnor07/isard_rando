import { describe, expect, it } from 'vitest';
import { VERSION_GRILLE } from '../src/scorer/score.js';
import { CHECKLIST_CYBER, RENDEZ_VOUS_CYBER, rendezVousCyberDuMoment, TITRE_CHECKLIST_CYBER } from '../src/scraper/cyber.js';
import { SEED_SOURCES } from '../src/scraper/sources.js';
import { estSujetCyber, OFFRE_CYBER_PROMPT, PREMIER_PAS_CYBER, REPERES_CYBER, REPERES_CYBER_PROMPT, SERVICES_CYBER } from '../src/writer/cyber.js';

describe('offre cybersécurité', () => {
  it('le rédacteur reçoit les sept prestations, le premier pas et les garde-fous', () => {
    expect(SERVICES_CYBER).toHaveLength(7);
    for (const s of SERVICES_CYBER) expect(OFFRE_CYBER_PROMPT).toContain(s.nom);
    expect(OFFRE_CYBER_PROMPT).toContain(PREMIER_PAS_CYBER);
    expect(OFFRE_CYBER_PROMPT).toContain('jamais de mode d\'emploi d\'une attaque');
    expect(OFFRE_CYBER_PROMPT).toContain('aucune certification');
  });

  it('reconnaît un texte qui parle de cybersécurité, et seulement lui', () => {
    for (const t of ['Le faux RIB du fournisseur', 'Vos mots de passe ont fuité', 'NIS2 : êtes-vous concerné ?', 'Checklist cybersécurité', 'Un rançongiciel paralyse une PME']) {
      expect(estSujetCyber(t), t).toBe(true);
    }
    for (const t of ['Automatiser vos devis en 90 secondes', 'Un agent vocal créé en 2 minutes', '', null]) {
      expect(estSujetCyber(t), String(t)).toBe(false);
    }
  });

  it('la checklist repose sur douze repères, transmis au guide', () => {
    expect(REPERES_CYBER).toHaveLength(12);
    for (const r of REPERES_CYBER) expect(REPERES_CYBER_PROMPT).toContain(r);
  });
});

describe('rendez-vous cybersécurité', () => {
  it('chaque rendez-vous a trois angles et porte le sujet « cybersécurité »', () => {
    for (const r of [CHECKLIST_CYBER, ...RENDEZ_VOUS_CYBER]) {
      expect(r.angles, r.label).toHaveLength(3);
      expect(r.topics).toContain('cybersécurité');
    }
    expect(new Set(RENDEZ_VOUS_CYBER.map((r) => r.label)).size).toBe(RENDEZ_VOUS_CYBER.length);
  });

  it('la checklist promet toujours le même guide, par son titre exact', () => {
    for (const a of CHECKLIST_CYBER.angles) expect(a.angle).toContain(TITRE_CHECKLIST_CYBER);
  });

  it('propose la checklist et deux rubriques, qui changent chaque semaine et finissent par toutes passer', () => {
    const lundi = new Date('2026-12-07T08:00:00Z');
    const cetteSemaine = rendezVousCyberDuMoment(lundi);
    expect(cetteSemaine).toHaveLength(3);
    expect(cetteSemaine[0]).toBe(CHECKLIST_CYBER);
    const suivante = rendezVousCyberDuMoment(new Date(lundi.getTime() + 7 * 86400000));
    expect(suivante[1]!.label).not.toBe(cetteSemaine[1]!.label);
    const vus = new Set<string>();
    for (let s = 0; s < RENDEZ_VOUS_CYBER.length / 2; s++) {
      for (const r of rendezVousCyberDuMoment(new Date(lundi.getTime() + s * 7 * 86400000)).slice(1)) vus.add(r.label);
    }
    expect(vus.size).toBe(RENDEZ_VOUS_CYBER.length);
  });
});

describe('veille cybersécurité', () => {
  it('suit les sources publiques, la presse et les recherches d’actualité', () => {
    const noms = SEED_SOURCES.map((s) => s.name);
    for (const n of ['Cybermalveillance.gouv.fr', 'CERT-FR · alertes', 'ZATAZ', 'Have I Been Pwned · fuites', 'Actus · cyberattaques & PME', 'Actus · NIS2 & PME']) {
      expect(noms, n).toContain(n);
    }
    expect(new Set(noms).size).toBe(noms.length);
  });

  it('la grille de notation a changé de version : les articles récents sont renotés', () => {
    expect(VERSION_GRILLE).toBe(7);
  });
});
