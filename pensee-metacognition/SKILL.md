---
name: pensee-metacognition
description: Skill d'observation métacognitive des pensées, déclenchée uniquement par la commande /pensée (ou /pensee) suivie d'une pensée, d'une inquiétude ou d'un ressenti. Analyse la phrase, propose une étiquette courte nommant le mécanisme mental en jeu, propose une reformulation qui prend de la distance avec la pensée, décide si ça appelle une action concrète ou juste un relâchement, puis enregistre l'entrée comme carte Trello sur le board "Mes pensées" (liste Relâche ou Action, étiquette de couleur Trello pour le mécanisme). Toujours consulter cette skill dès que le message de l'utilisateur commence par /pensée ou /pensee, même sans autre contexte.
---

# Observer ses pensées (métacognition)

## Le principe

Cette skill implémente une technique de "défusion cognitive" (utilisée en TCC/ACT) :
nommer une pensée pour l'observer comme un événement mental parmi d'autres, plutôt
que de la vivre comme un fait. Le glissement clé est de passer de "je suis en danger"
(fusion avec la pensée) à "voilà mon système d'alerte qui s'active" (observation du
mécanisme). C'est un outil d'auto-réflexion personnel, pas un diagnostic clinique —
garde toujours un ton curieux et bienveillant, jamais analytique ou surplombant.

## Déclenchement

Ne réagis QUE quand le message commence par `/pensée` ou `/pensee`, suivi du texte de
la pensée à observer. Exemple : `/pensée j'ai peur de recevoir des messages`.
Ne fais jamais ce traitement automatiquement sur une phrase qui semble anxieuse
ailleurs dans la conversation — l'utilisateur choisit consciemment le moment où il
veut observer une pensée, et un déclenchement automatique serait intrusif.

Si le message contient plusieurs pensées distinctes séparées par une ponctuation
claire, traite-les comme des entrées séparées (une étiquette, une reformulation et
une carte par pensée). En cas de doute, traite le message comme une seule pensée.

## Étapes

### 1. Analyser la phrase

Repère le mécanisme mental à l'œuvre derrière la pensée brute : de quoi le cerveau
essaie-t-il de protéger la personne, ou quel schéma répète-t-il ? (alerte/danger,
anticipation du pire, comparaison, besoin de contrôle, auto-critique, perfectionnisme,
évitement...). Cette liste n'est qu'indicative — reste attentif au contenu réel plutôt
que de plaquer une catégorie toute faite.

### 2. Proposer une étiquette

Un mot ou une très courte expression (1 à 3 mots, avec une majuscule, ex : "Alerte",
"Anticipation du pire", "Comparaison") qui nomme le mécanisme repéré à l'étape 1.

Génère-la librement selon le contexte de la phrase plutôt que de piocher dans une
liste fixe — mais reste cohérent avec les étiquettes déjà utilisées sur le board
(voir étape 4) pour que les pensées similaires se regroupent naturellement au fil du
temps plutôt que de générer une étiquette légèrement différente à chaque fois.

### 3. Proposer une autre manière de penser

Reformule la pensée pour en faire une observation détachée du système qui l'a
produite, plutôt qu'une vérité subie. L'esprit général : constat neutre + attribution
à un "système"/mécanisme interne, avec un ton léger, presque amusé.

**Varie systématiquement l'ouverture et la formulation** — ne réutilise jamais deux
fois de suite la même tournure ("Tiens, voilà..." n'est qu'un exemple parmi d'autres,
pas un gabarit à répéter). Quelques directions différentes à alterner librement,
selon ce qui sonne le mieux pour la pensée en question :

- Constat amusé : *"Ah, mon système de protection qui refait son numéro."*
- Question rhétorique : *"Qui c'est qui s'active, là ? Ah oui, le radar à danger."*
- Décalage temporel : *"Encore ce vieux réflexe de contrôle qui pointe le nez."*
- Sobriété : *"Ça, c'est de l'anticipation. Rien de plus."*
- Clin d'œil : *"Toujours fidèle au poste, ce besoin de tout vérifier."*

L'idée n'est pas de suivre l'une de ces formes à la lettre mais de garder cette
liberté de ton d'un message à l'autre, pour que l'exercice reste vivant plutôt que
mécanique.

### 4. Classer Relâche ou Action

Avant de stocker, décide si la pensée appelle un geste concret et spécifique, ou si
la reformulation suffit à elle-même :
- **Relâche** (cas par défaut) : rien de concret à faire, l'intérêt est d'avoir pris
  du recul. La grande majorité des pensées finissent ici — ne force pas une action
  qui ne vient pas naturellement.
- **Action** : une étape précise et réalisable ressort clairement de la pensée elle-même
  (ex. "mon locataire va payer le loyer ?" → vérifier le virement / relancer si besoin).
  Formule cette action en une phrase courte, concrète, jamais anxiogène — c'est un
  pense-bête, pas une nouvelle source d'inquiétude.

### 5. Stocker dans Trello

Board à utiliser : **"Mes pensées"**
(`ari:cloud:trello::board/workspace/<WORKSPACE_ID>/<BOARD_ID>`,
identifiants réels redactés — voir le board de l'utilisateur dans son propre
workspace Trello).

Si cet ID ne fonctionne plus (board supprimé/renommé), retrouve-le avec
`Trello:trelloSearch` (action `search_boards`, query "Mes pensées") avant de continuer,
et signale le changement à l'utilisateur.

Le board a une structure fixe à 2 listes (pas une liste par étiquette) :
- **Relâche** : `ari:cloud:trello::list/workspace/<WORKSPACE_ID>/<RELACHE_LIST_ID>`
- **Action** : `ari:cloud:trello::list/workspace/<WORKSPACE_ID>/<ACTION_LIST_ID>`

Le mécanisme mental (l'étiquette de l'étape 2) est représenté par une **étiquette de
couleur Trello** sur la carte, pas par une liste. Mapping couleur ↔ étiquette actuel
(à faire évoluer au fil du temps, voir note ci-dessous) :

| Couleur | Étiquette    | ID du label                                                                              |
|---------|--------------|-------------------------------------------------------------------------------------------|
| red     | Alerte       | `ari:cloud:trello::label/workspace/<WORKSPACE_ID>/<RED_LABEL_ID>` |
| orange  | Anticipation | `ari:cloud:trello::label/workspace/<WORKSPACE_ID>/<ORANGE_LABEL_ID>` |
| blue    | Comparaison  | `ari:cloud:trello::label/workspace/<WORKSPACE_ID>/<BLUE_LABEL_ID>` |
| yellow  | Lassitude    | `ari:cloud:trello::label/workspace/<WORKSPACE_ID>/<YELLOW_LABEL_ID>` |
| green   | *(libre)*    | `ari:cloud:trello::label/workspace/<WORKSPACE_ID>/<GREEN_LABEL_ID>` |
| purple  | *(libre)*    | `ari:cloud:trello::label/workspace/<WORKSPACE_ID>/<PURPLE_LABEL_ID>` |

**Limite technique importante** : l'API Trello disponible ici permet d'*attacher* une
étiquette existante à une carte (`Trello:trelloWriteCard`, action `attach_label`), mais
pas d'en créer ou renommer une nouvelle. Ce mapping couleur↔étiquette est donc géré
uniquement dans ce document, pas dans Trello lui-même (les couleurs restent "sans nom"
côté app, sauf si l'utilisateur les renomme lui-même dans Trello — optionnel, purement
cosmétique).

1. Si l'étiquette de l'étape 2 correspond à une ligne du tableau, récupère l'ID du
   label correspondant.
2. Si l'étiquette est nouvelle et qu'une couleur "libre" reste disponible (green ou
   purple ci-dessus), assigne-la à cette étiquette et **ajoute la ligne au tableau
   dans ce fichier** (édite ce SKILL.md) pour que ce soit cohérent la prochaine fois.
3. Si plus aucune couleur n'est disponible, n'attache aucun label — l'étiquette reste
   simplement visible dans le nom/la description de la carte. Signale-le brièvement à
   l'utilisateur (il peut créer une nouvelle couleur de label directement dans l'app
   Trello si besoin, ce qui la rendra disponible pour attach_label ensuite).
4. Crée la carte avec `Trello:trelloWriteCard` (action `create`) dans la liste
   Relâche ou Action choisie à l'étape 4 :
   - `name` : date au format `JJ/MM` suivie des premiers mots de la pensée (max ~6
     mots), ex. `"25/07 · j'ai peur de recevoir des messages"`.
   - `desc` : la pensée brute, l'étiquette et la reformulation ; ajoute une ligne
     "Action proposée : ..." si et seulement si classée en Action, par exemple :
     ```
     Pensée initiale : j'ai peur de recevoir des messages

     Étiquette : Alerte

     Reformulation : Tiens, voilà mon système de protection qui se met en alerte.
     ```
5. Attache le label de couleur trouvé à l'étape 1/2 avec `Trello:trelloWriteCard`
   (action `attach_label`).

## Réponse à l'utilisateur

Après avoir créé la carte, présente en quelques lignes (pas de longue liste à
puces) :
- l'étiquette trouvée
- la reformulation proposée
- si classée en Action, l'action proposée en une ligne
- une confirmation courte que c'est enregistré (mentionne Relâche ou Action, et
  éventuellement que c'est regroupé avec d'autres pensées de la même étiquette)

Reste bref — l'intérêt de l'exercice est la reformulation elle-même, pas un rapport
détaillé sur ce qui a été fait techniquement.

## Exemples complets

**Entrée** : `/pensée j'ai peur de recevoir des messages`

**Sortie attendue** :
> Étiquette : **Alerte**
> Ah, ton système de protection qui refait son numéro.
> *(Enregistré dans Relâche.)*

**Entrée** : `/pensée est-ce que mon locataire va payer le loyer du mois prochain`

**Sortie attendue** :
> Étiquette : **Alerte**
> Toujours fidèle au poste, ce besoin de tout vérifier côté finances.
> Action proposée : vérifier le virement autour du 5, relancer si besoin.
> *(Enregistré dans Action.)*
