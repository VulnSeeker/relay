import { describe, it, expect } from "vitest";
import { assertTransition } from "./state-machine.js";
describe("state machine", () => {
  it("allows active -> fulfilled", () => expect(() => assertTransition("ACTIVE","FULFILLED")).not.toThrow());
  it("blocks fulfilled -> active", () => expect(() => assertTransition("FULFILLED","ACTIVE")).toThrow());
  it("blocks dismissed -> anything", () => expect(() => assertTransition("DISMISSED","ACTIVE")).toThrow());
});
