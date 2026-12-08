import { describe, expect, it } from "vitest";
import { createFacebookTokenCipher } from "./facebook-token-crypto";

describe("Facebook token encryption", () => {
  it("round-trips an access token without storing its readable value", async () => {
    const cipher = createFacebookTokenCipher("test-encryption-key-for-facebook-tokens");
    const token = "example-page-access-token";
    const encrypted = await cipher.encrypt(token);

    expect(encrypted.startsWith("enc:v1:")).toBe(true);
    expect(encrypted).not.toContain(token);
    await expect(cipher.decrypt(encrypted)).resolves.toBe(token);
  });

  it("rejects plaintext and tampered encrypted values", async () => {
    const cipher = createFacebookTokenCipher("test-encryption-key-for-facebook-tokens");
    const encrypted = await cipher.encrypt("example-page-access-token");
    const tampered = `${encrypted.slice(0, -1)}${encrypted.endsWith("A") ? "B" : "A"}`;

    await expect(cipher.decrypt("plaintext-token")).rejects.toThrow("not encrypted");
    await expect(cipher.decrypt(tampered)).rejects.toThrow();
  });
});