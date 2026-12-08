const TOKEN_PREFIX = "enc:v1:";
const encoder = new TextEncoder();

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  return Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
}

/** Creates an AES-GCM cipher; the secret itself is only read by server handlers. */
export function createFacebookTokenCipher(secret: string) {
  const keyPromise = crypto.subtle
    .digest("SHA-256", encoder.encode(secret))
    .then((material) =>
      crypto.subtle.importKey("raw", material, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]),
    );

  return {
    async encrypt(token: string): Promise<string> {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const encrypted = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        await keyPromise,
        encoder.encode(token),
      );
      return `${TOKEN_PREFIX}${toBase64(iv)}:${toBase64(new Uint8Array(encrypted))}`;
    },
    async decrypt(value: string): Promise<string> {
      if (!value.startsWith(TOKEN_PREFIX)) {
        throw new Error("Facebook token is not encrypted; reconnect the account.");
      }
      const [ivValue, encryptedValue] = value.slice(TOKEN_PREFIX.length).split(":");
      if (!ivValue || !encryptedValue) throw new Error("Facebook token could not be read.");
      const plaintext = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: fromBase64(ivValue) },
        await keyPromise,
        fromBase64(encryptedValue),
      );
      return new TextDecoder().decode(plaintext);
    },
  };
}

function getFacebookTokenCipher() {
  const secret = process.env["FACEBOOK_TOKEN_ENCRYPTION_KEY"];
  if (!secret) throw new Error("Facebook token encryption is not configured.");
  return createFacebookTokenCipher(secret);
}

export async function encryptFacebookToken(token: string): Promise<string> {
  return getFacebookTokenCipher().encrypt(token);
}

export async function decryptFacebookToken(token: string): Promise<string> {
  return getFacebookTokenCipher().decrypt(token);
}