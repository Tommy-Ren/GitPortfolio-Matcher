import { describe, expect, it } from "vitest";
import { hashText } from "../src/shared/utils/hash.js";

describe("hashText", () => {
  it("returns stable hashes", () => {
    expect(hashText("hello")).toBe(hashText("hello"));
  });
});
