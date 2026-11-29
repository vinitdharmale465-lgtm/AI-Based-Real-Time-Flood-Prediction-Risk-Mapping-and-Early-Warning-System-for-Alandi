
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const { authMiddleware } = require("../middleware/authMiddleware");

const router = express.Router();

// =====================================
// COOKIE CONFIGURATION
// =====================================

const isProduction = process.env.NODE_ENV === "production";

const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? "none" : "lax",
  maxAge: 24 * 60 * 60 * 1000,
  path: "/",
};

const clearCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? "none" : "lax",
  path: "/",
};

// =====================================
// CREATE JWT TOKEN
// =====================================

const createToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }

  return jwt.sign(
    {
      id: user._id,
      role: user.role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "1d",
    }
  );
};

// =====================================
// SAFE USER RESPONSE
// =====================================

const getSafeUser = (user) => {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
};

// =====================================
// ADMIN REGISTER
// =====================================

router.post("/register", async (req, res) => {
  try {
    const { name, email, password, setupKey } = req.body;

    if (!name || !email || !password || !setupKey) {
      return res.status(400).json({
        message: "Please provide all required fields",
      });
    }

    if (!process.env.ADMIN_SETUP_KEY) {
      return res.status(500).json({
        message: "Admin setup is not configured",
      });
    }

    if (setupKey !== process.env.ADMIN_SETUP_KEY) {
      return res.status(403).json({
        message: "Invalid admin setup key",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "admin",
    });

    return res.status(201).json({
      message: "Admin registered successfully",
      user: getSafeUser(user),
    });
  } catch (error) {
    console.error("Admin Registration Error:", error.message);

    return res.status(500).json({
      message: "Admin registration failed",
    });
  }
});

// =====================================
// LOGIN
// =====================================

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        message: "Server authentication configuration error",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // IMPORTANT:
    // Explicitly retrieve password even if
    // the User schema has select: false.
    const user = await User.findOne({
      email: normalizedEmail,
    }).select("+password");

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    // Prevent bcrypt from receiving undefined
    if (
      typeof user.password !== "string" ||
      user.password.length === 0
    ) {
      console.error(
        "Login Error: Password hash missing for user:",
        user.email
      );

      return res.status(500).json({
        message:
          "User password is missing. Please reset or recreate the account.",
      });
    }

    // Compare entered password with stored hash
    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    // Create JWT
    const token = createToken(user);

    // Set authentication cookie
    res.cookie("adminToken", token, cookieOptions);

    return res.status(200).json({
      message: "Login successful",
      user: getSafeUser(user),
    });
  } catch (error) {
    console.error("Login Error:", error.message);

    return res.status(500).json({
      message: "Login failed",
    });
  }
});

// =====================================
// SIGNUP
// =====================================

router.post("/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Please provide name, email and password",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "user",
    });

    return res.status(201).json({
      message: "Account created successfully",
      user: getSafeUser(user),
    });
  } catch (error) {
    console.error("Signup Error:", error.message);

    return res.status(500).json({
      message: "Signup failed",
    });
  }
});

// =====================================
// CHECK LOGIN SESSION
// =====================================

router.get("/me", authMiddleware, (req, res) => {
  return res.status(200).json({
    authenticated: true,
    user: getSafeUser(req.user),
  });
});

// =====================================
// LOGOUT
// =====================================

router.post("/logout", (req, res) => {
  res.clearCookie("adminToken", clearCookieOptions);

  return res.status(200).json({
    message: "Logout successful",
  });
});

module.exports = router;
