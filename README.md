# pbs-dropin

React drop-in for Septeo Payments. Version **1.0.0**.

The host **server** creates the public session (`POST /api/public/v1/sessions` with the Hydra token). The browser only receives `clientSession` and `pspProvider`. This package mounts the payment UI for the PSP — today **Adyen** only.

Never pass a Hydra access token to the component.

## Install

```bash
npm install pbs-dropin @adyen/adyen-web
```

Peers: `react` (>=18), `react-dom` (>=18), `@adyen/adyen-web` (^6).

```tsx
import { PbsDropin } from "pbs-dropin";
import "pbs-dropin/styles";
```

## Server then front

```ts
// Integrator server — token stays here
const token = await getHydraToken();
const res = await fetch(`${API}/api/public/v1/sessions`, {
  method: "POST",
  headers: {
    Authorization: `Bearer ${token}`,
    "Idempotency-Key": crypto.randomUUID(),
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    publicStoreId,
    amount: { value: 1000, currency: "EUR" },
    reference: "CMD-2026-0001",
    returnUrl: "https://votre-pms.fr/retour",
    capture: { mode: "IMMEDIATE" },
    // optional — enables Google Pay when the domain is registered in the BO
    googlePay: { merchantOrigin: "pms.integrateur.fr" },
  }),
});
const { clientSession, pspProvider } = await res.json();
// send only { clientSession, pspProvider } to the front
```

```tsx
import { useState } from "react";
import { PbsDropin } from "pbs-dropin";
import "pbs-dropin/styles";

export function Checkout({ clientSession, pspProvider }: {
  clientSession: string;
  pspProvider: string;
}) {
  return (
    <div style={{ width: "100%", maxWidth: 480 }}>
      <PbsDropin
        session={{ clientSession, pspProvider }}
        locale="fr-FR"
        onPaymentCompleted={({ status }) => {
          console.info("status", status);
        }}
        onError={(error) => {
          console.error(error.code, error.message);
        }}
      />
    </div>
  );
}
```

`onPaymentCompleted` is for display only. Business confirmation is the **webhook**.

## Props

| Prop | Type | Role |
| --- | --- | --- |
| `session` | `{ clientSession: string; pspProvider: string }` | Required. Copy of the session API fields. |
| `locale` | `string` | Default `fr-FR`. Also drives Adyen `countryCode` (`fr-FR` → `FR`, `en-US` → `GB`, `es-ES` → `ES`). |
| `className` | `string` | Extra class on the root. |
| `onPaymentCompleted` | `(r: { status }) => void` | `AUTHORISED` \| `PENDING` \| `REFUSED` \| `CANCELLED`. |
| `onError` | `(e: { code; message }) => void` | See errors below. |

### Adyen `clientSession` (after `JSON.parse`)

| Field | Required |
| --- | --- |
| `id` | yes |
| `sessionData` | yes |
| `clientKey` | yes |
| `environment` | yes (`test` \| `live`) |
| `googlePay` | no — `{ merchantId, merchantOrigin, authJwt }` |

When `googlePay` is present, the package merges it onto Adyen’s Google Pay configuration (keeps `gatewayMerchantId`). When absent, no Google Pay config is passed. **Apple Pay**: no `applepay` entry is passed; Adyen shows it from the session when the domain is registered.

### Errors (`onError`)

| Code | When |
| --- | --- |
| `INVALID_SESSION` | `clientSession` not JSON / missing Adyen fields / bad `environment` |
| `UNKNOWN_PSP` | `pspProvider` is not `adyen` (Stripe / Lyra later) |
| `SDK_NOT_INSTALLED` | `@adyen/adyen-web` missing |
| `MOUNT_FAILED` | Drop-in failed to mount |
| `PAYMENT_ERROR` | Payment / Adyen error (including unmapped `resultCode`) |

## Redirect return

Mount `PbsDropin` again on the return URL with the **same** `session` prop. If the URL contains `sessionId` and `redirectResult`, the package completes the Adyen redirect and does not remount the full Drop-in form.

## Migration from 0.x

Breaking change.

**Removed props:** `accessToken`, `apiBaseUrl`, `createSessionKey`, `onSessionCreated`, `onSessionCancelled`, `onPaymentFailed`, `publicStoreId`, `amount`, `currency`, `reference`, `returnUrl`, `shopperCountryCode`, `captureMode`, `captureDelayHours`, `preAuth`, `moto`, tokenization fields, `lineItems`, `adyenClientKey`, `adyenEnvironment`, `adyenTranslations`.

**Removed export:** `toCreateSessionRequest` (and other session-request helpers).

**New:** pass `session={{ clientSession, pspProvider }}` from your server. Create the session with the Hydra token on the server only.

```bash
npm deprecate pbs-dropin@"<1.0.0" "Broken security model (token in browser). Upgrade to 1.0.0."
```

## Flow

```mermaid
flowchart LR
  server[Integrator server]
  api[POST public sessions]
  front[Host front]
  dropin[PbsDropin]
  adyen[Adyen Drop-in]
  server -->|Bearer token| api
  api -->|clientSession pspProvider| server
  server -->|session prop| front
  front --> dropin
  dropin --> adyen
```

## Playground

```bash
npm install
npm run dev
```

Paste a real `clientSession` JSON from a server-created session.

## Scripts

```bash
npm test
npm run type-check
npm run build
```
