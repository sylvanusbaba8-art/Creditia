# Adapter les fiches individuelles et les fiches de groupement

## 1. Choisir la nature du dossier
- Placer « Nature du dossier » en premier dans la création et la modification, avec deux choix : **Individuel** et **Groupement**.
- Pour une nouvelle fiche, demander ce choix avant l’enregistrement.
- **Individuel** : conserver les champs obligatoires Nom et Prénoms.
- **Groupement** : remplacer ces deux champs par un seul champ obligatoire **Nom du groupement**, saisi en bloc. Aucun prénom ne sera demandé.
- Conserver toutes les autres informations et leurs règles : téléphones, quartier ou village, objet, montants, statut, mois, cautions et journal de notes.
- Considérer les fiches existantes comme individuelles, sans modifier leurs noms ni leurs prénoms. Permettre de changer leur nature avec le crayon.

## 2. Préciser le lien des contacts avec le client
- Conserver **un seul contact d’urgence**, conformément à votre choix, et plusieurs cautions.
- Ajouter à chacun un champ libre **Lien avec le client** : conjoint, frère, sœur, voisin, président du groupement, etc.
- Ce champ restera facultatif : s’il est renseigné, afficher le lien entre parenthèses avant le nom, par exemple **(Frère) Koffi Kouamé** ; sinon, afficher uniquement le nom, sans parenthèses vides.
- Garder les numéros de chaque personne directement cliquables et individuellement modifiables.

## 3. Garder un affichage cohérent partout
- Afficher la nature du dossier dans sa fiche de consultation.
- Utiliser le nom complet du client pour un individuel et le nom du groupement pour un groupement dans les cartes, le tableau, les suggestions de recherche, l’impression et les confirmations d’actions.
- Permettre de retrouver un groupement par son nom dans la recherche tous mois.
- Conserver l’ouverture des fiches en consultation : seul le journal est saisissable directement ; les autres changements passent par le crayon.
- Ne pas ajouter de gestion des membres du groupement ni de nouveau filtre : cette évolution concerne seulement la nature et l’identité du dossier.

## 4. Préserver les données et les sauvegardes
- Enregistrer ensemble la fiche, le contact d’urgence, les cautions et leurs liens pour éviter les mises à jour partielles.
- Inclure les nouveaux renseignements dans la sauvegarde et la restauration, sans perdre les notes écrites ou vocales.
- Accepter les anciennes sauvegardes : les dossiers sans nature seront individuels et les liens absents resteront vides.
- Ne pas modifier les accès aux données ni les calculs de crédit.

## Détails techniques
- Ajouter aux dossiers `nature_dossier` avec la valeur par défaut `individuel`, `nom_groupement` et `urgence_lien` ; ajouter `lien` aux cautions, sans supprimer ni renommer de champ existant.
- Pour les groupements, conserver également le nom du groupement dans le champ historique `nom` et un prénom vide, afin que la version publiée continue d’afficher une identité pendant la transition. La nouvelle interface utilisera explicitement la nature et le nom du groupement.
- Centraliser l’identité affichée et les validations dans les fonctions partagées : identité obligatoire selon la nature, rejet des natures inconnues et normalisation des liens.
- Adapter l’enregistrement atomique et les fonctions de restauration ; appliquer les mêmes validations à l’enregistrement et à l’import, avec contrôle côté données.
- Actualiser les consignes techniques et la liste des tâches pour cette évolution.

## Vérifications avant livraison
- Tester les deux règles d’identité : un individuel sans prénom est refusé ; un groupement avec un nom en bloc et sans prénom est accepté.
- Tester la recherche par nom de groupement, la conservation des liens, les anciens dossiers et les anciennes sauvegardes.
- Vérifier en session connectée sur téléphone et ordinateur : création, réouverture, modification au crayon, appels directs, sauvegarde et restauration de fiches de test avec cautions et contact d’urgence.
- Vérifier que les notes et les calculs existants restent inchangés.
