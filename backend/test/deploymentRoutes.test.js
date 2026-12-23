import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

vi.mock("../src/models/Deployment.js", () => ({
  default: { create: vi.fn(), find: vi.fn() },
}));
vi.mock("../src/models/Service.js", () => ({
  default: { findById: vi.fn() },
}));

import app from "../src/app.js";
import Deployment from "../src/models/Deployment.js";
import Service from "../src/models/Service.js";

const serviceId = "64b000000000000000000001";

describe("deployment API", () => {
  beforeEach(() => vi.clearAllMocks());

  it("validates the service and version before saving", async () => {
    const response = await request(app).post("/api/deployments").send({
      service: "not-an-id",
      version: " ",
    });

    expect(response.status).toBe(400);
    expect(Deployment.create).not.toHaveBeenCalled();
    expect(Service.findById).not.toHaveBeenCalled();
  });

  it("returns not found when the service does not exist", async () => {
    Service.findById.mockResolvedValue(null);

    const response = await request(app).post("/api/deployments").send({
      service: serviceId,
      version: "v1.0.1",
    });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Service not found");
    expect(Deployment.create).not.toHaveBeenCalled();
  });

  it("records a deployment for an existing service", async () => {
    const deployment = { _id: "deployment-1", service: serviceId, version: "v1.0.1" };
    Service.findById.mockResolvedValue({ _id: serviceId });
    Deployment.create.mockResolvedValue(deployment);

    const response = await request(app).post("/api/deployments").send({
      service: serviceId,
      version: " v1.0.1 ",
    });

    expect(response.status).toBe(201);
    expect(response.body.data).toEqual(deployment);
    expect(Deployment.create).toHaveBeenCalledWith({
      service: serviceId,
      version: "v1.0.1",
      deployedAt: expect.any(Date),
    });
  });

  it("lists deployments with service names", async () => {
    const rows = [{ _id: "deployment-1", version: "v1.0.1" }];
    const sort = vi.fn().mockResolvedValue(rows);
    const populate = vi.fn().mockReturnValue({ sort });
    Deployment.find.mockReturnValue({ populate });

    const response = await request(app).get("/api/deployments");

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(rows);
    expect(populate).toHaveBeenCalledWith("service", "name");
    expect(sort).toHaveBeenCalledWith({ deployedAt: -1 });
  });
});
