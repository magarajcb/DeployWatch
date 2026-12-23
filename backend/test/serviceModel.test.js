import { describe, expect, it } from "vitest";
import Service from "../src/models/Service.js";

describe("Service model", () => {
  it("defaults a new service to a 10-second interval and unknown status", () => {
    const service = new Service({ name: "Example", url: "https://example.com" });

    expect(service.intervalSeconds).toBe(10);
    expect(service.currentStatus).toBe("unknown");
    expect(service.isActive).toBe(true);
  });

  it("rejects an interval below five seconds", async () => {
    const service = new Service({
      name: "Example",
      url: "https://example.com",
      intervalSeconds: 4,
    });

    await expect(service.validate()).rejects.toMatchObject({
      errors: { intervalSeconds: expect.anything() },
    });
  });
});
