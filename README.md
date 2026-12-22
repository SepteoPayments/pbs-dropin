# pbs-dropin

Payment component for Septeo Payments. Version **1.2.1**. React and Vue 3.

Your **server** opens a payment session on the Septeo Payments public API. Your **page** passes the session to `PbsDropin`, which mounts the payment form of the PSP that holds the session. Card data never goes through your servers or ours.

Never pass your API access token to the browser: the component only needs `clientSession` and `pspProvider`.

## Adyen today, Stripe and Lyra ready

The component already knows how to mount three PSPs: **Adyen**, **Stripe** and **Lyra**.

**Today, the Septeo Payments API only opens Adyen sessions.** Stripe and Lyra will be opened later, on the same session route, with `pspProvider` set to `stripe` or `lyra`.

Plan for them now, so they arrive without any change on your side:

- pass `clientSession` and `pspProvider` to the component as the API returns them, without reading them or branching on them;
- set the look of the three forms now with the [`appearance`](#appearance) prop (`variables` for the three, plus `adyen`, `stripe` and `lyra` for native settings). The Stripe and Lyra settings are ignored until a session of that PSP arrives;
- treat `onPaymentCompleted` and `onError` without looking at the PSP: statuses and error codes are the same for the three;
- allow the domains of the three PSPs in your [Content Security Policy](#content-security-policy).

When the API opens Stripe or Lyra, the same version of the component mounts them: no update, no breaking change. You can already [test Stripe and Lyra](#test-stripe-and-lyra-before-the-api-opens-them) with your own test accounts.

## Install

```bash
npm install pbs-dropin
```

Peers (optional): install `react` and `react-dom` (>= 18) for React, or `vue` (>= 3.3) for Vue. The Adyen, Stripe and Lyra SDKs come with the package: you install none of them. Each one is in its own chunk, downloaded by the browser only when a session of that PSP is mounted.

### React

Root import stays the React component (compatible with 1.1.0). Prefer the explicit path in new code:

```tsx
import { PbsDropin } from "pbs-dropin/react";
// or: import { PbsDropin } from "pbs-dropin";
import "pbs-dropin/styles";
```

### Vue 3

```ts
import { PbsDropin } from "pbs-dropin/vue";
import "pbs-dropin/styles";
```

Custom messages use the `#message` slot (equivalent of React `renderMessage`). The slot receives a `PbsMessage`: destructure `{ kind, text, retry }` or bind the whole object as `#message="message"` and read `message.text`.

## Server: open the session

Your server gets an access token and opens a session on the Septeo Payments public API. Both are described in the API documentation available in the back office (**Authentication** and **Open a session**). What matters for the component:

- send only `{ clientSession, pspProvider }` to the page, never the access token;
- set `shopperEnrichment.shopperLocale` to the same value as the `locale` prop, so that the PSP names the payment methods in that language;
- put your order reference in `returnUrl`, and keep `{ clientSession, pspProvider }` on your server with that reference: you need them again on the [return page](#redirect-return);
- when the payment page is loaded again, serve the kept session if its `expiresAt` is not passed and the component did not report `SESSION_EXPIRED`; otherwise open a new one;
- declare every domain that shows the payment page (back office, **Domains to allow**, or ask your Septeo contact): the form does not load on an undeclared domain;
- for Google Pay, also pass `googlePay.merchantOrigin` with that declared domain.

## Page: the component

### React

```tsx
"use client";
import { PbsDropin } from "pbs-dropin/react";
import "pbs-dropin/styles";

export function Checkout({ clientSession, pspProvider }: { clientSession: string; pspProvider: string }) {
  return (
    <PbsDropin
      session={{ clientSession, pspProvider }}
      locale="fr-FR"
      onReady={() => console.info("form ready")}
      onPaymentCompleted={(result) => {
        // display only: the webhook is the source of truth
        console.info(result.status, result.pspProvider, result.pspResultCode);
      }}
      onError={(error) => {
        // log it; the component already shows the customer a translated message
        console.error(error.code, error.message, error.cause);
      }}
    />
  );
}
```

### Vue 3

```vue
<script setup lang="ts">
import { PbsDropin } from "pbs-dropin/vue";
import "pbs-dropin/styles";

const props = defineProps<{ clientSession: string; pspProvider: string }>();
</script>

<template>
  <PbsDropin
    :session="{ clientSession: props.clientSession, pspProvider: props.pspProvider }"
    locale="fr-FR"
    :on-ready="() => console.info('form ready')"
    :on-payment-completed="(result) => console.info(result.status)"
    :on-error="(error) => console.error(error.code, error.message)"
  >
    <!-- optional: same role as React renderMessage -->
    <template #message="{ kind, text, retry }">
      <p :data-kind="kind">{{ text }}</p>
      <button v-if="retry" type="button" @click="retry">Retry</button>
    </template>
  </PbsDropin>
</template>
```

## Props

| Prop | Type | Role |
| --- | --- | --- |
| `session` | `{ clientSession: string; pspProvider: string }` | Required. The two fields of the session API response, as is. |
| `locale` | `string` | Default `fr-FR`. Language of the form and of the package texts. Send the same value as `shopperEnrichment.shopperLocale` when you open the session. |
| `className` | `string` | Extra class on the root. |
| `appearance` | `PbsAppearance` | Look of the form, for the three PSPs. See [Appearance](#appearance). |
| `messages` | `PbsMessagesOverride` | Replace any text of the package (loading, errors, statuses, pay button, retry). |
| `onReady` | `() => void` | The PSP form is ready to be used. |
| `onPaymentCompleted` | `(result: PbsPaymentResult) => void` | End of the payment in the page. See [Callbacks](#callbacks). |
| `onPaymentFailed` | `(result: PbsPaymentResult) => void` | Refused or cancelled payment, called after `onPaymentCompleted` with the same result. |
| `onError` | `(error: PbsDropinError) => void` | See [Errors](#errors). |
| `showMessages` | `boolean` | Default `true`. `false` hides the result and error messages; the callbacks still report everything. See [Messages](#messages). |
| `messagesPosition` | `'top' \| 'bottom'` | Default `top`. Message above or under the form. |
| `renderMessage` | `(message: PbsMessage) => ReactNode` | **React only.** Your own message content, in place of the package one. |
| `onMessage` | `(message: PbsMessage \| null) => void` | The current message, to show it anywhere in your page; `null` when it goes away. |
| `debug` | `boolean` | Default `false`. Logs the mount steps in the console, prefixed `[PbsDropin]`. Leave it off in production. |

**Vue:** there is no `renderMessage` prop. The `#message` slot receives a `PbsMessage` as its scoped props (`kind`, `text`, `status`, `code`, `retry`), the same object React passes to `renderMessage(message)`. Use `#message="{ kind, text, retry }"` or `#message="message"` (`message.text`). Callbacks are the same camelCase props as React (`onReady`, `onPaymentCompleted`, …), passed in templates as `:on-ready`, `:on-payment-completed`, etc.

## Callbacks

`onPaymentCompleted` is called once at the end of every payment attempt, whatever its status. After a refusal or a cancellation, the customer can try again with the same session: your handler can therefore be called several times for one order, the last call gives the latest result. `onPaymentFailed` is also called, with the same result, when the status is `REFUSED` or `CANCELLED`: use it if you only want to react to failures.

Both receive:

| Field | Content |
| --- | --- |
| `status` | `AUTHORISED`, `PENDING`, `REFUSED` or `CANCELLED`, the same for every PSP |
| `pspProvider` | PSP of the session |
| `pspResultCode` | raw status of the PSP (Adyen `resultCode`, Stripe PaymentIntent status, Lyra `orderStatus`), for your logs |
| `sessionId` | Adyen session, Stripe PaymentIntent or Lyra transaction, when the PSP gives it |

| Status | What the component shows | What you do |
| --- | --- | --- |
| `AUTHORISED` | success message | show "payment received, confirmation in progress" and wait for the webhook |
| `PENDING` | pending message | same: the webhook gives the final result |
| `REFUSED` | error message and a **Retry** button | nothing: the customer can retry with the same session |
| `CANCELLED` | message and a **Retry** button; no message when the customer closes Google Pay, Apple Pay or PayPal, the form stays usable | nothing: a cancellation never goes to `onError` |

The message of the final status receives the focus, so that keyboard and screen reader users hear the result.

A partial payment (ANCV with a card) is never reported as completed: the form asks for the rest of the amount.

A refusal the customer can fix in the form itself (input error, card declined inside the Stripe or Lyra form) is shown by the PSP form and calls no callback: the customer corrects and pays again. Adyen reports a declined card as `REFUSED`.

## Messages

By default, the result and error messages are shown above the form, in the language of `locale`. You decide how far you take them:

| You want to | Use |
| --- | --- |
| change a text | `messages` |
| change the colours, font, radius | `appearance.variables`, or the `--pbs-*` CSS variables on `.pbs-dropin` |
| put the message under the form | `messagesPosition="bottom"` |
| draw your own message in the same place | React `renderMessage`, or Vue `#message` |
| show the message elsewhere in your page | `showMessages={false}` and `onMessage` |
| show nothing | `showMessages={false}` |

`renderMessage`, the Vue `#message` slot, and `onMessage` all receive a `PbsMessage`:

| Field | Content |
| --- | --- |
| `kind` | `success` or `error` |
| `text` | translated text, with your `messages` overrides |
| `status` | payment status, for a final result |
| `code` | error code, for a technical error |
| `retry` | present when a new attempt makes sense: call it to mount the form again with the same session |

```tsx
<PbsDropin
  session={session}
  renderMessage={message => (
    <MyAlert tone={message.kind}>
      {message.text}
      {message.retry && <MyButton onClick={message.retry}>Try again</MyButton>}
    </MyAlert>
  )}
/>
```

```vue
<template #message="{ kind, text, retry }">
  <MyAlert :tone="kind">
    {{ text }}
    <MyButton v-if="retry" @click="retry">Try again</MyButton>
  </MyAlert>
</template>
```

With `renderMessage` or `#message`, the package keeps the wrapper that carries `role="alert"` or `role="status"` and the focus on the final result: your content stays accessible. With `onMessage`, these are yours: give your message a live region. Without the package messages, offer the customer a way to retry, with `message.retry` or by changing the React `key` of the component (Vue: remount with a new `key`).

## Errors

`onError` receives `{ code, message, cause?, retryable }`:

- `message`: English description, for your developers;
- `cause`: raw text of the PSP when the error comes from it;
- `retryable`: `true` when a new attempt or a new session can succeed.

The customer always sees a translated message, never the technical text.

| Code | When | `retryable` | What you do |
| --- | --- | --- | --- |
| `INVALID_SESSION` | `clientSession` is not the expected JSON for its PSP, or a Lyra endpoint is not `https` | no | check that you pass the API response as is |
| `SESSION_EXPIRED` | session expired or already paid; sent once per mount | yes, with a new session | open a new session on the server, then change the `session` prop |
| `UNKNOWN_PSP` | `pspProvider` unknown to this version of the package | no | update the package |
| `SDK_NOT_INSTALLED` | the PSP code could not be loaded: package chunk, `js.stripe.com`, or the Lyra scripts (network, CSP) | no | check your CSP and the network |
| `MOUNT_FAILED` | the PSP form could not be mounted | yes | the customer can press **Retry** |
| `PAYMENT_ERROR` | technical error during the payment | yes | the customer can press **Retry** |
| `CONFIGURATION_ERROR` | a payment method of the store is misconfigured, or is not bundled in the package (see [Payment methods](#payment-methods)); it was hidden, the others stay available | no | **log it, never show it to the customer**, and ask your Septeo contact to fix the store |

## Payment methods

The Adyen form bundles the payment methods the platform uses: cards (Visa, Mastercard, Carte Bancaire, Amex…), Apple Pay, Google Pay, PayPal, Klarna, SEPA Direct Debit, ANCV, Pay by Bank, gift cards, French meal vouchers, Bancontact (card and mobile), Twint, Trustly, EPS, MB WAY, Multibanco, BLIK, Polish online banking, Swish, Vipps, Riverty, Amazon Pay and WeChat Pay. A method of the store outside this list is hidden and reported by `CONFIGURATION_ERROR`. Stripe and Lyra show the methods of their own form.

The whole form only loads on a domain declared for your account, and Google Pay and Apple Pay depend on it too (see [Server](#server-open-the-session)).

## Appearance

One prop drives the look of the form whatever the PSP of the session. It has two levels:

- `variables`: shared tokens, translated for Adyen, Stripe and Lyra, and applied to the package's own elements (loading text, banners, retry button, Stripe pay button);
- `adyen`, `stripe`, `lyra`: native settings of each PSP, applied after the tokens, to go further.

```tsx
<PbsDropin
  session={session}
  appearance={{
    variables: {
      colorPrimary: "#7c3aed",
      colorOnPrimary: "#ffffff",
      colorBackground: "#ffffff",
      colorText: "#2e1065",
      colorTextSecondary: "#6d28d9",
      colorDanger: "#be123c",
      colorSuccess: "#15803d",
      colorBorder: "#c4b5fd",
      fontFamily: "Georgia, serif",
      fontSizeBase: "15px",
      borderRadius: "14px",
    },
    adyen: { cssVariables: { "--adyen-sdk-spacer-070": "20px" } },
    stripe: { appearance: { theme: "flat" }, paymentElement: { layout: "accordion" } },
    lyra: { theme: "classic" },
  }}
/>
```

| Token | What it changes on screen | Adyen | Stripe | Lyra | Package |
| --- | --- | --- | --- | --- | --- |
| `colorPrimary` | brand colour: pay button, selected method, focus | pay button, focus, links | `colorPrimary` | pay button | pay button |
| `colorOnPrimary` | text on the pay button | pay button text | not adjustable | pay button text | pay button text |
| `colorBackground` | background of the form | payment method background | `colorBackground` | field background | form background |
| `colorText` | main text | labels, card fields | `colorText` | method names | text |
| `colorTextSecondary` | hints and placeholders | helper text, card placeholders | `colorTextSecondary` | not adjustable | loading text |
| `colorDanger` | error texts and borders | errors | `colorDanger` | errors | error banner |
| `colorSuccess` | success message | not adjustable | `colorSuccess` | not adjustable | success banner |
| `colorBorder` | borders of fields and methods | fields and methods | `.Input` and `.Tab` borders | fields and methods | not used |
| `fontFamily` | typeface | whole form, card fields | `fontFamily` | whole form, card fields | whole component |
| `fontSizeBase` | text size | body text, card fields | `fontSizeBase` | not adjustable | whole component |
| `borderRadius` | rounded corners | fields, methods, buttons | `borderRadius` | fields, methods, button | banners, buttons |

A token left out keeps the PSP's default look.

Native settings:

| Key | Content |
| --- | --- |
| `adyen.cssVariables` | any `--adyen-sdk-*` variable of the Adyen stylesheet |
| `adyen.cardStyles` | style of the secure card fields (`base`, `error`, `validated`, `placeholder`) |
| `adyen.translations` | Adyen texts, per locale, for example `{ "fr-FR": { payButton: "Régler" } }` |
| `adyen.dropin` | `openFirstPaymentMethod`, `openFirstStoredPaymentMethod`, `openPaymentMethod`, `instantPaymentTypes`, `showRadioButton`, `showStoredPaymentMethods` |
| `adyen.paymentMethodsConfiguration` | Adyen configuration per payment method (card holder name, brands, etc.) |
| `stripe.appearance` | Stripe Appearance API: `theme`, `variables`, `rules`, `labels` |
| `stripe.fonts` | web fonts for the Payment Element (`cssSrc` or `src`) |
| `stripe.paymentElement` | `layout`, `wallets`, `terms`, `business`, `paymentMethodOrder` |
| `lyra.theme` | `neon` (default) or `classic`; Lyra refuses its `material` theme with this form |
| `lyra.texts` | `kr-label-*` and `kr-placeholder-*` texts |

Good to know:

- Functions inside `appearance` are dropped: the payment callbacks stay those of the package, and `onPaymentCompleted` keeps working.
- The form is mounted again only when a value changes, not when the page passes a new object with the same values.
- Secure card fields live in PSP iframes: a web font only shows there if the PSP can load it (Stripe through `stripe.fonts`). Adyen and Lyra fall back to the next font of `fontFamily`.
- Lyra loads its theme once per page: keep the same `lyra.theme` on every form of a page.
- The package's own elements read `--pbs-*` CSS variables (`--pbs-color-primary`, `--pbs-radius`, …), which you can also set in your own stylesheet.
- Pay button text: `messages.payButton` changes it for Adyen (which adds the amount: "Régler 120,00 €") and for Stripe. Lyra writes its own button text.

### Dark mode

Pass other values when your site is dark; the form follows when the prop changes.

```tsx
const dark = useIsDarkMode(); // your own theme state
<PbsDropin
  session={session}
  appearance={{
    variables: dark
      ? { colorPrimary: "#d4af37", colorOnPrimary: "#111111", colorBackground: "#16161a", colorText: "#f5f1e8", colorTextSecondary: "#a8a29e", colorBorder: "#3f3f46" }
      : { colorPrimary: "#8a6d1f", colorOnPrimary: "#ffffff", colorBackground: "#fffdf8", colorText: "#1c1917", colorTextSecondary: "#78716c", colorBorder: "#e7e0d0" },
    stripe: { appearance: { theme: dark ? "night" : "stripe" } },
  }}
/>
```

### What you cannot change

Some parts belong to the PSP and stay out of reach, whatever the settings:

- the typeface inside the card number, expiry and security code fields with Adyen and Lyra (Stripe accepts a web font through `stripe.fonts`);
- the order and the layout of the payment methods, beyond opening one first (`adyen.dropin`) or the accordion layout (`stripe.paymentElement`);
- the PSP texts inside the form (for example "invalid card number"): each PSP has its own settings (`adyen.translations`, `stripe.appearance`, `lyra.texts`), not a shared list;
- the animations of the PSP form.

Your logo, reassurance badges and legal mentions go around the component, in your page.

## Language

The `locale` prop sets the language of the form and of the package texts. Use the `language-COUNTRY` form (`fr-FR`, `en-GB`, `de-DE`); `PBS_UI_LOCALES` lists the locales the package has texts for. `messages` applies to the language shown: change it with `locale` if you replace texts in several languages. The package has its texts in French, English, Spanish, German, Italian, Dutch and Portuguese; any other language falls back to English, and `messages` lets you replace any text.

Also send the same value as `shopperEnrichment.shopperLocale` when you open the session. Adyen takes the names of the payment methods from the session: with `fr-FR`, it shows "Carte bancaire" and "Prélèvement SEPA"; without it, "Cards" and "SEPA Direct Debit".

## Redirect return

Some payment methods (3-D Secure in redirect mode, Pay by Bank, PayPal…) send the customer to another page, then back to the `returnUrl` of the session. On that page, mount `PbsDropin` again with the **same** `session` prop: the component reads the parameters the PSP added to the URL, finishes the payment once, calls `onPaymentCompleted`, then removes those parameters so that a reload submits nothing again.

To get the session back on the return page, put your order reference in `returnUrl` (see [Server](#server-open-the-session)) and ask your server for the `{ clientSession, pspProvider }` it kept for that reference. Do not keep the session in the URL.

| PSP | Parameters added to the return URL |
| --- | --- |
| Adyen | `sessionId`, `redirectResult` |
| Stripe | `payment_intent`, `payment_intent_client_secret`, `redirect_status` |
| Lyra | none: 3-D Secure stays in the page |

The return to your page does not prove the payment: show "confirmation in progress" until the webhook arrives.

## Webhooks are the source of truth

`onPaymentCompleted` is for display only: the customer can close the page, lose the network or be redirected before it is called. Confirm the order only when your server receives the `AUTHORISATION` notification, then follow the payment with `AUTO_CAPTURE` or `CAPTURE`, `CAPTURE_FAILED`, `CANCELLATION`, `REFUND`… The events, their content and their signature are in the notification guide published next to the API documentation in the back office.

## Content Security Policy

With a strict CSP, the form stays empty if the PSP domains are not allowed. Domains seen when each form mounts, in test:

| PSP | Domains | Directives |
| --- | --- | --- |
| Adyen | `checkoutshopper-test.adyen.com`, `checkoutshopper-test.cdn.adyen.com`, `checkoutanalytics-test.adyen.com` | `script-src`, `frame-src`, `connect-src`, `img-src`, `style-src` |
| Stripe | `js.stripe.com`, `api.stripe.com`, `merchant-ui-api.stripe.com`, `r.stripe.com`, `m.stripe.com`, `m.stripe.network`, `b.stripecdn.com`, `hcaptcha.com`, `*.hcaptcha.com` | `script-src`, `frame-src`, `connect-src`, `img-src`, `style-src`, `font-src` |
| Lyra | `static.lyra.com` (or the static domain of your Lyra platform) | `script-src`, `frame-src`, `connect-src`, `img-src`, `style-src`, `font-src` |

- In production, Adyen uses the same names with `live` instead of `test` (`checkoutshopper-live.adyen.com`…).
- Google Pay needs `pay.google.com`, Apple Pay `applepay.cdn-apple.com`.
- 3-D Secure opens the page of the customer's bank in an iframe, on a domain that depends on the bank: `frame-src` must allow `https:`.
- The PSPs can add domains: check their lists before going live, for example [Stripe](https://docs.stripe.com/security/guide) and [Adyen](https://docs.adyen.com/online-payments/web-best-practices/).

## Test Stripe and Lyra before the API opens them

While the API only opens Adyen sessions, you can test the Stripe and Lyra forms with **your own test accounts**. Your server builds the session itself, in the format the component reads, and passes it to `PbsDropin` exactly like an API session. This is for your tests only: in production, sessions always come from the Septeo Payments API.

### Stripe

Server, with your Stripe **test** keys (`sk_test_…`, `pk_test_…`):

```js
const res = await fetch("https://api.stripe.com/v1/payment_intents", {
  method: "POST",
  headers: { Authorization: `Bearer ${process.env.STRIPE_TEST_SECRET_KEY}` },
  body: new URLSearchParams({ amount: "500", currency: "eur", "automatic_payment_methods[enabled]": "true" }),
});
const paymentIntent = await res.json();

const session = {
  pspProvider: "stripe",
  clientSession: JSON.stringify({
    publishableKey: process.env.STRIPE_TEST_PUBLISHABLE_KEY,
    clientSecret: paymentIntent.client_secret,
    returnUrl: "https://pms.example.com/payment/return",
    // stripeAccount: "acct_…", only for a connected account
  }),
};
```

Test cards: `4242 4242 4242 4242` (accepted), `4000 0000 0000 0002` (refused), `4000 0027 6000 3184` (3-D Secure), any future date, any CVC. Full list: [Stripe testing](https://docs.stripe.com/testing).

### Lyra

Server, with your Lyra **test** shop, or the public demo shop of the [Lyra quick start](https://docs.lyra.com/en/rest/V4.0/javascript/guide/start.html) (shop id, test password and test public key are given there):

```js
const res = await fetch("https://api.lyra.com/api-payment/V4/Charge/CreatePayment", {
  method: "POST",
  headers: {
    Authorization: `Basic ${Buffer.from(`${LYRA_SHOP_ID}:${LYRA_TEST_PASSWORD}`).toString("base64")}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ amount: 500, currency: "EUR", orderId: `test-${Date.now()}` }),
});
const { answer } = await res.json();

const session = {
  pspProvider: "lyra",
  clientSession: JSON.stringify({
    endpoint: "https://static.lyra.com", // static files domain of your Lyra platform
    publicKey: LYRA_TEST_PUBLIC_KEY, // "<shop id>:testpublickey_…"
    formToken: answer.formToken,
  }),
};
```

A form token is used for one payment: create a new one for each test. Test cards: [Lyra test cards](https://docs.lyra.com/en/rest/V4.0/api/kb/test_cards.html).

### Adyen

Adyen sessions come from the API sandbox. Test cards: [Adyen test card numbers](https://docs.adyen.com/development-resources/test-cards-and-credentials/test-card-numbers).

## Next.js

The package starts with a `"use client"` directive, without configuration. A Server Component can render `PbsDropin` only without callbacks, because functions do not cross the server boundary: to pass `onPaymentCompleted` or `onError`, render it from a Client Component, as in the [page example](#page-the-component). Import `pbs-dropin/styles` once, for example in your root layout. The form only mounts in the browser; on the server, the component renders its loading state.

## Jest

The package ships a CommonJS build: Jest renders the component with its default configuration. The Adyen form imports the Adyen stylesheet, so as soon as a test waits for the form to mount, or imports `pbs-dropin/styles`, map CSS files to an empty module:

```js
// jest.config.js
module.exports = {
  testEnvironment: "jsdom",
  moduleNameMapper: { "\\.css$": "<rootDir>/test/empty-module.js" },
};
```

`test/empty-module.js` contains `module.exports = {};`.

The form mounts asynchronously: React may print `act(...)` warnings in tests that do not wait for it. They are harmless; wait for `onReady` or use `waitFor` to avoid them.

## Lifecycle

- The form is mounted again when `session`, `locale`, `debug` or a value of `appearance` changes.
- To start over with a new session, change the `session` prop. To force a fresh form with the same session, change the React `key` of the component.
- After a refusal or a cancellation, the **Retry** button mounts the form again with the same session.
- When the component is removed, it removes the PSP form it created and nothing else.

## Supported browsers

Current versions of Chrome, Edge, Firefox and Safari (Safari 16.2 or later), on desktop and mobile, within the limits of each PSP SDK.

## Migration from 1.2.0

1.2.1 aligns the Vue `#message` slot with this README: the slot props are the `PbsMessage` fields (`kind`, `text`, `status`, `code`, `retry`). Published `1.2.0` wrapped them as `{ message }`. Replace `#message="{ message }"` with `#message="{ kind, text, retry }"` or `#message="message"`.

## Migration from 1.1.0

1.2.0 is non-breaking for React: keep `import { PbsDropin } from "pbs-dropin"` or switch to `pbs-dropin/react`. New Vue apps use `pbs-dropin/vue`. See the [CHANGELOG](./CHANGELOG.md).

## Migration from 1.0.0

1.1.0 keeps the 1.0.0 API: no code change is required in JavaScript. Behaviour changes and deprecations are listed in the [CHANGELOG](./CHANGELOG.md). In short:

- TypeScript: `PbsDropinError` gains the required field `retryable`, and `PbsErrorCode` gains `SESSION_EXPIRED` and `CONFIGURATION_ERROR`. Code that builds a `PbsDropinError` by hand (test mocks) or switches exhaustively on the codes must be adapted;
- install `pbs-dropin` alone: `@adyen/adyen-web` is no longer a peer dependency, you can remove it from your `package.json`;
- the stylesheet is no longer imported by the JavaScript: keep `import "pbs-dropin/styles"`, which the 1.0.0 README already asked for;
- `REFUSED` and `CANCELLED` now show an error message with a **Retry** button instead of a neutral message, and also call the new `onPaymentFailed`;
- `parseAdyenClientSession`, `mapAdyenResultCode` and the types `AdyenClientSession`, `AdyenEnvironment`, `AdyenGooglePayConfig` are deprecated and will be removed in 2.0.0: the component reads the session itself and gives a PSP-neutral status.

## Migration from 0.x

Breaking change, published as 1.0.0.

**Removed props:** `accessToken`, `apiBaseUrl`, `createSessionKey`, `onSessionCreated`, `onSessionCancelled`, `onPaymentFailed` (back in 1.1.0, see above), `publicStoreId`, `amount`, `currency`, `reference`, `returnUrl`, `shopperCountryCode`, `captureMode`, `captureDelayHours`, `preAuth`, `moto`, tokenization fields, `lineItems`, `adyenClientKey`, `adyenEnvironment`, `adyenTranslations`.

**Removed export:** `toCreateSessionRequest` (and other session-request helpers).

**New:** pass `session={{ clientSession, pspProvider }}` from your server. Create the session with the access token on the server only.

## Flow

```mermaid
flowchart LR
  server[Integrator server]
  api[POST /api/public/v1/sessions]
  front[Integrator page]
  dropin[PbsDropin]
  psp[Adyen, Stripe or Lyra form]
  server -->|access token| api
  api -->|clientSession, pspProvider| server
  server -->|session prop| front
  front --> dropin
  dropin -->|pspProvider| psp
```

## Development

```bash
npm install
npm run session:sandbox  # writes dev/sandbox-session.json (sandbox Adyen session)
npm run dev              # React playground (port 5174): paste a session or load the sandbox file
npm test
npm run type-check
npm run build
npm run test:consumers   # Vite, Next.js, Jest (React) and Vue Vite consumers
```
