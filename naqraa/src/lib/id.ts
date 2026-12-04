/** ID acak yang aman di browser & server (crypto.randomUUID tersedia di keduanya). */
export function randomId(): string {
  return globalThis.crypto.randomUUID();
}
