
import { useCallback, useEffect, useState } from "react";

import {
  Info,
  Gauge,
  CloudRain,
  Droplets,
  Thermometer,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Activity
} from "lucide-react";

// =====================================
// RENDER BACKEND ML PREDICTION API
// =====================================

const API_URL =
  "https://alandi-flood-backend.onrender.com/api/predict-risk";

// =====================================
// TEMPORARY EXAMPLE VALUES
// =====================================

const predictionInput = {
  temperature_2m_c: 25,
  relative_humidity_2m_percent: 80,
  precipitation_mm: 5,
  rain_mm: 5,
  soil_moisture_0_to_7cm: 0.3,
  rainfall_3h: 10,
  rainfall_6h: 15,
  rainfall_24h: 25
};

export default function Prediction() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // =====================================
  // GET FLOOD RISK PREDICTION
  // =====================================

  const fetchPrediction = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(predictionInput)
      });

      const responseText = await response.text();

      let result;

      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error(
          `Backend returned invalid JSON. Status: ${response.status}`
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
        result.predicted_risk === undefined ||
        result.predicted_risk === null
      ) {
        throw new Error(
          result.error ||
            result.message ||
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

  // =====================================
  // LOAD PREDICTION ON PAGE OPEN
  // =====================================

  useEffect(() => {
    fetchPrediction();
  }, [fetchPrediction]);

  // =====================================
  // RISK COLOR
  // =====================================

  const getRiskColor = (risk) => {
    const value = String(risk).toLowerCase();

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
  // RISK ICON
  // =====================================

  const getRiskIcon = (risk) => {
    const value = String(risk).toLowerCase();

    if (value.includes("high")) {
      return <AlertTriangle size={18} />;
    }

    if (
      value.includes("medium") ||
      value.includes("moderate")
    ) {
      return <Activity size={18} />;
    }

    return <CheckCircle size={18} />;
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

          <AlertTriangle
            color="#dc2626"
            size={22}
          />
        </div>

        <p className="err">{error}</p>

        <button
          className="btn"
          onClick={fetchPrediction}
          disabled={loading}
        >
          <RefreshCw size={15} />
          {loading ? "Retrying..." : "Try Again"}
        </button>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  // =====================================
  // PREDICTION RESULT
  // =====================================

  const risk = data.predicted_risk;
  const riskColor = getRiskColor(risk);

  return (
    <div className="stack">

      {/* INFORMATION */}

      <div className="note">
        <Info size={17} />

        <span>
          This page displays the prediction from your
          machine learning model. Example input values
          are currently being used for API testing.
        </span>
      </div>

      {/* HEADER */}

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

      {/* MAIN RISK CARD */}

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
              fontWeight: "600"
            }}
          >
            {getRiskIcon(risk)}
            {risk} Risk
          </span>
        </div>

        <div
          className="big"
          style={{
            color: riskColor,
            fontSize: "36px"
          }}
        >
          {risk}
        </div>

        <p className="muted">
          Machine Learning Prediction
        </p>

        <p>
          <Info size={15} />

          The model has classified the supplied
          weather and rainfall features.
        </p>
      </div>

      {/* MODEL INPUT FEATURES */}

      <div className="card">
        <div className="card-head">
          <h3>
            <Gauge size={17} />
            Model Input Features
          </h3>
        </div>

        <p className="muted">
          Example values sent to the ML model:
        </p>

        <div className="grid g3">

          {/* TEMPERATURE */}

          <div className="card">
            <h3>
              <Thermometer size={17} />
              Temperature
            </h3>

            <div className="big">
              {predictionInput.temperature_2m_c} °C
            </div>
          </div>

          {/* HUMIDITY */}

          <div className="card">
            <h3>
              <Droplets size={17} />
              Humidity
            </h3>

            <div className="big">
              {predictionInput.relative_humidity_2m_percent}%
            </div>
          </div>

          {/* RAINFALL */}

          <div className="card">
            <h3>
              <CloudRain size={17} />
              Rainfall
            </h3>

            <div className="big">
              {predictionInput.rain_mm} mm
            </div>
          </div>

        </div>

        <ul className="bullets">
          <li>
            Precipitation: {predictionInput.precipitation_mm} mm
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

      {/* MODEL INFORMATION */}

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
          The current frontend uses example input values
          to verify the backend API. Live weather data
          and rainfall feature calculation must be
          connected before this can be called a live
          flood prediction.
        </p>

        <p className="muted sm">
          This is a demonstration system and should not
          be used as an official flood warning.
        </p>
      </div>

    </div>
  );
}
