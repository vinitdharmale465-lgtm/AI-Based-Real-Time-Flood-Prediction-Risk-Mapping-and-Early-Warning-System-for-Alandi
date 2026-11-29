
import sys
import json
import joblib
import pandas as pd
from pathlib import Path

# =====================================
# FILE PATHS
# =====================================

ML_DIR = Path(__file__).resolve().parent

MODEL_PATH = ML_DIR / "flood_risk_model.pkl"
ENCODER_PATH = ML_DIR / "risk_encoder.pkl"

# =====================================
# REQUIRED FEATURES
# =====================================

features = [
    "temperature_2m_c",
    "relative_humidity_2m_percent",
    "precipitation_mm",
    "rain_mm",
    "soil_moisture_0_to_7cm",
    "rainfall_3h",
    "rainfall_6h",
    "rainfall_24h"
]

# =====================================
# FLOOD RISK PREDICTION
# =====================================

try:

    # Load trained model and encoder
    model = joblib.load(MODEL_PATH)
    encoder = joblib.load(ENCODER_PATH)

    # Read JSON input from Node.js
    input_data = json.load(sys.stdin)

    # Validate input
    if not isinstance(input_data, dict):
        raise ValueError("Input must be a JSON object")

    # Check required features
    for feature in features:

        if feature not in input_data:
            raise ValueError(
                f"Missing feature: {feature}"
            )

        if not pd.api.types.is_number(
            input_data[feature]
        ):
            try:
                input_data[feature] = float(
                    input_data[feature]
                )
            except (ValueError, TypeError):
                raise ValueError(
                    f"Invalid numeric feature: {feature}"
                )

    # Create DataFrame in correct feature order
    data = pd.DataFrame(
        [[input_data[feature] for feature in features]],
        columns=features
    )

    # Predict encoded risk
    prediction = model.predict(data)

    # Decode risk label
    risk = encoder.inverse_transform(prediction)

    # Return JSON response
    result = {
        "success": True,
        "predicted_risk": str(risk[0])
    }

    print(json.dumps(result))

except Exception as e:

    print(json.dumps({
        "success": False,
        "error": str(e)
    }))
