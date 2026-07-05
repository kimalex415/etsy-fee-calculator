# Etsy Fee Calculator

Static, client-side Etsy seller fee/profit/margin calculator with a reverse price-solver mode.

## Run locally

npx serve .

## Test

npm install
npm test

## Deploy

vercel --prod

Set `data-domain` in `index.html`'s analytics script tag to the production domain before deploying, and swap `AFFILIATE_URL` in `app.js` once an affiliate program is approved.
