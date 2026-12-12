import test from "node:test";
import assert from "node:assert/strict";
import { sniffImage } from "../lib/bespoke/file-sniff.ts";
import { ideaOrImageError } from "../lib/bespoke/schema.ts";

const bytes = (...ns) => new Uint8Array(ns);

test("file sniff trusts magic bytes, not the name the browser sent", () => {
  assert.deepEqual(sniffImage(bytes(0xff, 0xd8, 0xff, 0, 0, 0, 0, 0, 0, 0, 0, 0)), { mime: "image/jpeg", ext: "jpg" });
  assert.deepEqual(
    sniffImage(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0)),
    { mime: "image/png", ext: "png" },
  );
  const webp = bytes(...new TextEncoder().encode("RIFF....WEBP"));
  assert.equal(sniffImage(webp)?.ext, "webp");
  assert.equal(sniffImage(bytes(...new TextEncoder().encode("<html>......"))), null);
  assert.equal(sniffImage(bytes(0xff, 0xd8)), null);
  assert.equal(sniffImage(new Uint8Array(0)), null);
});

test("a request needs a description or an image, and a short description is refused", () => {
  assert.equal(ideaOrImageError("", 0), "ideaOrImage");
  assert.equal(ideaOrImageError("   ", 0), "ideaOrImage");
  assert.equal(ideaOrImageError("kısa", 0), "ideaShort");
  assert.equal(ideaOrImageError("kısa", 1), null);
  assert.equal(ideaOrImageError("Yüzük için bir elmas istiyorum.", 0), null);
});
