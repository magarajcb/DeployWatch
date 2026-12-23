import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/models/Deployment.js", () => ({
  default: { findOne: vi.fn() },
}));
vi.mock("../src/models/HealthCheck.js", () => ({
  default: { create: vi.fn(), find: vi.fn() },
}));
vi.mock("../src/models/Incident.js", () => ({
  default: { create: vi.fn(), findOne: vi.fn() },
}));
vi.mock("../src/models/Service.js", () => ({
  default: { find: vi.fn(), findByIdAndUpdate: vi.fn() },
}));

import Deployment from "../src/models/Deployment.js";
import HealthCheck from "../src/models/HealthCheck.js";
import Incident from "../src/models/Incident.js";
import Service from "../src/models/Service.js";
import { runMonitoringCycle } from "../src/workers/monitorWorker.js";

function service(id) {
  return {
    _id: id,
    name: "Payments API",
    url: "https://example.com/health",
    intervalSeconds: 5,
  };
}

describe("monitor worker", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    HealthCheck.create.mockResolvedValue({});
    Service.findByIdAndUpdate.mockResolvedValue({});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("records a failed check and opens an incident after three failures", async () => {
    const item = service("worker-failure-threshold");
    const deployment = { _id: "deployment-1", version: "v1.0.1" };
    Service.find.mockResolvedValue([item]);
    Incident.findOne.mockResolvedValue(null);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("timed out")));

    const sort = vi.fn().mockReturnValue({
      limit: vi.fn().mockResolvedValue([
        { status: "down" },
        { status: "down" },
        { status: "down" },
      ]),
    });
    HealthCheck.find.mockReturnValue({ sort });
    const deploymentSort = vi.fn().mockResolvedValue(deployment);
    Deployment.findOne.mockReturnValue({ sort: deploymentSort });

    await runMonitoringCycle();

    expect(HealthCheck.create).toHaveBeenCalledWith(
      expect.objectContaining({
        service: item._id,
        status: "down",
        statusCode: null,
        error: "timed out",
      }),
    );
    expect(Service.findByIdAndUpdate).toHaveBeenCalledWith(item._id, {
      currentStatus: "down",
    });
    expect(sort).toHaveBeenCalledWith({ createdAt: -1, _id: -1 });
    expect(Incident.create).toHaveBeenCalledWith(
      expect.objectContaining({
        service: item._id,
        status: "open",
        suspectDeployment: deployment._id,
        startedAt: expect.any(Date),
      }),
    );
  });

  it("waits when fewer than three recent checks have failed", async () => {
    const item = service("worker-two-failures");
    Service.find.mockResolvedValue([item]);
    Incident.findOne.mockResolvedValue(null);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 503 }));
    HealthCheck.find.mockReturnValue({
      sort: vi.fn().mockReturnValue({
        limit: vi.fn().mockResolvedValue([{ status: "down" }, { status: "down" }]),
      }),
    });

    await runMonitoringCycle();

    expect(HealthCheck.create).toHaveBeenCalledWith(
      expect.objectContaining({ status: "down", statusCode: 503, error: "HTTP 503" }),
    );
    expect(Incident.create).not.toHaveBeenCalled();
  });

  it("resolves an open incident when the service recovers", async () => {
    const item = service("worker-recovery");
    const openIncident = { status: "open", save: vi.fn().mockResolvedValue({}) };
    Service.find.mockResolvedValue([item]);
    Incident.findOne.mockResolvedValue(openIncident);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, status: 200 }));

    await runMonitoringCycle();

    expect(HealthCheck.create).toHaveBeenCalledWith(
      expect.objectContaining({ status: "up", statusCode: 200, error: null }),
    );
    expect(openIncident.status).toBe("resolved");
    expect(openIncident.resolvedAt).toBeInstanceOf(Date);
    expect(openIncident.save).toHaveBeenCalledOnce();
    expect(Incident.create).not.toHaveBeenCalled();
  });
});
