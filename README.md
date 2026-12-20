# Habilitation Centralisée

Portail React servi par l’application Spring Boot. Le frontend de production est compilé dans `target/generated-resources/static` puis inclus dans le JAR, de sorte que l’interface et les API partagent la même origine.

## Développement

Prérequis : JDK 25, MySQL et Node.js 22.16/npm 10.9.2 si le frontend est lancé séparément.

1. Configurez `DB_PASSWORD` et les variables `HC_ADMIN_*` listées dans la section Initialisation pour le premier démarrage.
2. Lancez `mvnw.cmd spring-boot:run` sous Windows ou `./mvnw spring-boot:run` sous Linux/macOS.
3. Depuis `frontend`, lancez `npm ci` puis `npm run dev`. Ouvrez `http://localhost:5173` et définissez `HC_LOGIN_URL=http://localhost:5173/` pour le retour du parcours OpenID Connect en développement.

Le profil par défaut ne crée pas les données d’exemple réservées au profil `dev`.

`mvnw.cmd clean verify` (ou `./mvnw clean verify`) installe la version Node configurée par Maven, exécute les tests et la vérification TypeScript du frontend, construit les ressources statiques, puis exécute les tests Java. Le JAR de production sert ensuite l’interface et les API sur la même origine.

## Initialisation de l’administrateur

Au premier démarrage, configurez l’identité de l’administrateur et son mot de passe provisoire par variables d’environnement :

- `HC_ADMIN_MATRICULE`
- `HC_ADMIN_NOM`
- `HC_ADMIN_PRENOM`
- `HC_ADMIN_TELEPHONE`
- `HC_ADMIN_STRUCTURE`
- `HC_ADMIN_MOT_DE_PASSE`

Aucun matricule ou mot de passe d’administration par défaut n’est fourni. Les données RESH, comptes de test et application OIDC d’essai ne sont créés que sous le profil Spring `dev`.

## Authentification et sécurité

- L’interface ne conserve ni mot de passe, ni jeton d’administration, ni code 2FA dans `localStorage`. Le jeton de console reste en mémoire et est renouvelé via la session serveur.
- Les changements d’état utilisent un jeton CSRF `XSRF-TOKEN`; l’authentification et les rôles sont vérifiés par Spring.
- L’application d’authentification TOTP est le canal 2FA utilisable. Le SMS est volontairement désactivé tant qu’un fournisseur réel n’est pas intégré; le backend ne journalise plus de code OTP simulé. Les comptes déjà liés au SMS nécessitent une migration vers TOTP ou l’intégration d’un fournisseur avant leur utilisation.
- Avant un déploiement, configurez également une clé de signature OIDC persistante : la configuration actuelle génère une nouvelle clé RSA au démarrage, ce qui invalide les jetons existants lors d’un redémarrage.

## Configuration de production

Activez `SPRING_PROFILES_ACTIVE=prod` et configurez au minimum `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `HC_ISSUER`, `HC_LOGIN_URL` et `HC_ADMIN_*`. Les cookies de session de ce profil nécessitent HTTPS.
