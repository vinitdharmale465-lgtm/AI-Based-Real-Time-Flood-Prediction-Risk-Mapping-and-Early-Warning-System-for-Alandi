
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  Info,
  Gauge,
} from "lucide-react";

const API_URL =
  "https://alandi-flood-backend.onrender.com/api/predict-risk";

// Temporary testing input.
// Later, replace these values with live weather data.
const predictionInput = {
  temperature_2m_c: 25,
  relative_humidity_2m_percent: 80,
  precipitation_mm: 5,
  rain_mm: 5,
  soil_moisture_0_to_7cm: 0.3,
  rainfall_3h: 10,
  rainfall_6h: 15,
  rainfall_24h: 25,
};

export default function Prediction() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // =====================================
  // FETCH FLOOD PREDICTION
  // =====================================

  const fetchPrediction = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      console.log("Prediction API URL:", API_URL);

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(predictionInput),
      });

      const responseText = await response.text();

      let result;

      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error(
          `Backend returned invalid JSON. Status: ${response.status}. URL: ${API_URL}`
        );
      }

      if (!response.ok) {
        throw new Error(
          result.error ||
            result.message ||
            `Prediction failed. Status: ${response.status}`
        );
      }

      if (
        result.success !== true ||
        !result.predicted_risk
      ) {
        throw new Error(
          result.error ||
            "ML model did not return a risk prediction"
        );
      }

      setData(result);
    } catch (err) {
      console.error("Flood prediction error:", err);

      setError(
        err.message || "Unable to connect to backend"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Load prediction when page opens
  useEffect(() => {
    fetchPrediction();
  }, [fetchPrediction]);

  // =====================================
  // RISK COLOR
  // =====================================

  const getRiskColor = (risk) => {
    const value = String(risk || "").toLowerCase();

    if (value.includes("severe")) {
      return "#dc2626";
    }

    if (value.includes("high")) {
      return "#dc2626";
    }

    if (
      value.includes("medium") ||
      value.includes("moderate")
    ) {
      return "#d97706";
    }

    if (value.includes("low")) {
      return "#16a34a";
    }

    return "#64748b";
  };

  // =====================================
  // LOADING
  // =====================================

  if (loading && !data) {
    return (
      <div className="card">
        <h3>Loading Flood Prediction...</h3>

        <p className="muted">
          Connecting to the machine learning model.
        </p>
      </div>
    );
  }

  // =====================================
  // ERROR
  // =====================================

  if (error && !data) {
    return (
      <div className="card">
        <div className="card-head">
          <h3>Prediction Error</h3>
          <AlertTriangle color="#dc2626" size={22} />
        </div>

        <p className="err">{error}</p>

        <button
          className="btn"
          onClick={fetchPrediction}
          disabled={loading}
        >
          <RefreshCw size={15} />
          {loading ? "Predicting..." : "Try Again"}
        </button>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  const risk = data.predicted_risk;
  const riskColor = getRiskColor(risk);

  // =====================================
  // RESULT
  // =====================================

  return (
    <div className="stack">
      {/* Information */}
      <div className="note">
        <Info size={17} />

        <span>
          This prediction currently uses example input
          values for API testing.
        </span>
      </div>

      {/* Header */}
      <div className="row">
        <h2>Flood Risk Prediction</h2>

        <button
          className="btn"
          onClick={fetchPrediction}
          disabled={loading}
        >
          <RefreshCw size={15} />

          {loading ? "Predicting..." : "Refresh"}
        </button>
      </div>

      {/* Risk result */}
      <div className="card">
        <div className="card-head">
          <h3>Current ML Flood Risk - Alandi</h3>

          <span
            style={{
              background: riskColor,
              color: "#fff",
              padding: "7px 14px",
              borderRadius: "20px",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              fontWeight: "600",
            }}
          >
            {String(risk).toUpperCase()} Risk
          </span>
        </div>

        <div
          className="big"
          style={{
            color: riskColor,
            fontSize: "36px",
          }}
        >
          {String(risk).toUpperCase()}
        </div>

        <p className="muted">
          Machine Learning Prediction
        </p>

        <p>
          <CheckCircle size={15} />
          Prediction received successfully from the
          backend ML model.
        </p>
      </div>

      {/* Input features */}
      <div className="card">
        <div className="card-head">
          <h3>
            <Gauge size={17} />
            Model Input Features
          </h3>
        </div>

        <p className="muted">
          Values sent to the ML model:
        </p>

        <ul className="bullets">
          <li>
            Temperature: {predictionInput.temperature_2m_c} °C
          </li>

          <li>
            Humidity: {predictionInput.relative_humidity_2m_percent}%
          </li>

          <li>
            Precipitation: {predictionInput.precipitation_mm} mm
          </li>

          <li>
            Rainfall: {predictionInput.rain_mm} mm
          </li>

          <li>
            Soil moisture: {predictionInput.soil_moisture_0_to_7cm}
          </li>

          <li>
            Rainfall 3 hours: {predictionInput.rainfall_3h} mm
          </li>

          <li>
            Rainfall 6 hours: {predictionInput.rainfall_6h} mm
          </li>

          <li>
            Rainfall 24 hours: {predictionInput.rainfall_24h} mm
          </li>
        </ul>
      </div>

      {/* Model information */}
      <div className="card">
        <div className="card-head">
          <h3>
            <Info size={17} />
            About This Prediction
          </h3>
        </div>

        <p>
          The trained machine learning model predicts
          flood risk using temperature, humidity,
          precipitation, rainfall and soil moisture.
        </p>

        <p className="muted sm">
          Example input values are currently used to
          test the backend API. Connect live weather
          data and rainfall calculations before
          presenting this as a live prediction.
        </p>

        <p className="muted sm">
          This is a demonstration system and should not
          be used as an official flood warning.
        </p>
      </div>
    </div>
  );
}
