/**
 * L'offre cybersécurité d'Odile.
 *
 * Odile propose désormais de la cybersécurité aux TPE et PME, en plus de l'automatisation
 * IA. Tout ce que le rédacteur, la veille et les guides ont le droit d'en dire part d'ici :
 * les prestations réellement vendues, la façon d'en parler, et les repères d'hygiène
 * numérique sur lesquels s'appuie une checklist. Rien d'autre ne doit être promis.
 */

export interface ServiceCyber {
  id: 'audit' | 'pentest' | 'supervision' | 'rssi' | 'conformite' | 'formation' | 'remediation';
  nom: string;
  /** ce que c'est, dit à un dirigeant */
  enBref: string;
}

export const SERVICES_CYBER: ServiceCyber[] = [
  {
    id: 'audit',
    nom: 'Audit de sécurité',
    enBref: 'un état des lieux technique, organisationnel et réglementaire, avec des constats priorisés : chacun a sa preuve et son correctif',
  },
  {
    id: 'pentest',
    nom: 'Test d’intrusion (pentest)',
    enBref: 'une attaque réelle, menée avec l’accord du client sur un périmètre écrit et signé (ce qui est exposé sur Internet, le réseau interne, un site ou une application), pour prouver les failles avant qu’un attaquant ne les trouve',
  },
  {
    id: 'supervision',
    nom: 'Supervision de sécurité (SOC)',
    enBref: 'une surveillance en continu des postes, des serveurs, du réseau, de la messagerie et du cloud, pour détecter une attaque pendant qu’elle se produit et piloter la réponse',
  },
  {
    id: 'rssi',
    nom: 'RSSI externalisé',
    enBref: 'un responsable sécurité à temps partagé, qui porte la stratégie, la conformité et la feuille de route sans le coût d’un recrutement',
  },
  {
    id: 'conformite',
    nom: 'Conformité RGPD, NIS2 et ISO 27001',
    enBref: 'les documents utiles (registre des traitements, politiques, procédures) et un plan d’action réaliste, à la taille de l’entreprise',
  },
  {
    id: 'formation',
    nom: 'Formation et sensibilisation des équipes',
    enBref: 'des sessions adaptées au métier — hameçonnage et fraude au président, mots de passe, double authentification, sauvegardes, réaction en cas d’incident — avec simulation d’hameçonnage',
  },
  {
    id: 'remediation',
    nom: 'Remédiation',
    enBref: 'la correction des failles trouvées (messagerie, comptes et accès, authentification, mises à jour, pare-feu, site web), puis un nouveau test pour vérifier',
  },
];

/** Le premier pas proposé à un dirigeant : c'est l'appel à l'action des posts cyber. */
export const PREMIER_PAS_CYBER = 'un diagnostic gratuit d’une heure, sans engagement';

const MOTIF_CYBER =
  /cyber|s[ée]curit[ée] (?:informatique|num[ée]rique|des donn[ée]es)|pirat|hame[çc]onn|phishing|ran[çc]ongiciel|ransomware|fraude au pr[ée]sident|faux rib|mots? de passe|double authentification|\b2fa\b|fuite de donn[ée]es|pentest|test d.intrusion|\bnis ?2\b|\brssi\b|\bsoc\b|sauvegarde/i;

/** Le texte parle-t-il de cybersécurité ? (titre, accroche, légende…) */
export function estSujetCyber(texte: string | null | undefined): boolean {
  return Boolean(texte && MOTIF_CYBER.test(texte));
}

/** Le bloc que reçoit le rédacteur : ce qu'Odile vend en cybersécurité et comment en parler. */
export const OFFRE_CYBER_PROMPT = `CYBERSÉCURITÉ (le second métier d'Odile, pour les mêmes TPE et PME) :
Odile propose, et seulement cela :
${SERVICES_CYBER.map((s) => `- ${s.nom} : ${s.enBref}.`).join('\n')}
Premier pas à proposer : ${PREMIER_PAS_CYBER}.
Comment en parler :
- pars d'une SCÈNE que le dirigeant reconnaît (le faux RIB d'un fournisseur, l'appel du « banquier », la
  messagerie d'un salarié parti il y a deux ans, la sauvegarde jamais testée), puis donne le réflexe
  qu'il peut appliquer seul aujourd'hui ; la prestation d'Odile ne vient qu'ensuite, en une phrase ;
- explique, ne fais pas peur : pas de catastrophisme, pas de « personne n'est à l'abri », pas de
  majuscules d'alarme. Un risque, sa conséquence concrète pour une petite entreprise, la parade ;
- côté défenseur uniquement : jamais de mode d'emploi d'une attaque, de commande, d'outil d'intrusion
  ni de détail qui aiderait à reproduire une fraude ;
- chiffres, victimes et montants : uniquement ceux de la source, cités avec elle. N'invente aucune
  statistique, aucun nom d'entreprise piratée, aucun nombre de missions, aucun client ;
- ne revendique aucune certification, qualification ou label (PASSI, ISO 27001, ANSSI…) et ne
  promets jamais « zéro risque » ni une sécurité « à 100 % » ;
- une règle (RGPD, NIS2, assurance cyber) se présente par ce qu'elle demande concrètement ; si la
  source ne dit pas qui est concerné, invite à le vérifier plutôt que de l'affirmer.`;

/**
 * Les repères d'hygiène numérique d'une petite entreprise — ceux que recommandent l'ANSSI
 * et Cybermalveillance.gouv.fr. La checklist offerte en message privé s'appuie dessus.
 */
export const REPERES_CYBER: string[] = [
  'La double authentification est activée sur la messagerie, la banque et les outils en ligne de l’entreprise.',
  'Chaque compte a son propre mot de passe, long, rangé dans un gestionnaire de mots de passe.',
  'Les sauvegardes sont automatiques, une copie est hors ligne ou hors site, et une restauration a été testée.',
  'Les mises à jour des postes, des téléphones, de la box ou du pare-feu et du site web sont appliquées sans attendre.',
  'Les comptes des salariés partis et des anciens prestataires sont fermés ; chacun n’a que les accès utiles à son poste.',
  'Aucun poste n’est utilisé au quotidien avec un compte administrateur.',
  'Tout changement de RIB ou demande de virement urgent est vérifié par un appel à un numéro déjà connu.',
  'L’équipe sait reconnaître un message d’hameçonnage et à qui le signaler.',
  'Le nom de domaine protège les e-mails de l’entreprise contre l’usurpation (SPF, DKIM, DMARC).',
  'Le Wi-Fi des invités est séparé du réseau de l’entreprise, et l’accès à distance passe par un VPN.',
  'Les ordinateurs portables et les téléphones sont chiffrés et se verrouillent automatiquement.',
  'Une fiche d’une page dit qui appeler et quoi faire en cas d’incident (prestataire, assureur, 17Cyber, CNIL sous 72 h si des données personnelles sont touchées).',
];

/** Le bloc ajouté à la rédaction d'un guide quand il porte sur la cybersécurité. */
export const REPERES_CYBER_PROMPT = `REPÈRES DE RÉFÉRENCE (hygiène numérique recommandée par l'ANSSI et Cybermalveillance.gouv.fr — appuie-toi
dessus, reformule-les pour ce guide, n'en invente pas d'autres et ne cite aucun produit commercial) :
${REPERES_CYBER.map((r, i) => `${i + 1}. ${r}`).join('\n')}
En cybersécurité : côté défenseur uniquement, aucun mode d'emploi d'attaque, aucune statistique inventée,
aucune certification revendiquée, jamais de promesse « zéro risque ».`;
