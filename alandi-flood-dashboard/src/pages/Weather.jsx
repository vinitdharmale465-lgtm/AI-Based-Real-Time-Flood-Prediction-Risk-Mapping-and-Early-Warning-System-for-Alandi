
import { useEffect, useState } from "react";

const API_URL = "https://alandi-flood-backend.onrender.com";

async function fetchJSON(url) {
  const response = await fetch(url);
  const text = await response.text();

  let data;

  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(
      `Backend returned invalid JSON. Status: ${response.status}`
    );
  }

  if (!response.ok) {
    throw new Error(
      data.message ||
      data.error ||
      `Request failed: ${response.status}`
    );
  }

  return data;
}

export default function Weather() {
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function fetchWeather() {
    setLoading(true);
    setError("");

    try {
      const [currentData, forecastData] = await Promise.all([
        fetchJSON(`${API_URL}/api/weather/current`),
        fetchJSON(`${API_URL}/api/weather/forecast`)
      ]);

      setWeather(currentData);
      setForecast(forecastData);
    } catch (err) {
      setError(
        err.message || "Unable to load weather data"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchWeather();
  }, []);

  function formatLabel(key) {
    return key
      .replaceAll("_", " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  function formatValue(value) {
    if (value === null || value === undefined) {
      return "N/A";
    }

    if (typeof value === "object") {
      return JSON.stringify(value);
    }

    return String(value);
  }

  function renderWeatherData(data) {
    if (!data || typeof data !== "object") {
      return <p>No weather data available.</p>;
    }

    // If the API returns an array, display each item.
    if (Array.isArray(data)) {
      return (
        <div className="weather-grid">
          {data.map((item, index) => (
            <div className="weather-card" key={index}>
              <h3>Forecast {index + 1}</h3>

              {typeof item === "object" && item !== null
                ? Object.entries(item).map(([key, value]) => (
                    <p key={key}>
                      <span>{formatLabel(key)}:</span>{" "}
                      <strong>{formatValue(value)}</strong>
                    </p>
                  ))
                : <strong>{formatValue(item)}</strong>}
            </div>
          ))}
        </div>
      );
    }

    // If the API returns an object, display its properties.
    return (
      <div className="weather-grid">
        {Object.entries(data).map(([key, value]) => (
          <div className="weather-card" key={key}>
            <span className="weather-label">
              {formatLabel(key)}
            </span>

            <strong className="weather-value">
              {formatValue(value)}
            </strong>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="weather-page">
      <div className="weather-header">
        <div>
          <h1>Live Weather</h1>
          <p>
            Weather information for Alandi
          </p>
        </div>

        <button
          className="weather-refresh"
          onClick={fetchWeather}
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh Weather"}
        </button>
      </div>

      {loading && (
        <div className="weather-loading">
          <div className="weather-spinner"></div>
          <p>Loading weather data...</p>
        </div>
      )}

      {error && (
        <div className="weather-error">
          <h3>Weather Data Error</h3>
          <p>{error}</p>

          <button onClick={fetchWeather}>
            Try Again
          </button>
        </div>
      )}

      {!loading && !error && (
        <>
          <section className="weather-section">
            <h2>Current Weather</h2>
            <p className="weather-section-description">
              Latest weather conditions in Alandi
            </p>

            {renderWeatherData(weather)}
          </section>

          <section className="weather-section">
            <h2>Weather Forecast</h2>
            <p className="weather-section-description">
              Weather forecast information
            </p>

            {renderWeatherData(forecast)}
          </section>
        </>
      )}

      <style>{`
        .weather-page {
          min-height: 100vh;
          padding: 24px;
          background: #0f172a;
          color: #f8fafc;
          font-family: Arial, sans-serif;
          box-sizing: border-box;
        }

        .weather-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          flex-wrap: wrap;
          margin-bottom: 30px;
        }

        .weather-header h1 {
          margin: 0 0 10px;
          font-size: 30px;
        }

        .weather-header p {
          margin: 0;
          color: #94a3b8;
        }

        .weather-refresh {
          padding: 12px 20px;
          border: none;
          border-radius: 8px;
          background: #2563eb;
          color: white;
          font-weight: bold;
          cursor: pointer;
        }

        .weather-refresh:hover {
          background: #1d4ed8;
        }

        .weather-refresh:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .weather-section {
          margin-top: 30px;
        }

        .weather-section h2 {
          margin-bottom: 8px;
          font-size: 24px;
        }

        .weather-section-description {
          color: #94a3b8;
          margin-bottom: 20px;
        }

        .weather-grid {
          display: grid;
          grid-template-columns: repeat(
            auto-fit,
            minmax(180px, 1fr)
          );
          gap: 16px;
        }

        .weather-card {
          background: #1e293b;
          border: 1px solid #334155;
          border-radius: 12px;
          padding: 20px;
          overflow-wrap: anywhere;
        }

        .weather-label {
          display: block;
          color: #94a3b8;
          margin-bottom: 12px;
          text-transform: capitalize;
        }

        .weather-value {
          font-size: 20px;
          color: #f8fafc;
        }

        .weather-card p {
          color: #cbd5e1;
          line-height: 1.6;
        }

        .weather-card p span {
          text-transform: capitalize;
          color: #94a3b8;
        }

        .weather-loading {
          text-align: center;
          padding: 50px 20px;
          color: #94a3b8;
        }

        .weather-spinner {
          width: 35px;
          height: 35px;
          border: 4px solid #334155;
          border-top: 4px solid #3b82f6;
          border-radius: 50%;
          margin: 0 auto 15px;
          animation: weather-spin 1s linear infinite;
        }

        @keyframes weather-spin {
          to {
            transform: rotate(360deg);
          }
        }

        .weather-error {
          margin-top: 20px;
          padding: 20px;
          background: #7f1d1d;
          border: 1px solid #ef4444;
          border-radius: 10px;
          color: white;
        }

        .weather-error button {
          padding: 10px 18px;
          margin-top: 10px;
          border: none;
          border-radius: 6px;
          background: #dc2626;
          color: white;
          cursor: pointer;
        }

        @media (max-width: 600px) {
          .weather-page {
            padding: 16px;
          }

          .weather-header h1 {
            font-size: 24px;
          }

          .weather-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
