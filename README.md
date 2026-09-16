# pbs-dropin

> **English** — `npm install pbs-dropin` (and `@adyen/adyen-web` if you do not already have major 6). Then `import "pbs-dropin/styles"`. Required props: `accessToken`, `publicStoreId`, `returnUrl`. Visual overrides: `defaultTheme` + `theme` (`PbsDropinThemeOverrides`) + `className`. Jump to [Install](#install), [Usage](#usage), [Props](#props-pms-obligatoires--hybrides), [theming](#personnalisation-visuelle).

Widget React pour l’API publique de session Septeo Payments et le Drop-in Adyen. Version `0.3.0`.

## Install

`@adyen/adyen-web` ^6 est une **peer dependency** : le drop-in **pilote** le SDK Adyen, il ne le **remplace** pas et ne le bundle pas. Deux copies du SDK dans le même app cassent le Drop-in.

- **Toujours** une dépendance du projet PMS (déclarée peer de `pbs-dropin`).
- Si le PMS **n’a pas** déjà `@adyen/adyen-web` :

```bash
npm install pbs-dropin @adyen/adyen-web
```

- S’il **l’a déjà** (même majeur 6) : `npm install pbs-dropin` suffit ; npm réutilise le paquet existant. Ne pas installer une deuxième copie.

Autres peers : `react` (>=18), `react-dom` (>=18).

Importer les styles du package **avant** le CSS hôte si vous surchargez des classes :

```tsx
import { PbsDropin } from "pbs-dropin";
import "pbs-dropin/styles";
```

Le widget charge Adyen Web 6 en mode **auto** (`@adyen/adyen-web/auto`) : tous les moyens de paiement renvoyés par Adyen sur la session sont affichés. Ne pas passer `paymentMethodComponents`.

## Usage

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
      defaultTheme="azur"
      theme={{
        formBackground: "#f8fafc",
        fieldBackground: "#ffffff",
      }}
      className="pms-checkout"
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
      onSessionCancelled={() => {
        console.info("session annulée");
      }}
      onError={(error) => {
        console.error(error);
      }}
    />
  );
}
```

`amountIncludingTax: 10000` = 100,00 € TTC.

Le PMS fournit en props le jeton, l’identifiant de boutique et l’URL de retour. **Ces trois valeurs n’apparaissent jamais dans le formulaire.**

L’authentification Hydra / SSO (obtention du jeton) se configure dans le back-office Septeo Payments et dans le Swagger de l’API publique. Ce README ne recopie pas le flux d’auth.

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
| `onSessionCancelled` | non | Clic **Annuler la session** (reset local, pas de second `createSession`). |
| `onError` | non | Erreur de session ou de montage Adyen. |
| `showThemeSwitcher` | non | Défaut `false`. À laisser `false` en prod (le switcher sert au BO / à la revue). |
| `defaultTheme` | non | Palette au premier rendu. Défaut **`azur`**. Valeurs : `azur`, `bleu` (libellé « Azur orangé »), `blanc`, `ether`. |
| `theme` | non | **Surcharges visuelles** (`PbsDropinThemeOverrides`, type exporté). Noms camelCase → variables CSS internes. Voir [Personnalisation visuelle](#personnalisation-visuelle). |
| `className` | non | Classe additionnelle sur la racine, fusionnée avec `pbs-dropin`. CSS hôte chargé **après** `pbs-dropin/styles` gagne. |
| `style` | non | Échappatoire : styles (et `--c-*`) appliqués **après** `theme`. |

## Personnalisation visuelle

Le PMS **peut** (et c’est l’API prévue) adapter les couleurs sans toucher aux `--c-*` :

1. **`defaultTheme`** — palette de départ (`azur` | `bleu` | `blanc` | `ether`).
2. **`theme`** — objet `PbsDropinThemeOverrides` (exporté par `pbs-dropin`) : tokens camelCase appliqués par-dessus la palette.
3. **`className`** — classes CSS du PMS sur la racine.
4. **`style`** — échappatoire (variables CSS supplémentaires).

En production, ne **pas** passer `showThemeSwitcher`.

Ordre d’application : **vars du thème** → **`theme`** → **`style`**.

`--c-form-bg` et les autres `--c-*` ne sont **pas** des props React (`--` = variable CSS, `c` = token interne). Le PMS ne les tape pas : il passe `theme.formBackground`, `theme.fieldBackground`, etc.

### Thèmes

| `defaultTheme` | Rendu |
| --- | --- |
| `azur` | Défaut. Carte claire, accents bleus. |
| `bleu` | Même base qu’Azur, accents orangés (textes, focus, cases). |
| `blanc` | Version sobre, gris très clairs, accent indigo. |
| `ether` | Carte transparente + flou. Champs en noir 3 %, sélection 7 %. |

### `className`

```tsx
<PbsDropin className="pms-checkout" ... />
```

La racine a `pbs-dropin pms-checkout`. Chargez le CSS hôte **après** `pbs-dropin/styles` pour gagner sur les classes.

### `theme` (`PbsDropinThemeOverrides`)

Type exporté depuis `pbs-dropin`.

| Prop | Variable interne | Rôle |
| --- | --- | --- |
| `formBackground` | `--c-form-bg` | Fond de la carte |
| `fieldBackground` | `--c-ibg` | Inputs clairs |
| `controlBackground` | `--c-surface2` | Capture, cases (un cran plus foncé) |
| `selectedBackground` | `--c-seg-active` | Segment sélectionné |
| `accentBar` | `--c-accent-bar` | Barre du haut (`"none"` pour la masquer) |
| `accentBarHeight` | `--c-accent-bar-h` | Hauteur de barre (`"0px"` pour la masquer) |
| `border` | `--c-border` | Bordure |
| `text` | `--c-text` | Texte |
| `button` | `--c-btn` | Bouton principal |

```tsx
<PbsDropin
  theme={{
    formBackground: "#f8fafc",
    fieldBackground: "#ffffff",
    accentBar: "none",
    accentBarHeight: "0px",
  }}
  ...
/>
```

Pas de prop `<style>`. Pour un token non listé, passez la variable dans `style` :

```tsx
<PbsDropin style={{ ["--c-muted" as string]: "#64748b" }} ... />
```

## Champs du formulaire

Ordre à l’écran :

1. Mode de capture  
2. Options (pré-autorisation, MOTO, tokenisation)  
3. Consentement tokenisation — seulement si tokenisation cochée **et** `consentMode` n’est pas une prop  
4. Prestataire + référence (+ délai en heures si capture différée)  
5. Référence acheteur + modèle de récurrence — seulement si tokenisation cochée  
6. Montant + devise, pays, puis champs hybrides éventuels  

Ce que l’opérateur / le testeur saisit (les props PMS restent hors écran) :

| Champ | Notes |
| --- | --- |
| Prestataire | **Adyen**, select **désactivé**. Stripe reste dans la liste mais injoignable. |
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

Une session ouverte grise **tout** le formulaire (pas seulement le prestataire). **Annuler la session** appelle `onSessionCancelled` et ré-active les champs.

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

**Stripe** n’est pas disponible dans cette version (option visible, select figé sur Adyen).

## Rôle

`PbsDropin` affiche :

1. un **formulaire de session** (montant, devise, référence, pays, capture, options) ;
2. le **widget Adyen** une fois la session créée.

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

## Après le paiement

`onPaymentCompleted` indique seulement le `resultCode` Adyen à l’écran. **La confirmation métier passe par le webhook** (ex. `AUTHORISATION`) côté serveur PMS.

Les opérations suivantes (capturer, rembourser, annuler, ajuster, prolonger une caution) s’appuient sur le **`pspReference`**, reçu via le webhook ou visible dans l’Adyen Customer Area.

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
