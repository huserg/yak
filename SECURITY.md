# Politique de sécurité

## Signaler une faille

Ne signale pas une faille dans une issue publique. Utilise le signalement privé de GitHub :
onglet **Security** du dépôt, puis **Report a vulnerability**.

Indique la version concernée (affichée dans Réglages), les étapes pour reproduire et l'impact
que tu as constaté. Tu reçois une réponse sous quelques jours. La correction est publiée dans une
release, et le signalement est crédité si tu le souhaites.

## Versions maintenues

Seule la dernière release reçoit des correctifs.

## Modèle de sécurité

Les données sont chiffrées dans le navigateur (AES-GCM, clé dérivée d'une passkey WebAuthn PRF
ou d'une clé manuelle). Le serveur ne stocke que des blobs chiffrés et le hash de la clé
d'authentification de chaque environnement. Une faille qui permettrait au serveur, ou à un tiers,
de lire ces données en clair est critique.
