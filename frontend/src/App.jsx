
import { useEffect, useState } from "react";
import "./App.css";

const API = "http://localhost:5000/api";

export default function App() {
  const [services, setServices] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [deployments, setDeployments] = useState([]);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [selectedService, setSelectedService] = useState("");
  const [version, setVersion] = useState("");
  const [message, setMessage] = useState("");

  async function loadData() {
    try {
      const [s, i, d] = await Promise.all([
        fetch(`${API}/services`),
        fetch(`${API}/incidents`),
        fetch(`${API}/deployments`),
      ]);

      if (!s.ok || !i.ok || !d.ok) {
        throw new Error("Failed to load dashboard data");
      }

      const [servicesData, incidentsData, deploymentsData] =
        await Promise.all([s.json(), i.json(), d.json()]);

      setServices(servicesData.data || []);
      setIncidents(incidentsData.data || []);
      setDeployments(deploymentsData.data || []);
    } catch (error) {
      setMessage(error.message);
    }
  }

  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, 5000);
    return () => clearInterval(timer);
  }, []);

  async function addService(e) {
    e.preventDefault();
    try {
      const response = await fetch(`${API}/services`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          url,
          intervalSeconds: 10,
        }),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Could not add service");
      }

      setName("");
      setUrl("");
      setMessage("Service added successfully");
      await loadData();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function addDeployment(e) {
    e.preventDefault();
    try {
      const response = await fetch(`${API}/deployments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service: selectedService,
          version,
        }),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Could not add deployment");
      }

      setVersion("");
      setMessage("Deployment recorded successfully");
      await loadData();
    } catch (error) {
      setMessage(error.message);
    }
  }

  const up = services.filter((s) => s.currentStatus === "up").length;
  const down = services.filter((s) => s.currentStatus === "down").length;
  const open = incidents.filter((i) => i.status === "open").length;

  return (
    <main className="container">
      <header>
        <h1>DeployWatch</h1>
        <p>Service monitoring and deployment incident tracking</p>
      </header>

      {message && <p className="message">{message}</p>}

      <section className="stats">
        <article><h2>{services.length}</h2><p>Total Services</p></article>
        <article><h2>{up}</h2><p>Healthy</p></article>
        <article><h2>{down}</h2><p>Down</p></article>
        <article><h2>{open}</h2><p>Open Incidents</p></article>
      </section>

      <section className="panel">
        <h2>Add Service</h2>
        <form onSubmit={addService}>
          <input
            placeholder="Service name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <input
            type="url"
            placeholder="https://example.com/health"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
          />
          <button type="submit">Add Service</button>
        </form>
      </section>

      <section className="panel">
        <h2>Monitored Services</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Name</th><th>URL</th><th>Status</th></tr>
            </thead>
            <tbody>
              {services.map((service) => (
                <tr key={service._id}>
                  <td>{service.name}</td>
                  <td>{service.url}</td>
                  <td>
                    <span className={`status ${service.currentStatus}`}>
                      {service.currentStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2>Record Deployment</h2>
        <form onSubmit={addDeployment}>
          <select
            value={selectedService}
            onChange={(e) => setSelectedService(e.target.value)}
            required
          >
            <option value="">Select a service</option>
            {services.map((service) => (
              <option key={service._id} value={service._id}>
                {service.name}
              </option>
            ))}
          </select>
          <input
            placeholder="Version (e.g. v1.0.1)"
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            required
          />
          <button type="submit">Record Deployment</button>
        </form>
      </section>

      <section className="panel">
        <h2>Incidents</h2>
        {incidents.length === 0 && <p>No incidents recorded.</p>}
        {incidents.map((incident) => (
          <div className="item" key={incident._id}>
            <strong>{incident.service?.name || "Unknown service"}</strong>
            <span className={`status ${incident.status}`}>
              {incident.status}
            </span>
            <p>Started: {new Date(incident.startedAt).toLocaleString()}</p>
            {incident.resolvedAt && (
              <p>Resolved: {new Date(incident.resolvedAt).toLocaleString()}</p>
            )}
            {incident.suspectDeployment && (
              <p>
                Suspected deployment: {incident.suspectDeployment.version}
              </p>
            )}
          </div>
        ))}
      </section>

      <section className="panel">
        <h2>Deployments</h2>
        {deployments.length === 0 && <p>No deployments recorded.</p>}
        {deployments.map((deployment) => (
          <div className="item" key={deployment._id}>
            <strong>{deployment.service?.name || "Unknown service"}</strong>
            <p>Version: {deployment.version}</p>
            <p>
              Deployed: {new Date(deployment.deployedAt).toLocaleString()}
            </p>
          </div>
        ))}
      </section>
    </main>
  );
}
