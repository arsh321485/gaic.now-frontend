// Browser shim for crypto.randomBytes(n).toString('hex').
export default {
  randomBytes(n) {
    const a = new Uint8Array(n);
    globalThis.crypto.getRandomValues(a);
    return { toString: () => [...a].map((b) => b.toString(16).padStart(2, '0')).join('') };
  },
};
