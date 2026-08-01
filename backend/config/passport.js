import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import User from "../models/User.js";

// Only register the Google strategy if credentials are actually configured.
// Without this guard, the app crashes on boot for anyone who hasn't set up
// Google OAuth yet (fine to skip during local dev / early testing — the
// /auth/google routes just won't work until these are filled in).
const googleConfigured =
  process.env.GOOGLE_CLIENT_ID &&
  process.env.GOOGLE_CLIENT_SECRET &&
  process.env.GOOGLE_CALLBACK_URL;

if (googleConfigured) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: process.env.GOOGLE_CALLBACK_URL,
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          // Match by googleId first, then by email (in case they signed up manually before)
          let user = await User.findOne({ googleId: profile.id });

          if (!user) {
            const email = profile.emails?.[0]?.value;
            user = await User.findOne({ email });

            if (user) {
              // Existing manual account — link Google to it
              user.googleId = profile.id;
              user.isEmailVerified = true; // Google already verified this email
              await user.save();
            } else {
              // Brand new account
              user = await User.create({
                name: profile.displayName,
                email,
                googleId: profile.id,
                avatar: profile.photos?.[0]?.value || "",
                isEmailVerified: true,
                role: "student", // default role; user can change to owner later in profile settings
              });
            }
          }

          return done(null, user);
        } catch (error) {
          return done(error, null);
        }
      }
    )
  );
} else {
  console.warn(
    "⚠️  Google OAuth not configured — GOOGLE_CLIENT_ID/SECRET/CALLBACK_URL missing in .env. " +
      "Google login routes will not work until these are set."
  );
}

// Not using sessions (JWT-based), but Passport requires these to be defined
passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

export default passport;
