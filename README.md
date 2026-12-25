# Premade

Application d'annonces fun et de toutes sortes. Ce dépôt contient le socle technique ; les fonctionnalités métier restent à construire.

## Connecteur Certi-Pay

Le connecteur est dans `src/certi-pay/`. Il est **réservé au serveur** : ne l'importez jamais dans un composant navigateur, une page publique ou un bundle client.

### Configuration

Copier `.env.example` vers `.env`, puis renseigner les variables dans l'environnement serveur :

- `CERTI_PAY_API_URL` : URL racine de l'API Certi-Pay.
- `CERTI_ECOSYSTEM_SHARED_SECRET` : secret partagé serveur-à-serveur. Ne jamais le commiter, l'envoyer au navigateur ou l'écrire dans les logs.
- `CERTI_ECOSYSTEM_APP_ID=premade`.

### Initialisation côté serveur

```ts
import { CertiPayClient } from "./certi-pay/index.js";

export const certiPay = new CertiPayClient({
  baseUrl: process.env.CERTI_PAY_API_URL!,
  sharedSecret: process.env.CERTI_ECOSYSTEM_SHARED_SECRET!,
  appId: process.env.CERTI_ECOSYSTEM_APP_ID || "premade",
});
```

### Identité et connexion

Le flux Certi-Pay actuellement inspecté repose sur PIN + question/réponse secrète :

1. `certiPay.identity.challenge(pin)` vérifie le PIN et renvoie la question secrète.
2. L'interface demande la réponse à l'utilisateur.
3. `certiPay.identity.login({ pin, secretQuestionId, secretAnswer })` renvoie le profil public Certi-Pay.

L'inscription utilise `certiPay.identity.register(...)`. Ne jamais stocker PIN ou réponse secrète dans les données Premade, le navigateur, les journaux ou l'analytique.

**Limite actuelle :** l'API d'identité trouvée dans Certi-Pay renvoie un profil mais ne délivre pas de jeton de session pour Premade. La création d'une session applicative sécurisée reste à concevoir avant mise en production. Les routes d'identité ont été repérées sur la branche `feat/shared-ecosystem-identity` de Certi-Pay ; leur présence sur `main` et leur déploiement ne sont pas confirmés.

### Profil, portefeuille et paiements

Les méthodes `profiles.get`, `wallet.getBalance` et `payments.create` posent le contrat attendu côté Premade. Les routes distantes correspondantes ne sont **pas encore implémentées/déployées** dans Certi-Pay : ces méthodes ne sont donc pas fonctionnelles en production à ce stade.

Règles obligatoires pour leur implémentation :

- Certi-Pay reste l'unique source de vérité des soldes et transactions.
- Premade affiche le solde lu depuis Certi-Pay ; aucun solde miroir dépensable n'est créé.
- Tout débit est autorisé côté serveur et exécuté atomiquement par Certi-Pay.
- Chaque paiement utilise une clé d'idempotence persistée côté Certi-Pay pour éviter un double débit en cas de nouvelle tentative.
- L'utilisateur doit être authentifié et avoir autorisé la liaison de son compte et les paiements.
- Le secret partagé ne quitte jamais le serveur Premade.

## Vérification locale

```bash
npm install
npm run typecheck
npm run build
```

La vérification locale n'a pas encore été exécutée dans cette session.

## État de préparation

- [x] Client serveur typé pour les appels d'identité.
- [x] Contrats TypeScript pour profil, soldes et paiements.
- [x] Modèle de configuration et documentation de sécurité.
- [ ] Session Premade après authentification.
- [ ] Routes profil / wallet / paiement dans Certi-Pay.
- [ ] Tests d'intégration avec l'API Certi-Pay déployée.
- [ ] Fonctionnalités métier Premade.
