# Changelog

## 1.2.1 - 2026-12-22

### Fixed
- Vue `#message` slot: it receives the `PbsMessage` fields directly (`kind`, `text`, `status`, `code`, `retry`), as documented in the README. Copying `#message="{ kind, text, retry }"` now fills the banner.

Published `1.2.0` called the slot with `{ message }`. If a Vue app already used `#message="{ message }"`, switch to `#message="{ kind, text, retry }"` or `#message="message"`.

## 1.2.0 - 2026-12-18

Non-breaking. Existing `import { PbsDropin } from "pbs-dropin"` keeps working for React.

### Added
- Vue 3 entry: `import { PbsDropin } from "pbs-dropin/vue"`. Same business props as React; custom messages use the `#message` slot instead of `renderMessage`. The slot receives a `PbsMessage` (`kind`, `text`, `status`, `code`, `retry`), same object as React `renderMessage(message)`.
- Explicit React entry: `import { PbsDropin } from "pbs-dropin/react"` (same component as the root export).
- Optional peers: install `react` / `react-dom` for React, or `vue` for Vue. You only need the framework you use.
- Consumer check for a Vue Vite app (`npm run test:consumers`).

### Changed
- Shared orchestration (PSP registry, mounts, default banners) lives in a framework-agnostic core. React and Vue are thin adapters on top.

## 1.1.0 - 2026-12-16

No change is required in your JavaScript code; TypeScript code may need small adaptations (see `retryable` and the new error codes). Behaviour changes are listed under **Changed**.

### Added
- Stripe and Lyra forms, next to Adyen. Today the Septeo Payments API only opens Adyen sessions; Stripe and Lyra sessions will be mounted by this same version when the API opens them.
- `appearance` prop: shared tokens (colours, font, size, corner radius) translated for the three PSPs and for the package elements, plus native settings per PSP (`adyen`, `stripe`, `lyra`).
- `messages` prop to replace any text of the package, and texts in German, Italian, Dutch and Portuguese, next to French, English and Spanish. Other languages fall back to English.
- `onReady` callback, accessible loading state (`role="status"`, `aria-busy`), focus on the final result message, and a **Retry** button after a refusal, a cancellation or a technical error.
- `debug` prop. The console stays silent by default.
- Message props: `showMessages` to hide the result and error messages, `messagesPosition` to put them under the form, `renderMessage` to draw your own, `onMessage` to show them anywhere in your page. Each message carries a `retry` function when a new attempt makes sense. Type `PbsMessage` exported.
- `messages.payButton` also changes the Adyen pay button text.
- `onPaymentFailed` callback, called after `onPaymentCompleted` with the same result when the payment is refused or cancelled. `onPaymentCompleted` keeps being called for every status, as in 1.0.0.
- `onPaymentCompleted` result: `pspProvider`, `pspResultCode` and `sessionId`.
- `onError` error: `cause` (raw PSP text) and `retryable` (required in the TypeScript type).
- Error codes `SESSION_EXPIRED` (session expired or already paid, sent once) and `CONFIGURATION_ERROR` (a payment method of the store was hidden, the others stay available; never shown to the customer).
- `"use client"` directive (Next.js App Router), CommonJS build (Jest renders the component without configuration; a CSS mapping is needed once a test mounts the form), `./package.json` export.

### Changed
- `REFUSED` and `CANCELLED` show an error message with a **Retry** button instead of a neutral message. Closing Google Pay, Apple Pay or PayPal gives `CANCELLED` in the callbacks, no longer `PAYMENT_ERROR`, without a message: the form stays usable.
- The customer only sees translated messages, never the technical text of the PSP; it moved to `error.cause`.
- A partial payment (gift card, ANCV) is no longer reported as completed: the form asks for the rest.
- A network error during the payment gives a single `onError`.
- After a redirect return, the result is submitted once, even in React strict mode or if the component remounts before the PSP answers; the PSP parameters leave the URL once the result is known. A redirect return that belongs to another session is ignored and the form is shown.
- After a final result, a late error no longer replaces the result message, and the Stripe pay button stays disabled after a success.
- In strict mode, or when the session changes during the mount, a single form is shown.
- `countryCode` is no longer passed to Adyen: the country comes from the session.
- `@adyen/adyen-web` is a dependency of the package, no longer a peer: you install `pbs-dropin` alone.
- Adyen is imported without its compatibility bundle, with only the European payment methods the platform uses: the Adyen chunk goes from about 750 kB to 470 kB. A payment method of the session outside this list is reported by `CONFIGURATION_ERROR`.
- The stylesheet is no longer imported by the JavaScript: keep `import "pbs-dropin/styles"`. It is now at `dist/pbs-dropin.css`, behind the same `./styles` export.
- A Lyra session must give an `https` endpoint; Stripe.js or Lyra scripts that cannot load give `SDK_NOT_INSTALLED`.
- No more dashed border around the form; the Lyra form takes the full width.

### Deprecated
- `parseAdyenClientSession`, `mapAdyenResultCode`, and the types `AdyenClientSession`, `AdyenEnvironment`, `AdyenGooglePayConfig`. They will be removed in 2.0.0: the component reads the session itself and gives a PSP-neutral status.

### Removed
- Internal locale helpers that were never exported.

## 1.0.0 - 2026-12-15

Breaking change: the session is created by the integrator server, the component only receives `clientSession` and `pspProvider`. See "Migration from 0.x" in the README.
