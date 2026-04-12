import { generateJoinCode } from "@/services/session";

describe("Session code security", () => {
  it("generates uppercase non-ambiguous codes", () => {
    const code = generateJoinCode();
    expect(code).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/);
  });

  it("should not generate duplicate format violations over many samples", () => {
    for (let i = 0; i < 200; i++) {
      const code = generateJoinCode();
      expect(code).toHaveLength(6);
      expect(code).toMatch(/^[A-Z0-9]+$/);
      expect(code).not.toMatch(/[IO01]/);
    }
  });

  it.todo("rejects brute-force attempts with rate-limiting at API edge");
  it.todo("returns invalid or expired session code message for unknown code on backend endpoints");
});
