# The People Workshop

Locomotives et matériel roulant gratuits pour le simulateur ferroviaire Trainz.

Le site tient dans un seul fichier, `index.html`, publié avec GitHub Pages.

## Ajouter une machine

Dans `index.html`, cherchez le tableau `MACHINES` et ajoutez une ligne :

```js
{nom:'Nom de la machine', type:'vapeur', meta:'Détail', desc:"Description courte.", etat:'dispo', lien:'https://…/fichier.cdp'},
```

- `type` : `vapeur`, `diesel`, `electrique` ou `materiel`
- `etat` : `dispo` ou `prep`
- `lien` : l'adresse du fichier .cdp, par exemple un fichier joint à une Release de ce dépôt

## Adresse de contact

Renseignez `CONTACT_EMAIL` en haut du script, dans `index.html`.
