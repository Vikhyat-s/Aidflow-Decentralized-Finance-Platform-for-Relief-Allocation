import { Email } from "@convex-dev/auth/providers/Email";
import axios from "axios";
import { alphabet, generateRandomString } from "oslo/crypto";

export const emailOtp = Email({
  id: "email-otp",
  maxAge: 60 * 15, // 15 minutes
  // This function can be asynchronous
  generateVerificationToken() {
    return generateRandomString(6, alphabet("0-9"));
  },
  async sendVerificationRequest({ identifier: email, token }) {
    const emailApiUrl = process.env.AIDFLOW_EMAIL_API_URL;
    const emailApiKey = process.env.AIDFLOW_EMAIL_API_KEY;
    const emailAppName = process.env.AIDFLOW_EMAIL_APP_NAME || "AidFlow";

    if (!emailApiUrl || !emailApiKey) {
      throw new Error(
        "AIDFLOW_EMAIL_API_URL and AIDFLOW_EMAIL_API_KEY must be configured.",
      );
    }

    try {
      await axios.post(
        emailApiUrl,
        {
          to: email,
          otp: token,
          appName: emailAppName,
        },
        {
          headers: {
            "x-api-key": emailApiKey,
          },
        },
      );
    } catch (error) {
      throw new Error(JSON.stringify(error));
    }
  },
});
