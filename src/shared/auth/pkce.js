// pkce.js — the pure parts of authorization code with PKCE (S256). `cryptoImpl` is WebCrypto.
export function base64Url(bytes) {
  let binary = "";
  for (const b of new Uint8Array(bytes)) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// 32 random bytes give a 43-character verifier, the shortest RFC 7636 allows.
export function randomToken(cryptoImpl, bytes = 32) {
  return base64Url(cryptoImpl.getRandomValues(new Uint8Array(bytes)));
}

export async function challengeFor(verifier, cryptoImpl) {
  return base64Url(await cryptoImpl.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
}
