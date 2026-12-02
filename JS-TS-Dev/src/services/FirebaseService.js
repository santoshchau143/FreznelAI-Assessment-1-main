const path = require("path");

const envPath = path.resolve(__dirname, "../../.env");
require("dotenv").config({
  path: envPath,
  quiet: true,
});

const { initializeApp, getApps, getApp } = require("firebase/app");

const {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} = require("firebase/auth");

class FirebaseService {
  constructor() {
    const firebaseConfig = {
      apiKey: process.env.FIREBASE_API_KEY?.trim(),
      authDomain: process.env.FIREBASE_AUTH_DOMAIN?.trim(),
      projectId: process.env.FIREBASE_PROJECT_ID?.trim(),
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET?.trim(),
      messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID?.trim(),
      appId: process.env.FIREBASE_APP_ID?.trim(),
    };

    // Required configuration for Firebase Authentication
    const required = {
      FIREBASE_API_KEY: firebaseConfig.apiKey,
      FIREBASE_AUTH_DOMAIN: firebaseConfig.authDomain,
      FIREBASE_PROJECT_ID: firebaseConfig.projectId,
    };

    const missing = Object.entries(required)
      .filter(([, value]) => !value || /^(your_|replace_|<)/i.test(value))
      .map(([key]) => key);

    if (missing.length > 0) {
      throw new Error(
        `Missing Firebase configuration in ${envPath}\n` +
          missing.join("\n") +
          "\nUse the NAME=value format in .env.example and copy the values from your Firebase web app settings.",
      );
    }

    const defaultAppExists = getApps().some((app) => app.name === "[DEFAULT]");
    this.app = defaultAppExists ? getApp() : initializeApp(firebaseConfig);

    this.auth = getAuth(this.app);
  }

  // Register a new user
  async signUp(email, password) {
    try {
      email = (email || "").trim();

      if (!email || !password) {
        return {
          success: false,
          message: "Email and password are required.",
        };
      }

      if (password.length < 6) {
        return {
          success: false,
          message: "Password must contain at least 6 characters.",
        };
      }

      const userCredential = await createUserWithEmailAndPassword(
        this.auth,
        email,
        password,
      );

      return {
        success: true,
        user: {
          uid: userCredential.user.uid,
          email: userCredential.user.email,
        },
      };
    } catch (error) {
      return {
        success: false,
        message: this.getErrorMessage(error),
      };
    }
  }

  // Login existing user
  async login(email, password) {
    try {
      email = (email || "").trim();

      if (!email || !password) {
        return {
          success: false,
          message: "Email and password are required.",
        };
      }

      const userCredential = await signInWithEmailAndPassword(
        this.auth,
        email,
        password,
      );

      return {
        success: true,
        user: {
          uid: userCredential.user.uid,
          email: userCredential.user.email,
        },
      };
    } catch (error) {
      return {
        success: false,
        message: this.getErrorMessage(error),
      };
    }
  }

  // Logout authenticated user
  async logout() {
    try {
      await signOut(this.auth);

      return {
        success: true,
        message: "Logged out successfully.",
      };
    } catch (error) {
      return {
        success: false,
        message: this.getErrorMessage(error),
      };
    }
  }

  // Get currently authenticated user
  getCurrentUser() {
    const user = this.auth.currentUser;

    return user
      ? {
          uid: user.uid,
          email: user.email,
        }
      : null;
  }

  // User-friendly Firebase error messages
  getErrorMessage(error) {
    const messages = {
      "auth/invalid-email": "Please enter a valid email address.",

      "auth/email-already-in-use": "Account already exists. Please login.",

      "auth/weak-password": "Password does not meet the required strength.",

      "auth/user-not-found": "Account not found. Please sign up.",

      "auth/wrong-password": "Incorrect email or password.",

      "auth/invalid-credential": "Incorrect email or password.",

      "auth/network-request-failed":
        "Network error. Check your internet connection.",

      "auth/too-many-requests": "Too many attempts. Please try again later.",

      "auth/operation-not-allowed":
        "Enable Email/Password in Firebase Authentication.",

      "auth/invalid-api-key": "Invalid Firebase API key. Check your .env file.",

      "auth/user-disabled": "This account has been disabled.",
    };

    return messages[error.code] || error.message || "Authentication failed.";
  }
}

module.exports = FirebaseService;
