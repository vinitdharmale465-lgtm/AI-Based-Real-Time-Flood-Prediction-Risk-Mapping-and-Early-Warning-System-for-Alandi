
const express = require("express");
const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");

const router = express.Router();

// =====================================
// PROJECT PATHS
// =====================================

// backend/routes/mlRoutes.js
// Project root: alandi-flood-dashboard

const projectRoot = path.resolve(__dirname, "../..");

// Actual ML folder:
// projectRoot/alandi-flood-dashboard/ml

const mlDir = path.join(
    projectRoot,
    "alandi-flood-dashboard",
    "ml"
);

// Python prediction script
const predictScript = path.join(
    mlDir,
    "predict.py"
);

// =====================================
// PYTHON EXECUTABLE
// =====================================

// Local Windows Python environment
const localPython = path.join(
    projectRoot,
    "alandi-flood-dashboard",
    "ml-env",
    "Scripts",
    "python.exe"
);

// Render/Linux Python
// Set PYTHON_PATH in Render environment variables
// if using a custom Python executable.


const renderPython = path.join(
    __dirname,
    "..",
    ".venv",
    "bin",
    "python"
);

const pythonExe =
    process.env.PYTHON_PATH ||
    (
        process.platform === "win32"
            ? localPython
            : renderPython
    );


// =====================================
// REQUIRED FEATURES
// =====================================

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

// =====================================
// FLOOD RISK PREDICTION
// =====================================

router.post("/predict-risk", (req, res) => {

    const inputData = req.body;

    // ---------------------------------
    // Validate request body
    // ---------------------------------

    if (
        !inputData ||
        typeof inputData !== "object" ||
        Array.isArray(inputData)
    ) {
        return res.status(400).json({
            success: false,
            error: "Invalid request body"
        });
    }

    // ---------------------------------
    // Validate required features
    // ---------------------------------

    for (const feature of requiredFeatures) {

        if (
            inputData[feature] === undefined ||
            inputData[feature] === null ||
            inputData[feature] === "" ||
            !Number.isFinite(Number(inputData[feature]))
        ) {
            return res.status(400).json({
                success: false,
                error: `Invalid or missing feature: ${feature}`
            });
        }
    }

    // ---------------------------------
    // Check ML folder
    // ---------------------------------

    if (!fs.existsSync(mlDir)) {

        console.error("ML folder not found:", mlDir);

        return res.status(500).json({
            success: false,
            error: "ML folder not found",
            mlDirectory: mlDir
        });
    }

    // ---------------------------------
    // Check prediction script
    // ---------------------------------

    if (!fs.existsSync(predictScript)) {

        console.error(
            "Prediction script not found:",
            predictScript
        );

        return res.status(500).json({
            success: false,
            error: "Python prediction script not found",
            scriptPath: predictScript
        });
    }

    // ---------------------------------
    // Check model files
    // ---------------------------------

    const modelFile = path.join(
        mlDir,
        "flood_risk_model.pkl"
    );

    const encoderFile = path.join(
        mlDir,
        "risk_encoder.pkl"
    );

    if (!fs.existsSync(modelFile)) {

        return res.status(500).json({
            success: false,
            error: "Flood risk model file not found",
            modelPath: modelFile
        });
    }

    if (!fs.existsSync(encoderFile)) {

        return res.status(500).json({
            success: false,
            error: "Risk encoder file not found",
            encoderPath: encoderFile
        });
    }

    // ---------------------------------
    // Start Python process
    // ---------------------------------

    let python;

    try {

        python = spawn(
            pythonExe,
            [predictScript],
            {
                cwd: mlDir,
                windowsHide: true,
                env: process.env
            }
        );

    } catch (error) {

        console.error(
            "Python process error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            error: "Failed to start Python process",
            details: error.message
        });
    }

    // ---------------------------------
    // Store Python output
    // ---------------------------------

    let output = "";
    let errorOutput = "";
    let responded = false;

    // ---------------------------------
    // Python standard output
    // ---------------------------------

    python.stdout.on("data", (data) => {
        output += data.toString();
    });

    // ---------------------------------
    // Python error output
    // ---------------------------------

    python.stderr.on("data", (data) => {
        errorOutput += data.toString();
    });

    // ---------------------------------
    // Python process error
    // ---------------------------------

    python.on("error", (error) => {

        if (responded) return;

        responded = true;

        console.error(
            "Python executable error:",
            error.message
        );

        let errorMessage =
            "Could not start Python: " +
            error.message;

        if (error.code === "ENOENT") {

            errorMessage =
                "Python executable was not found. " +
                "Install Python on the server and configure PYTHON_PATH.";
        }

        return res.status(500).json({
            success: false,
            error: errorMessage,
            pythonExecutable: pythonExe
        });
    });

    // ---------------------------------
    // Python process finished
    // ---------------------------------

    python.on("close", (code) => {

        if (responded) return;

        responded = true;

        // Python returned an error
        if (code !== 0) {

            console.error(
                "Python prediction failed:",
                errorOutput
            );

            return res.status(500).json({
                success: false,
                error:
                    errorOutput ||
                    "Python prediction failed",
                exitCode: code
            });
        }

        // ---------------------------------
        // Parse Python JSON response
        // ---------------------------------

        try {

            const result = JSON.parse(
                output.trim()
            );

            if (!result.success) {

                return res.status(500).json(
                    result
                );
            }

            return res.json(result);

        } catch (error) {

            console.error(
                "Invalid Python response:",
                output
            );

            return res.status(500).json({
                success: false,
                error: "Invalid response from Python ML model",
                details: output,
                pythonError: errorOutput
            });
        }
    });

    // ---------------------------------
    // Send input data to Python
    // ---------------------------------

    python.stdin.on("error", (error) => {

        if (responded) return;

        errorOutput += error.message;
    });

    python.stdin.write(
        JSON.stringify(inputData)
    );

    python.stdin.end();

});

module.exports = router;
