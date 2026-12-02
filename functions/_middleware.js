import { reviewTerrabambu } from './lib/terrabambu-review.js';

export function onRequest(context) {
  const url = new URL(context.request.url);
  if (/^\/(?:proposals|es\/propuestas)\/terrabambu(?:\/|$)/.test(url.pathname)) {
    return reviewTerrabambu(context, url);
  }
  return context.next();
}
