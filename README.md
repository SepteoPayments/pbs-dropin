# pbs-dropin

> **English** — `npm install pbs-dropin @adyen/adyen-web`, then `import "pbs-dropin/styles"`. Required props: `accessToken`, `publicStoreId`, `returnUrl`. Jump to [Install](#install), [PMS props](#props-pms-obligatoires--hybrides), [form fields](#champs-du-formulaire), [capture / pre-auth](#capture-et-pré-autorisation), [lineItems / Klarna](#lineitems-et-klarna--bnpl), [example](#exemple-dintégration).

Widget React pour l’API publique de session Septeo Payments et le Drop-in Adyen. Version `0.2.2` : le layout et quelques règles produit peuvent encore évoluer.

## Rôle

`PbsDropin` affiche :

1. un **formulaire de session** (montant, devise, référence, pays, capture, options) ;
2. le **widget Adyen** une fois la session créée.

Le PMS fournit en props le jeton, l’identifiant de boutique et l’URL de retour. **Ces trois valeurs n’apparaissent jamais dans le formulaire** : l’opérateur ou le testeur ne les saisit pas.

```mermaid
flowchart LR
  pms[PMS serveur]
  api[API publique POST sessions]
  dropin[PbsDropin]
  adyen[Adyen Drop-in auto]
  wh[Webhook AUTHORISATION]
  pms -->|"accessToken publicStoreId returnUrl lineItems"| dropin
  dropin --> api
  api --> dropin
  dropin --> adyen
  adyen --> wh
  wh --> pms
```

L’authentification Hydra / SSO (obtention du jeton) se configure dans le back-office Septeo Payments et dans le Swagger de l’API publique. Ce README ne recopie pas le flux d’auth.

## Install

```bash
npm install pbs-dropin @adyen/adyen-web
```

Dépendances peers : `react` (>=18), `react-dom` (>=18), `@adyen/adyen-web` (^6).

Importer les styles du package :

```tsx
import { PbsDropin } from "pbs-dropin";
import "pbs-dropin/styles";
```

Le widget charge Adyen Web 6 en mode **auto** (`@adyen/adyen-web/auto`) : tous les moyens de paiement renvoyés par Adyen sur la session sont affichés. Ne pas passer `paymentMethodComponents`.

## Props PMS (obligatoires / hybrides)

| Prop | Obligatoire | Comportement |
| --- | --- | --- |
| `accessToken` | oui | Bearer pour `POST /api/public/v1/sessions`. Jamais affiché. |
| `publicStoreId` | oui | Boutique publique envoyée dans le body. Jamais affichée. |
| `returnUrl` | oui | URL de retour envoyée dans le body. Jamais affichée. |
| `apiBaseUrl` | non | Si fournie, le champ URL d’API est masqué. Sinon le formulaire propose `https://septeo-payments-public-api-sandbox.septeo.fr`. |
| `adyenClientKey` | non | Si fournie, le champ clé client Adyen est masqué. Sinon l’opérateur la saisit (requise pour monter le widget). |
| `adyenEnvironment` | non | `"test"` (défaut) ou `"live"`. |
| `locales` | non | Langues du sélecteur compact (BCP 47, ex. `fr-FR`). Une seule langue masque le sélecteur. Défaut : `fr-FR`, `en-US`, `es-ES`. |
| `locale` | non | Langue au lancement (formulaire + Adyen). Défaut `fr-FR` si présente dans `locales`. |
| `currencies` | non | Devises du select. Vide / omis → `EUR` uniquement. |
| `consentMode` | non | `ASK_FOR_CONSENT` \| `FORCED`. Si la prop est passée, le radio disparaît du formulaire. |
| `lineItems` | non | Panier réel. Voir [lineItems et Klarna](#lineitems-et-klarna--bnpl). |
| `adyenTranslations` | non | Surcharges `translations` du Drop-in Adyen. |
| `onSessionCreated` | non | Session publique créée (`CreateSessionResponse`). |
| `onPaymentCompleted` | non | Résultat Adyen `{ resultCode }`. **Pas** la source de vérité — voir [Après le paiement](#après-le-paiement). |
| `onError` | non | Erreur de session ou de montage Adyen. |
| `showThemeSwitcher` | non | Défaut `false`. À laisser `false` en prod (le switcher sert au BO / à la revue). |
| `defaultTheme` | non | Thème au premier rendu. Défaut **`azur`**. Valeurs : `azur`, `bleu` (libellé « Azur orangé »), `blanc`, `ether`. |

### Thèmes visuels

Le PMS choisit le thème via `defaultTheme`. En production, ne pas passer `showThemeSwitcher`.

| `defaultTheme` | Rendu |
| --- | --- |
| `azur` | Défaut. Carte claire, accents bleus. |
| `bleu` | Même base qu’Azur, accents orangés (textes, focus, cases). |
| `blanc` | Version sobre, gris très clairs, accent indigo. |
| `ether` | Carte transparente + flou. Champs en noir 3 %, sélection 7 %. |

## Champs du formulaire

Ce que l’opérateur / le testeur saisit (les props PMS restent hors écran) :

| Champ | Notes |
| --- | --- |
| Prestataire | Adyen (Stripe affiche *Stripe n’est pas disponible dans cette version*). |
| Montant | Unités **majeures** dans le formulaire (`10` = 10,00 €). L’API reçoit des **unités mineures** (`1000`). Sans tokenisation : montant **strictement positif**. Avec tokenisation cochée : `0` / `0,00` / `0.00` autorisé → API `amount.value: 0`. Négatif ou mal formé : refusé. |
| Devise | Selon `currencies`. |
| Référence | Référence métier (ex. `CMD-2026-0001`). |
| Pays de l’acheteur | `shopperCountryCode` (ISO). Requis : Adyen filtre les moyens (SEPA, Klarna, …). |
| Mode de capture | Immédiat / Différé / Manuel. Défaut drop-in : **Immédiat**. |
| Délai en heures | Visible si capture **Différé** (`delayHours`). |
| Pré-autorisation | Uniquement avec **Manuel**. |
| MOTO | Encaissement agent (téléphone / courrier). |
| Tokenisation | Si cochée : `shopperReference` + modèle de récurrence + consentement (sauf si `consentMode` est une prop). **0,00 € autorisé uniquement si cette case est cochée.** |
| URL d’API / clé Adyen | Uniquement si les props hybrides correspondantes sont omises. |

## Capture et pré-autorisation

Les montants envoyés à l’API sont toujours en **unités mineures** : 10,00 € → `1000`.

| Le PMS veut… | `capture.mode` | `preAuth` |
| --- | --- | --- |
| Encaisser tout de suite | `IMMEDIATE` | `false` |
| Encaisser plus tard, automatiquement | `DELAYED` + `delayHours` | `false` |
| Autoriser maintenant, capturer / annuler / ajuster plus tard | `MANUAL` | `false` |
| Caution / pré-auth (hôtel, location) | `MANUAL` | `true` |

Détail des modes :

- **IMMEDIATE** — encaissement tout de suite. Ensuite surtout **remboursement**.
- **DELAYED** + `delayHours` — capture automatique plus tard. **Annulation** possible avant la capture auto, puis remboursement après.
- **MANUAL** — autoriser maintenant ; ensuite capturer (totale / partielle), annuler (avant capture), rembourser (après), ajuster le montant.
- **Pré-auth** — uniquement avec **MANUAL** (hôtel / caution). Cocher la pré-auth **force Manuel** ; Immédiat ou Différé **décoche** la pré-auth. MANUAL **sans** pré-auth reste valide. Avec pré-auth, on peut aussi **prolonger** la validité de la caution.

Règle UI du drop-in : *« La pré-autorisation n’est documentée qu’avec la capture manuelle. Cocher la pré-autorisation bascule la capture en Manuel ; Immédiat ou Différé décoche la pré-autorisation. »*

## MOTO

`moto=true` pour un encaissement par un agent (téléphone / courrier). Compatible avec les trois modes de capture. Ce n’est pas une pré-autorisation.

## Tokenisation

Pour enregistrer un moyen de paiement, envoyer :

```json
{
  "shopperReference": "client-42",
  "recurringModel": "SUBSCRIPTION",
  "consentMode": "ASK_FOR_CONSENT"
}
```

| `recurringModel` | Usage typique |
| --- | --- |
| `SUBSCRIPTION` | Abonnement (carte enregistrée). |
| `CARD_ON_FILE` | Carte à la demande. |
| `UNSCHEDULED` | Débit marchand irrégulier (ex. no-show). |

`consentMode` :

- **`ASK_FOR_CONSENT`** — le Drop-in Adyen affiche une case ; le client peut refuser l’enregistrement. **À préférer pour les réseaux cartes.**
- **`FORCED`** — enregistrement imposé, sans case (mandat métier). En SEPA, le texte du mandat reste affiché quoi qu’il arrive.

Si la prop `consentMode` est passée, le radio disparaît du formulaire et cette valeur est envoyée. Sinon le formulaire propose le choix (défaut `ASK_FOR_CONSENT`).

Montant **0,00 €** : autorisé **uniquement** si la tokenisation est cochée. L’API reçoit alors `amount.value: 0` (unités mineures). Sans tokenisation, le montant doit rester strictement positif.

## `lineItems` et Klarna / BNPL

Il n’y a **pas de checkbox Klarna** dans le drop-in. Le PMS passe le **panier réel** via `lineItems`.

Adyen n’offre Klarna (et autres BNPL) que si **les deux** sont présents :

- `lineItems` non vides ;
- `shopperCountryCode` (pays **UE** pour Klarna) ;
- et Klarna **activé** sur la boutique Adyen.

`pbs-dropin` monte déjà `@adyen/adyen-web/auto` : **ne pas importer `Klarna`**. Le moyen apparaît tout seul si Adyen le renvoie sur la session.

Forme `CreateSessionLineItem` :

| Champ | Type | Notes |
| --- | --- | --- |
| `id` | `string?` | SKU / identifiant ligne. |
| `description` | `string` | Libellé. |
| `quantity` | `number` | Quantité. |
| `amountIncludingTax` | `number` | Montant TTC en **unités mineures**. |

Le contrat session public actuel **n’envoie pas** l’email, le nom ni le téléphone de l’acheteur (la documentation Adyen / Klarna les recommande). Le widget Adyen peut les collecter à l’écran ; un **refus Klarna reste possible** si Adyen les exige côté session.

## Moyens de paiement affichés

Mode **auto** : tout ce qui est activé sur la boutique Adyen et que la session autorise (cartes, SEPA, ANCV, wallets, Klarna si panier + pays UE).

<img src="https://raw.githubusercontent.com/SepteoPayments/pbs-dropin/main/docs/icons/visa.svg" alt="Visa" height="22" />
<img src="https://raw.githubusercontent.com/SepteoPayments/pbs-dropin/main/docs/icons/mastercard.svg" alt="Mastercard" height="22" />
<img src="https://raw.githubusercontent.com/SepteoPayments/pbs-dropin/main/docs/icons/sepa.png" alt="SEPA" height="22" />
<img src="https://raw.githubusercontent.com/SepteoPayments/pbs-dropin/main/docs/icons/ancv.png" alt="ANCV" height="22" />
<img src="https://raw.githubusercontent.com/SepteoPayments/pbs-dropin/main/docs/icons/apple-pay.svg" alt="Apple Pay" height="22" />
<img src="https://raw.githubusercontent.com/SepteoPayments/pbs-dropin/main/docs/icons/google-pay.svg" alt="Google Pay" height="22" />
<img src="https://raw.githubusercontent.com/SepteoPayments/pbs-dropin/main/docs/icons/klarna.svg" alt="Klarna" height="22" />

Ne pas passer `paymentMethodComponents` : une allow-list masquerait SEPA, ANCV, les wallets, Klarna, etc.

**Stripe** n’est pas disponible dans cette version (message dans le formulaire si Stripe est sélectionné).

## Après le paiement

`onPaymentCompleted` indique seulement le `resultCode` Adyen à l’écran. **La confirmation métier passe par le webhook** (ex. `AUTHORISATION`) côté serveur PMS.

Les opérations suivantes (capturer, rembourser, annuler, ajuster, prolonger une caution) s’appuient sur le **`pspReference`**, reçu via le webhook ou visible dans l’Adyen Customer Area.

## Exemple d’intégration

```tsx
import { PbsDropin } from "pbs-dropin";
import "pbs-dropin/styles";

export function Checkout() {
  return (
    <PbsDropin
      accessToken={hydraAccessToken}
      publicStoreId={publicStoreId}
      returnUrl="https://votre-pms.fr/retour"
      apiBaseUrl="https://septeo-payments-public-api-sandbox.septeo.fr"
      adyenClientKey="test_…"
      adyenEnvironment="test"
      locale="fr-FR"
      consentMode="ASK_FOR_CONSENT"
      lineItems={[
        {
          id: "SKU-1",
          description: "Massage 60 min",
          quantity: 1,
          amountIncludingTax: 10000,
        },
      ]}
      onSessionCreated={(session) => {
        console.info("session créée", session.sessionId);
      }}
      onPaymentCompleted={({ resultCode }) => {
        console.info("resultCode Adyen", resultCode);
      }}
      onError={(error) => {
        console.error(error);
      }}
    />
  );
}
```

`amountIncludingTax: 10000` = 100,00 € TTC.

## Playground

Dans le dépôt `pbs-dropin` (localhost, sans le back-office) :

```bash
npm install
npm run dev
```

Ouvre le playground Vite. Utile pour relire le formulaire et le widget ; le PMS de prod continue de passer les props obligatoires depuis son front.

## Scripts package

```bash
npm test
npm run type-check
npm run build
```
