"""Classement des textes réglementaires selon les thèmes clients (US-11) et ciblage par secteur (NAF).

Thèmes de l'US-11 : Loi Climat, CSRD, Déchets, Social. La santé-sécurité au travail est rattachée à
« Social » (proposition, à valider). Classement par expressions sur le titre normalisé : simple,
explicable et sans IA (voir data-service/docs/08-veille-reglementaire-produit.md).
"""

from __future__ import annotations

import re
import unicodedata

THEMES: dict[str, dict] = {
    "loi_climat": {
        "label": "Loi Climat",
        "patterns": [r"changements? climatiques?", r"\bclimat\b", r"gaz a effet de serre", r"\bges\b",
                     r"emissions de", r"decret tertiaire", r"carbone",
                     r"(efficacite|performance|transition|sobriete|renovation|audits?) energetique",
                     r"economies? d'energie", r"consommations? d'energie", r"energies? renouvelables?",
                     r"mobilite (durable|electrique|propre)", r"plan de mobilite",
                     r"vehicules? (electriques?|propres|a faibles emissions)", r"zones? a faibles emissions",
                     r"artificialisation", r"chaleur renouvelable", r"ombrieres?"],
    },
    "csrd": {
        "label": "CSRD",
        "patterns": [r"durabilite", r"csrd", r"esrs", r"vsme", r"extra-?financ", r"taxonomie", r"devoir de vigilance",
                     r"rapport de gestion"],
    },
    "dechets": {
        "label": "Déchets",
        "patterns": [r"dechet", r"\beconomie circulaire", r"emballage", r"responsabilite elargie", r"\brep\b",
                     r"recycl", r"reemploi", r"filieres? (rep|a responsabilite)", r"anti-gaspillage",
                     r"installations classees", r"\bicpe\b"],
    },
    "social": {
        "label": "Social",
        # « code du travail » seul ramène la paie, le chômage ou la formation : on ne garde que sa
        # quatrième partie (articles L., R. et D. 4xxx), consacrée à la santé et à la sécurité.
        "patterns": [r"articles? [lrd]\. ?4\d{3}\b.*code du travail", r"simplification.*code du travail",
                     r"sante et (de la )?securite",
                     r"securite et (de la )?sante", r"sante au travail", r"conditions de travail",
                     r"prevention des risques(?! naturels| concernant les aleas)", r"risques professionnels",
                     r"accidents? du travail", r"maladies? professionnelles?", r"penibilite", r"egalite professionnelle",
                     r"travailleurs? (isoles?|detaches|exposes|de nuit)", r"exposition des travailleurs", r"harcelement",
                     r"duree du travail", r"inspection du travail", r"equipements de (travail|protection)", r"amiante",
                     r"agents? (chimiques?|biologiques?|cancerogenes?)", r"risques? (chimiques?|biologiques?)",
                     r"medecine du travail", r"services? de prevention", r"referents? handicap",
                     r"obligation d'emploi des travailleurs handicapes"],
    },
}

# Ciblage sectoriel : expression → sections NAF (niveau 1). Aucun ciblage = texte pour tous les secteurs.
NAF_RULES: list[tuple[str, list[str]]] = [
    (r"\bbtp\b|batiment|chantier|travaux publics|construction", ["F"]),
    (r"transport|routier|logistique|entreposage", ["H"]),
    (r"agricole|agriculture|exploitations? agricoles?|elevage|forestier", ["A"]),
    (r"installations classees|\bicpe\b|seveso|industriel|usine", ["C", "D", "E"]),
    (r"dechet|assainissement|depollution", ["E"]),
    (r"etablissements? de sante|medico-social|hospital|ehpad", ["Q"]),
    (r"restauration|hebergement|hotel", ["I"]),
    (r"commerce|distribution", ["G"]),
]

# Mesures nominatives publiées au JO : contiennent des noms de personnes → jamais collectées (minimisation RGPD).
PERSONAL_PATTERNS = re.compile(
    r"nomination|portant nomination|naturalisation|changement de nom|reintegration|promotion|"
    r"tableau d'avancement|admission|radiation|mutation|detachement|titularisation|dignite|legion d'honneur|"
    r"ordre national du merite|merite agricole|palmes academiques|decorations?|concours|jury|cessation de fonctions?|"
    r"delegation de signature|portant affectation|liste d'aptitude|changement de corps|attribution de la medaille|citation|elevation|maintien en activite|mise a la retraite",
)


# Textes administratifs sans intérêt pour un responsable QHSE (bruit) : jamais retenus.
NOISE_PATTERNS = re.compile(
    r"portant extension (de l'|d'un |d'une |des |d')?(avenant|accord|convention)|"
    r"habilitation des agents|extension d'avenants?|portant agrement|"
    r"repartition des voix|valeur (de service )?du point|remuneration annuelle|indemnite|traitement des fonctionnaires|"
    r"fixant le montant de la contribution|elections? professionnelles?|composition (de la|du) |"
    r"modifiant la liste des (membres|representants)|portant designation|emplois offerts|epreuves?|examens?(?! analytique)|"
    r"droit a compensation|\belections?\b|vote par correspondance|taxe d'apprentissage|statut particulier|"
    # Vie interne de l'administration
    r"vote electronique|interim des fonctions|bonification indiciaire|portant commissionnement|recrutements reserves|"
    r"comites? socia(l|ux) d'administration|formations? specialisees?|obligations de service|"
    # Listes de personnes, diplômes et professions réglementées
    r"liste des personnes (autorisees|habilitees)|brevet de technicien|diplome d'etat|protocole de cooperation|"
    # Cotisations, aides et comptes
    r"cotisations|compensation en matiere d'assurance|cessation anticipee|comptes definitifs|fixant le tarif|"
    r"quotas? (d'emission|carbone|du produit)|ecoregime|logements?|residentiels?|"
    # Secteurs et cas trop particuliers pour nos clients
    r"radioacti(f|ve)s?|nucleaire|euratom|exploitations minieres|navires?|dans les ports|permis exclusif|reseau d'information sur la durabilite|"
    r"autorisant une exemption|l'exportation de certains stocks|autorisant la ratification"
)

# Nom du ministère : « climat » y figure sans que le texte parle du climat.
MINISTRY_NAME = re.compile(r"negociations (internationales )?sur le climat( et la nature)?")


def normalize(text: str) -> str:
    decomposed = unicodedata.normalize("NFKD", text or "")
    plain = "".join(c for c in decomposed if not unicodedata.combining(c)).lower().replace("’", "'")
    return re.sub(r"\s+", " ", plain).strip()


_COMPILED = {k: [re.compile(p) for p in v["patterns"]] for k, v in THEMES.items()}
_NAF = [(re.compile(p), sections) for p, sections in NAF_RULES]


def classify(title: str) -> list[str]:
    """Thèmes d'un texte, du plus au moins marqué (nombre d'expressions trouvées)."""
    norm = MINISTRY_NAME.sub(" ", normalize(title))
    hits = {k: sum(1 for p in pats if p.search(norm)) for k, pats in _COMPILED.items()}
    return [k for k, n in sorted(hits.items(), key=lambda kv: -kv[1]) if n > 0]


def naf_scope(title: str) -> list[str]:
    norm = normalize(title)
    sections = {s for p, secs in _NAF if p.search(norm) for s in secs}
    return sorted(sections)


def is_personal(title: str) -> bool:
    return bool(PERSONAL_PATTERNS.search(normalize(title)))


def is_noise(title: str) -> bool:
    return bool(NOISE_PATTERNS.search(normalize(title)))


def relevant_themes(title: str) -> list[str]:
    """Thèmes d'un texte utile à un responsable QHSE ; liste vide si le texte doit être écarté."""
    return [] if is_noise(title) else classify(title)
