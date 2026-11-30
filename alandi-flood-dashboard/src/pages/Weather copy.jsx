
import { useState } from "react";

const API_URL = "https://alandi-flood-backend.onrender.com";

export default function WeatherCopy() {
  const [inputs, setInputs] = useState({
    temperature_2m_c: 30,
    relative_humidity_2m_percent: 70,
    precipitation_mm: 0,
    rain_mm: 0,
    soil_moisture_0_to_7cm: 0.35,
    rainfall_3h: 0,
    rainfall_6h: 0,
    rainfall_24h: 0
  });

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleChange(event) {
    const { name, value } = event.target;

    setInputs((previous) => ({
      ...previous,
      [name]: value
    }));
  }

  async function predictRisk(event) {
    event.preventDefault();

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const payload = {};

      Object.keys(inputs).forEach((key) => {
        payload[key] = Number(inputs[key]);
      });

      const response = await fetch(
        `${API_URL}/api/predict-risk`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
          data.error ||
          "Flood prediction failed"
        );
      }

      setResult(data);
    } catch (err) {
      setError(err.message || "Unable to predict flood risk");
    } finally {
      setLoading(false);
    }
  }

  function getRiskColor(risk) {
    const value = String(risk || "").toLowerCase();

    if (value.includes("high")) return "#ef4444";
    if (value.includes("medium")) return "#f59e0b";
    if (value.includes("low")) return "#22c55e";

    return "#38bdf8";
  }

  return (
    <div className="risk-page">
      <header>
        <h1>Flood Risk Prediction</h1>
        <p>
          AI-based flood risk analysis for Alandi
        </p>
      </header>

      <form onSubmit={predictRisk}>
        <div className="risk-input-grid">
          {Object.entries(inputs).map(([key, value]) => (
            <label key={key}>
              <span>
                {key.replaceAll("_", " ")}
              </span>

              <input
                type="number"
                step="any"
                name={key}
                value={value}
                onChange={handleChange}
                required
              />
            </label>
          ))}
        </div>

        <button type="submit" disabled={loading}>
          {loading
            ? "Predicting..."
            : "Predict Flood Risk"}
        </button>
      </form>

      {error && (
        <div className="risk-error">
          {error}
        </div>
      )}

      {result && (
        <section className="risk-result">
          <h2>Prediction Result</h2>

          <div
            className="risk-level"
            style={{
              borderColor: getRiskColor(
                result.predicted_risk
              ),
              color: getRiskColor(
                result.predicted_risk
              )
            }}
          >
            <span>Predicted Risk</span>

            <strong>
              {result.predicted_risk ?? "N/A"}
            </strong>
          </div>

          <div className="risk-details">
            {Object.entries(result)
              .filter(([key]) => key !== "predicted_risk")
              .map(([key, value]) => (
                <div className="risk-detail" key={key}>
                  <span>
                    {key.replaceAll("_", " ")}
                  </span>

                  <strong>
                    {typeof value === "object"
                      ? JSON.stringify(value)
                      : String(value ?? "N/A")}
                  </strong>
                </div>
              ))}
          </div>
        </section>
      )}

      <style>{`
        .risk-page {
          min-height: 100vh;
          padding: 24px;
          background: #020617;
          color: #f8fafc;
          font-family: Arial, sans-serif;
        }

        .risk-page header {
          margin-bottom: 24px;
        }

        .risk-page header p {
          color: #94a3b8;
        }

        .risk-page form {
          background: #0f172a;
          padding: 22px;
          border: 1px solid #334155;
          border-radius: 14px;
        }

        .risk-input-grid {
          display: grid;
          grid-template-columns: repeat(
            auto-fit,
            minmax(220px, 1fr)
          );
          gap: 18px;
        }

        .risk-input-grid label {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .risk-input-grid label span {
          color: #cbd5e1;
          text-transform: capitalize;
        }

        .risk-input-grid input {
          width: 100%;
          box-sizing: border-box;
          padding: 12px;
          border: 1px solid #475569;
          border-radius: 8px;
          background: #1e293b;
          color: white;
        }

        .risk-page button {
          margin-top: 22px;
          padding: 12px 20px;
          border: none;
          border-radius: 8px;
          background: #2563eb;
          color: white;
          font-weight: bold;
          cursor: pointer;
        }

        .risk-page button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .risk-result {
          margin-top: 28px;
          padding: 22px;
          background: #0f172a;
          border: 1px solid #334155;
          border-radius: 14px;
        }

        .risk-level {
          margin: 18px 0;
          padding: 20px;
          border: 2px solid;
          border-radius: 12px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .risk-level strong {
          font-size: 30px;
        }

        .risk-details {
          display: grid;
          grid-template-columns: repeat(
            auto-fit,
            minmax(180px, 1fr)
          );
          gap: 12px;
        }

        .risk-detail {
          padding: 14px;
          background: #1e293b;
          border-radius: 8px;
          overflow-wrap: anywhere;
        }

        .risk-detail span {
          display: block;
          color: #94a3b8;
          margin-bottom: 8px;
          text-transform: capitalize;
        }

        .risk-error {
          margin-top: 20px;
          padding: 15px;
          background: #7f1d1d;
          border-radius: 8px;
        }
      `}</style>
    </div>
  );
}
