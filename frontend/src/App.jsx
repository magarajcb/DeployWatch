import { useCallback, useEffect, useState } from "react";
import "./App.css";

const API = (import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api")
  .replace(/\/+$/, "");

async function readJson(response) {
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.message || `Request failed (${response.status})`);
  }
  return result;
}

function friendlyError(error) {
  if (error instanceof TypeError) {
    return "Could not connect to the backend. Check that it is running on port 5000.";
  }
  return error.message || "Something went wrong. Please try again.";
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown" : date.toLocaleString();
}

export default function App() {
  const [services, setServices] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [deployments, setDeployments] = useState([]);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [selectedService, setSelectedService] = useState("");
  const [version, setVersion] = useState("");
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const responses = await Promise.all([
        fetch(`${API}/services`),
        fetch(`${API}/incidents`),
        fetch(`${API}/deployments`),
      ]);
      const [servicesData, incidentsData, deploymentsData] = await Promise.all(
        responses.map(readJson),
      );

      setServices(Array.isArray(servicesData.data) ? servicesData.data : []);
      setIncidents(Array.isArray(incidentsData.data) ? incidentsData.data : []);
      setDeployments(
        Array.isArray(deploymentsData.data) ? deploymentsData.data : [],
      );
      setMessage((current) => (current?.kind === "error" ? null : current));
    } catch (error) {
      setMessage({ kind: "error", text: friendlyError(error) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initialLoad = setTimeout(() => void loadData(), 0);
    const timer = setInterval(() => void loadData(), 5000);
    return () => {
      clearTimeout(initialLoad);
      clearInterval(timer);
    };
  }, [loadData]);

  async function addService(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await fetch(`${API}/services`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), url: url.trim() }),
      });
      await readJson(response);
      setName("");
      setUrl("");
      setMessage({ kind: "success", text: "Service added successfully." });
      await loadData();
    } catch (error) {
      setMessage({ kind: "error", text: friendlyError(error) });
    } finally {
      setSaving(false);
    }
  }

  async function addDeployment(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await fetch(`${API}/deployments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ service: selectedService, version: version.trim() }),
      });
      await readJson(response);
      setVersion("");
      setMessage({ kind: "success", text: "Deployment recorded successfully." });
      await loadData();
    } catch (error) {
      setMessage({ kind: "error", text: friendlyError(error) });
    } finally {
      setSaving(false);
    }
  }

  const healthyCount = services.filter(
    (service) => service.currentStatus === "up",
  ).length;
  const downCount = services.filter(
    (service) => service.currentStatus === "down",
  ).length;
  const openIncidentCount = incidents.filter(
    (incident) => incident.status === "open",
  ).length;

  return (
    <main className="container">
      <header className="page-header">
        <p className="eyebrow">SERVICE RELIABILITY</p>
        <h1>DeployWatch</h1>
        <p className="subtitle">
          Monitor service health, track deployments, and review incidents.
        </p>
      </header>

      {message && (
        <p className={`message ${message.kind}`} role="status" aria-live="polite">
          {message.text}
        </p>
      )}

      <section className="stats" aria-label="Service summary">
        <article className="stat-card">
          <span className="stat-label">Total services</span>
          <strong>{services.length}</strong>
        </article>
        <article className="stat-card">
          <span className="stat-label">Healthy</span>
          <strong>{healthyCount}</strong>
        </article>
        <article className="stat-card">
          <span className="stat-label">Down</span>
          <strong>{downCount}</strong>
        </article>
        <article className="stat-card">
          <span className="stat-label">Open incidents</span>
          <strong>{openIncidentCount}</strong>
        </article>
      </section>

      <section className="panel" aria-labelledby="add-service-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">MONITORING</p>
            <h2 id="add-service-heading">Add a service</h2>
          </div>
          <p className="section-note">The health endpoint is checked automatically.</p>
        </div>
        <form onSubmit={addService}>
          <label className="sr-only" htmlFor="service-name">Service name</label>
          <input
            id="service-name"
            autoComplete="off"
            placeholder="Service name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={100}
            required
          />
          <label className="sr-only" htmlFor="service-url">Health check URL</label>
          <input
            id="service-url"
            type="url"
            placeholder="https://example.com/health"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            maxLength={2048}
            required
          />
          <button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Add service"}
          </button>
        </form>
      </section>

      <section className="panel" aria-labelledby="services-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">LIVE STATUS</p>
            <h2 id="services-heading">Monitored services</h2>
          </div>
          <p className="section-note">Refreshes every 5 seconds</p>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Service</th>
                <th scope="col">Health URL</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {services.map((service) => (
                <tr key={service._id}>
                  <td className="service-name">{service.name}</td>
                  <td>
                    <a href={service.url} target="_blank" rel="noreferrer">
                      {service.url}
                    </a>
                  </td>
                  <td>
                    <span className={`status ${service.currentStatus}`}>
                      {service.currentStatus || "unknown"}
                    </span>
                  </td>
                </tr>
              ))}
              {!loading && services.length === 0 && (
                <tr>
                  <td className="empty-state" colSpan="3">
                    No services yet. Add a health URL above to start monitoring.
                  </td>
                </tr>
              )}
              {loading && services.length === 0 && (
                <tr>
                  <td className="empty-state" colSpan="3">Loading services…</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel" aria-labelledby="deployment-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">CHANGE HISTORY</p>
            <h2 id="deployment-heading">Record a deployment</h2>
          </div>
          <p className="section-note">Deployment timing is used for incident correlation.</p>
        </div>
        <form onSubmit={addDeployment}>
          <label className="sr-only" htmlFor="deployment-service">Service</label>
          <select
            id="deployment-service"
            value={selectedService}
            onChange={(event) => setSelectedService(event.target.value)}
            required
          >
            <option value="">Select a service</option>
            {services.map((service) => (
              <option key={service._id} value={service._id}>{service.name}</option>
            ))}
          </select>
          <label className="sr-only" htmlFor="deployment-version">Deployment version</label>
          <input
            id="deployment-version"
            placeholder="Version (e.g. v1.0.1)"
            value={version}
            onChange={(event) => setVersion(event.target.value)}
            maxLength={100}
            required
          />
          <button type="submit" disabled={saving || services.length === 0}>
            {saving ? "Saving…" : "Record deployment"}
          </button>
        </form>
      </section>

      <section className="panel" aria-labelledby="incidents-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">RECOVERY TIMELINE</p>
            <h2 id="incidents-heading">Incidents</h2>
          </div>
        </div>
        {incidents.length === 0 ? (
          <p className="empty-state">No incidents recorded.</p>
        ) : (
          <div className="record-list">
            {incidents.map((incident) => (
              <article className="record" key={incident._id}>
                <div className="record-title">
                  <strong>{incident.service?.name || "Unknown service"}</strong>
                  <span className={`status ${incident.status}`}>{incident.status}</span>
                </div>
                <p>Started {formatDate(incident.startedAt)}</p>
                {incident.resolvedAt && <p>Resolved {formatDate(incident.resolvedAt)}</p>}
                {incident.suspectDeployment && (
                  <p>
                    Recent deployment: {incident.suspectDeployment.version}
                    <span className="muted"> (possible correlation)</span>
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="panel" aria-labelledby="deployments-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">RELEASE HISTORY</p>
            <h2 id="deployments-heading">Deployments</h2>
          </div>
        </div>
        {deployments.length === 0 ? (
          <p className="empty-state">No deployments recorded.</p>
        ) : (
          <div className="record-list">
            {deployments.map((deployment) => (
              <article className="record" key={deployment._id}>
                <div className="record-title">
                  <strong>{deployment.service?.name || "Unknown service"}</strong>
                  <span className="version">{deployment.version}</span>
                </div>
                <p>Deployed {formatDate(deployment.deployedAt)}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
