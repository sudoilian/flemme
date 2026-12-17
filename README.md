# Flemme de faire les courses
 
Choisis tes repas, récupère ta liste de courses. Une page web en français, pensée pour le Carrefour Drive de Wasquehal (59290).
 
Tout tient dans un fichier HTML, sans installation ni dépendance. Un petit serveur Node.js facultatif ajoute la recherche en direct dans le Drive.
 
## Démarrage rapide
 
```bash
git clone https://github.com/sudoilian/flemme.git
```
 
Ouvre ensuite `flemme-de-faire-les-courses.html` dans ton navigateur. Les recettes, la liste de courses et le catalogue hors ligne fonctionnent directement.
 
## Fonctionnalités
 
**Repas**
 
- 36 recettes (entrées, plats, desserts, petits-déjeuners), avec ingrédients et étapes
- Recherche par nom ou ingrédient, filtres par type, régime (végétarien, végétalien) et durée
- Quantités adaptées au nombre de personnes, de 1 à 30
- Ingrédients remplaçables dans certaines recettes
- « Surprends-moi » pour tirer deux repas au hasard parmi les recettes filtrées
- « Finis le paquet » pour proposer un repas qui utilise les restes
 
**Liste de courses**
 
- Ingrédients regroupés, convertis en nombre de paquets et triés par rayon
- Budget estimé à partir de prix indicatifs
- Ajout d'articles libres et mise de côté de ce que tu as déjà
- Mode courses pour cocher les articles au fur et à mesure
- Mode « À deux » pour répartir la liste entre deux personnes
- Copie de la liste avec les liens Carrefour.fr
- Listes sauvegardées dans le navigateur
 
## Recherche en direct dans le Drive
 
Cette option demande [Node.js](https://nodejs.org/) 20 ou plus récent et une clé API [Scavio](https://dashboard.scavio.dev/).
 
1. Depuis le dossier du projet, lance le serveur :
 
   ```bash
   node serveur-carrefour.cjs
   ```
 
2. Ouvre <http://127.0.0.1:8765>.
3. Dans « Rechercher dans le Drive », saisis ta clé et un produit.
 
Chaque recherche et chaque changement de page consomment le quota de ton compte Scavio. La première recherche fait une requête de plus, pour localiser le point de retrait.
 
Le serveur n'écoute que sur `127.0.0.1`. La clé reste en mémoire dans l'onglet et passe par ce serveur local, qui la transmet à Scavio sans l'enregistrer.
 
## Importer un catalogue
 
Le catalogue hors ligne contient 22 références, sans prix ni disponibilité. Tu peux le remplacer par ton propre fichier JSON :
 
```json
{
  "store": "carrefour-wasquehal",
  "date": "2026-12-14",
  "products": [
    {
      "ean": "3560071516604",
      "name": "Pulpe de tomates au jus Simpl",
      "format": "400 g",
      "category": "Épicerie",
      "price": null
    }
  ]
}
```
 
| Champ | Obligatoire | Description |
| --- | --- | --- |
| `store` | oui | Toujours `carrefour-wasquehal` |
| `date` | oui | Date du relevé, au format `AAAA-MM-JJ` |
| `ean` | oui | Code-barres de 8 à 14 chiffres, entre guillemets pour garder les zéros initiaux |
| `name` | oui | Nom du produit |
| `format` | non | Conditionnement |
| `category` | non | Rayon |
| `price` | non | Prix en euros |
 
Le fichier est lu sur ton ordinateur et n'est pas conservé : il faut le rouvrir à chaque ouverture de la page. Si un code-barres apparaît plusieurs fois, la dernière entrée est gardée.
 
## Bon à savoir
 
- Les prix et disponibilités sont à confirmer sur Carrefour.fr avant de commander.
- Les listes sauvegardées sont propres à l'adresse utilisée : celles du fichier ouvert directement n'apparaissent pas sur la page du serveur local, et inversement.
- La recherche en direct ne couvre que le Drive de l'avenue du Grand Cottignies, à Wasquehal.
 
## Fichiers
 
| Fichier | Rôle |
| --- | --- |
| `flemme-de-faire-les-courses.html` | L'application complète |
| `serveur-carrefour.cjs` | Serveur local pour la recherche en direct |
| `Mode-d-emploi.txt` | Mode d'emploi en texte brut |
 
## Sources des données
 
Les références préchargées viennent de deux sources :
 
- des fiches produit publiques de Carrefour.fr ;
- [Open Food Facts / Open Prices](https://prices.openfoodfacts.org/), dont les données sont sous licence [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
