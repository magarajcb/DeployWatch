import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

vi.mock("../src/models/Service.js", () => ({
  default: { create: vi.fn(), find: vi.fn() },
}));

import app from "../src/app.js";
import Service from "../src/models/Service.js";

describe("service API", () => {
  beforeEach(() => vi.clearAllMocks());

  it("serves health and allows the local Vite origin through CORS", async () => {
    const health = await request(app).get("/api/health");
    expect(health.status).toBe(200);
    expect(health.body.success).toBe(true);

    const preflight = await request(app)
      .options("/api/services")
      .set("Origin", "http://localhost:5173")
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "content-type");

    expect(preflight.status).toBe(204);
    expect(preflight.headers["access-control-allow-origin"]).toBe(
      "http://localhost:5173",
    );
  });

  it.each(["http://example.com/health", "https://example.com/health"])(
    "registers a valid service at %s",
    async (healthUrl) => {
      const saved = {
        _id: "service-1",
        name: "Example API",
        url: healthUrl,
        intervalSeconds: 10,
      };
      Service.create.mockResolvedValue(saved);

      const response = await request(app).post("/api/services").send({
        name: " Example API ",
        url: healthUrl,
      });

      expect(response.status).toBe(201);
      expect(response.body.data).toEqual(saved);
      expect(Service.create).toHaveBeenCalledWith({
        name: "Example API",
        url: healthUrl,
      });
    },
  );

  it.each([
    [{ url: "https://example.com" }, "Service name is required"],
    [{ name: "Bad URL", url: "not a URL" }, "Enter a valid URL"],
    [{ name: "FTP", url: "ftp://example.com" }, "URL must use HTTP or HTTPS"],
    [
      { name: "Fast", url: "https://example.com", intervalSeconds: 4 },
      "Too small",
    ],
  ])("rejects invalid service input %#", async (body, expectedMessage) => {
    const response = await request(app).post("/api/services").send(body);

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toContain(expectedMessage);
    expect(Service.create).not.toHaveBeenCalled();
  });

  it("returns a JSON error for malformed request JSON", async () => {
    const response = await request(app)
      .post("/api/services")
      .set("Content-Type", "application/json")
      .send("{");

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Request body must contain valid JSON");
  });

  it("lists services", async () => {
    const rows = [{ _id: "service-1", name: "Example API" }];
    Service.find.mockReturnValue({ sort: vi.fn().mockResolvedValue(rows) });

    const response = await request(app).get("/api/services");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ success: true, count: 1, data: rows });
  });
});
