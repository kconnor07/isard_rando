/**
 * Les rendez-vous cybersécurité : des sujets écrits d'avance, qui reviennent en rubriques.
 *
 * L'actualité cyber est faite d'alertes techniques que peu de dirigeants lisent. Ce qui
 * les concerne tient en une poignée de scènes — le faux RIB, le mot de passe réutilisé,
 * la sauvegarde jamais testée — qu'aucune dépêche n'annonce. Ces sujets n'ont besoin
 * d'aucune recherche : chaque semaine, deux d'entre eux sont proposés, à tour de rôle,
 * sous quatre rubriques reconnaissables dans le fil.
 */

export interface RendezVousCyber {
  /** la rubrique, reconnaissable d'un post à l'autre */
  rubrique: 'L’arnaque du moment' | 'Le test en 2 minutes' | 'Ce que dit la règle' | 'Vu d’un attaquant' | 'La checklist';
  /** le sujet, tel qu'il sera proposé */
  label: string;
  /** pourquoi en parler */
  reason: string;
  /** trois façons de le traiter */
  angles: { titre: string; angle: string }[];
  topics: string[];
}

/** Le guide offert en message privé : la checklist. Proposé tant qu'il n'a pas été traité. */
export const TITRE_CHECKLIST_CYBER = 'Checklist cybersécurité : 12 points à vérifier dans votre PME';

export const CHECKLIST_CYBER: RendezVousCyber = {
  rubrique: 'La checklist',
  label: 'La checklist cybersécurité de la PME : les 12 points à vérifier soi-même',
  reason: 'La plupart des attaques contre les petites entreprises passent par des oublis simples, que le dirigeant peut vérifier sans technicien. Une checklist se garde et se partage.',
  angles: [
    {
      titre: 'La checklist offerte',
      angle: `Le post montre trois des douze points et promet la liste complète en message privé. Ressource à déclarer : un guide, titre exact « ${TITRE_CHECKLIST_CYBER} ».`,
    },
    {
      titre: 'Le point que tout le monde saute',
      angle: `Un seul point de la checklist, celui qu'on croit fait et qui ne l'est pas (la restauration d'une sauvegarde jamais testée), puis la liste complète promise en message privé. Ressource à déclarer : un guide, titre exact « ${TITRE_CHECKLIST_CYBER} ».`,
    },
    {
      titre: 'Dix minutes, lundi matin',
      angle: `Ce qu'un dirigeant peut vérifier en dix minutes sans aide, et ce qui demande un regard extérieur. La checklist complète est promise en message privé. Ressource à déclarer : un guide, titre exact « ${TITRE_CHECKLIST_CYBER} ».`,
    },
  ],
  topics: ['cybersécurité', 'checklist', 'hygiène numérique'],
};

const sujet = (
  rubrique: RendezVousCyber['rubrique'],
  label: string,
  reason: string,
  angles: [string, string][],
  topics: string[],
): RendezVousCyber => ({
  rubrique,
  label: `${rubrique} : ${label}`,
  reason,
  angles: angles.map(([titre, angle]) => ({ titre, angle })),
  topics: ['cybersécurité', ...topics],
});

export const RENDEZ_VOUS_CYBER: RendezVousCyber[] = [
  sujet(
    'L’arnaque du moment',
    'le faux RIB du fournisseur',
    'Un e-mail annonce un changement de coordonnées bancaires : c’est la fraude qui coûte le plus cher aux petites entreprises, et elle ne demande aucun piratage.',
    [
      ['La scène', 'Raconter l’e-mail tel qu’il arrive à la comptabilité, puis le seul réflexe qui l’arrête : rappeler le fournisseur à un numéro déjà connu.'],
      ['La règle maison', 'La procédure en trois lignes à afficher à la comptabilité pour tout changement de RIB.'],
      ['Ce qui se forme', 'Pourquoi ce réflexe s’apprend en une session de sensibilisation, exemples du métier à l’appui.'],
    ],
    ['fraude', 'faux rib'],
  ),
  sujet(
    'Le test en 2 minutes',
    'vos mots de passe ont-ils déjà fuité ?',
    'Des milliards d’identifiants circulent après les fuites de grands services. Vérifier une adresse prend deux minutes et se fait gratuitement.',
    [
      ['Le test', 'Comment vérifier son adresse professionnelle sur un service public de vérification de fuites, et quoi faire si elle y figure.'],
      ['La suite logique', 'Un mot de passe par compte et un gestionnaire : ce que ça change, en pratique, pour une équipe de dix.'],
      ['Le vrai verrou', 'Pourquoi la double authentification rend une fuite de mot de passe presque sans effet.'],
    ],
    ['mots de passe', 'fuite de données'],
  ),
  sujet(
    'Ce que dit la règle',
    'NIS2, votre PME est-elle concernée ?',
    'La directive NIS2 élargit les obligations de sécurité à des milliers d’entreprises, y compris des sous-traitants qui ne s’y attendent pas.',
    [
      ['Le tri', 'Les questions à se poser pour savoir si l’on est concerné, directement ou par ses clients — sans affirmer qui l’est : inviter à vérifier.'],
      ['Par ricochet', 'Même hors périmètre, un client soumis à NIS2 demandera des preuves de sécurité à ses fournisseurs.'],
      ['Par où commencer', 'Ce qu’un état des lieux de conformité produit : les documents et un plan d’action à la taille de l’entreprise.'],
    ],
    ['nis2', 'conformité'],
  ),
  sujet(
    'Vu d’un attaquant',
    'ce que votre entreprise montre depuis Internet',
    'Avant toute attaque, il y a un repérage : ce qui est exposé en ligne se voit sans rien pirater, et le dirigeant le découvre rarement lui-même.',
    [
      ['L’inventaire', 'Ce qui est visible de l’extérieur — messagerie, accès à distance, vieux site oublié — expliqué sans technique et sans mode d’emploi.'],
      ['Le test d’intrusion, simplement', 'Ce qu’est un test d’intrusion : une attaque autorisée, sur un périmètre signé, qui prouve les failles avant quelqu’un d’autre.'],
      ['Audit ou pentest', 'La différence entre un audit et un test d’intrusion, et lequel demander en premier.'],
    ],
    ['pentest', 'exposition'],
  ),
  sujet(
    'L’arnaque du moment',
    'la fraude au président, version voix clonée',
    'Quelques secondes de voix suffisent à imiter un dirigeant au téléphone : l’ordre de virement urgent ne vient plus seulement par e-mail.',
    [
      ['La scène', 'L’appel « du patron » un vendredi à 17 h, et la question de contrôle qui le démasque.'],
      ['Le mot de code', 'Convenir d’un mot ou d’un second canal pour tout ordre inhabituel : une règle qui ne coûte rien.'],
      ['Ce qui se forme', 'Les signaux d’une urgence fabriquée, tels qu’on les apprend en sensibilisation.'],
    ],
    ['fraude au président', 'deepfake'],
  ),
  sujet(
    'Le test en 2 minutes',
    'votre sauvegarde se restaure-t-elle vraiment ?',
    'Beaucoup d’entreprises découvrent le jour de l’incident que leur sauvegarde était vide, ancienne ou chiffrée avec le reste.',
    [
      ['Le test', 'Restaurer un seul fichier de la semaine dernière : ce que le résultat dit de la sauvegarde.'],
      ['Les trois copies', 'La règle des trois copies dont une hors ligne, expliquée avec les mots d’un dirigeant.'],
      ['Le jour d’après', 'Ce que change une sauvegarde saine quand un rançongiciel frappe : des heures d’arrêt au lieu de semaines.'],
    ],
    ['sauvegardes', 'rançongiciel'],
  ),
  sujet(
    'Ce que dit la règle',
    'fuite de données, les 72 heures du RGPD',
    'Quand des données personnelles sont touchées, l’entreprise a 72 heures pour prévenir la CNIL : peu de dirigeants savent quoi faire dans ce délai.',
    [
      ['Le compte à rebours', 'Ce qu’il faut faire heure par heure, et ce qu’il ne faut surtout pas effacer.'],
      ['La fiche d’une page', 'Qui appeler, dans quel ordre : la fiche réflexe à préparer avant l’incident.'],
      ['Se préparer', 'Ce que couvre une mission de conformité : registre, procédures et plan d’action.'],
    ],
    ['rgpd', 'incident'],
  ),
  sujet(
    'Vu d’un attaquant',
    'le compte du salarié parti il y a deux ans',
    'Les comptes jamais fermés sont une porte d’entrée classique : personne ne les surveille et leur mot de passe n’a pas changé.',
    [
      ['L’inventaire', 'Lister en une heure qui a encore accès à quoi : messagerie, compta, CRM, réseaux sociaux.'],
      ['La procédure de départ', 'Les cinq accès à couper le jour où quelqu’un quitte l’entreprise.'],
      ['Ce que voit un audit', 'Pourquoi les comptes et les droits sont le premier chapitre d’un audit de sécurité.'],
    ],
    ['comptes', 'accès'],
  ),
  sujet(
    'L’arnaque du moment',
    'le faux conseiller bancaire',
    'Un appel prévient d’une « opération suspecte » et demande de valider depuis l’application : c’est la victime qui valide le virement frauduleux.',
    [
      ['La scène', 'Le déroulé de l’appel, et la phrase à retenir : une banque ne demande jamais de valider une opération pour l’annuler.'],
      ['Le réflexe', 'Raccrocher et rappeler soi-même le numéro inscrit sur sa carte ou son contrat.'],
      ['Dans l’entreprise', 'Qui a le droit de valider un paiement, et pourquoi le dire noir sur blanc.'],
    ],
    ['fraude', 'banque'],
  ),
  sujet(
    'Le test en 2 minutes',
    'la double authentification est-elle activée sur votre messagerie ?',
    'La messagerie ouvre toutes les autres portes : réinitialisation des mots de passe, factures, échanges avec la banque.',
    [
      ['Le test', 'Où regarder dans les réglages de la messagerie professionnelle, et quoi activer.'],
      ['Toute l’équipe', 'Faire activer la double authentification à dix personnes sans y passer la semaine.'],
      ['Ce qui se corrige', 'L’authentification fait partie des premiers points traités quand on corrige les failles d’une entreprise.'],
    ],
    ['double authentification', 'messagerie'],
  ),
  sujet(
    'Ce que dit la règle',
    'ce que votre assureur cyber vous demandera',
    'Les contrats d’assurance cyber posent des conditions de sécurité : un sinistre peut être mal indemnisé si elles n’étaient pas remplies.',
    [
      ['Le questionnaire', 'Les questions qui reviennent dans les questionnaires d’assurance, et ce qu’elles supposent en pratique.'],
      ['Avant de signer', 'Vérifier ce qu’on déclare : sauvegardes, double authentification, mises à jour.'],
      ['La preuve', 'Pourquoi un rapport d’audit sert aussi face à un assureur ou à un client.'],
    ],
    ['assurance', 'audit'],
  ),
  sujet(
    'Vu d’un attaquant',
    'quand votre adresse e-mail est imitée',
    'Sans protection du nom de domaine, n’importe qui peut envoyer un message qui semble venir de l’entreprise — à ses clients comme à sa comptabilité.',
    [
      ['Le principe', 'Ce que font SPF, DKIM et DMARC, dit en une phrase chacun, et comment savoir s’ils sont en place.'],
      ['Côté clients', 'Ce que risque la relation client quand de fausses factures partent au nom de l’entreprise.'],
      ['Ce qui se corrige', 'La messagerie est le premier domaine corrigé en remédiation.'],
    ],
    ['messagerie', 'usurpation'],
  ),
];

const SEMAINE_MS = 7 * 86400000;

/**
 * Les rendez-vous à proposer cette semaine : la checklist (tant qu'elle n'a pas été
 * traitée — c'est l'appelant qui écarte les sujets déjà faits), puis deux rubriques
 * qui avancent d'un cran chaque semaine.
 */
export function rendezVousCyberDuMoment(now = new Date(), parSemaine = 2): RendezVousCyber[] {
  const semaine = Math.floor(now.getTime() / SEMAINE_MS);
  const n = RENDEZ_VOUS_CYBER.length;
  const tour = Array.from({ length: Math.min(parSemaine, n) }, (_, i) => RENDEZ_VOUS_CYBER[(semaine * parSemaine + i) % n]!);
  return [CHECKLIST_CYBER, ...tour];
}
