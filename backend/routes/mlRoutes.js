
const express = require("express");
const { spawn } = require("child_process");
const path = require("path");

const router = express.Router();

// Project root folder
const projectRoot = path.resolve(__dirname, "../..");

// Python executable
// Local Windows: ml-env/Scripts/python.exe
// Render/Linux: python3
const pythonExe =
    process.env.PYTHON_PATH ||
    (process.platform === "win32"
        ? path.join(
            projectRoot,
            "ml-env",
            "Scripts",
            "python.exe"
        )
        : "python3");

// ML model folder
const mlDir = path.join(projectRoot, "ml");

// Python prediction script
const predictScript = path.join(mlDir, "predict.py");

// Required ML input features
const requiredFeatures = [
    "temperature_2m_c",
    "relative_humidity_2m_percent",
    "precipitation_mm",
    "rain_mm",
    "soil_moisture_0_to_7cm",
    "rainfall_3h",
    "rainfall_6h",
    "rainfall_24h"
];

router.post("/predict-risk", (req, res) => {
    const inputData = req.body;

    // Validate input
    for (const feature of requiredFeatures) {
        if (
            inputData[feature] === undefined ||
            !Number.isFinite(Number(inputData[feature]))
        ) {
            return res.status(400).json({
                success: false,
                error: `Invalid or missing feature: ${feature}`
            });
        }
    }

    // Start Python ML prediction
    const python = spawn(
        pythonExe,
        [predictScript],
        {
            cwd: mlDir,
            windowsHide: true
        }
    );

    let output = "";
    let errorOutput = "";
    let responded = false;

    // Python standard output
    python.stdout.on("data", (data) => {
        output += data.toString();
    });

    // Python error output
    python.stderr.on("data", (data) => {
        errorOutput += data.toString();
    });

    // Python startup error
    python.on("error", (error) => {
        if (responded) return;

        responded = true;

        return res.status(500).json({
            success: false,
            error: "Could not start Python: " + error.message,
            pythonExecutable: pythonExe
        });
    });

    // Python process completed
    python.on("close", (code) => {
        if (responded) return;

        responded = true;

        if (code !== 0) {
            return res.status(500).json({
                success: false,
                error: errorOutput || "Python prediction failed",
                exitCode: code
            });
        }

        try {
            const result = JSON.parse(output.trim());

            if (!result.success) {
                return res.status(500).json(result);
            }

            return res.json(result);
        } catch (error) {
            return res.status(500).json({
                success: false,
                error: "Invalid response from Python ML model",
                details: output,
                pythonError: errorOutput
            });
        }
    });

    // Send input data to Python
    python.stdin.write(JSON.stringify(inputData));
    python.stdin.end();
});

module.exports = router;
