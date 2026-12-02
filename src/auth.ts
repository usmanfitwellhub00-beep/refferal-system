import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import authConfig from "@/auth.config";
import { connectToDatabase } from "@/lib/mongodb";
import { Profile } from "@/models/Profile";

const PHONE_RE = /^0\d{10}$/;
// Plain member/GM code (8 hex chars) OR a Sale-Manager-placed member's
// compound code ("<SM\'s own 8-hex code>-<seat number>" - see
// makeSmSeatCode in src/lib/referralLinks.ts and addPrepaidMemberAction
// in src/actions/salesManager.ts). Either way this is still a single,
// self-contained login credential - looked up directly, same as the
// plain code path below.
const CODE_RE = /^[0-9a-fA-F]{8}(-\d{1,4})?$/;

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  session: { strategy: "jwt" },
  providers: [
    Credentials({
      // "identifier" rather than "email" - the login form lets a visitor
      // type their email OR (in Employee Login mode) their phone number,
      // mirroring the "Email, ID or number" field from the reference
      // design. We don't have a separate numeric staff-ID scheme, so the
      // flexible part of that field is email-vs-phone, not an ID lookup.
      credentials: {
        identifier: { label: "Email or phone", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const identifier = String(credentials?.identifier ?? "").trim();
        const password = String(credentials?.password ?? "");
        if (!identifier || !password) return null;

        await connectToDatabase();

        // Three shapes come through the same field: an email (Employee
        // login, or a GM who is also staff), a phone number (Employee
        // login), or an 8-char login code (Member/GM login - see
        // src/lib/referralLinks.ts's makeReferralCode, and the
        // Profile.referral_code it sets).
        //
        // The code path checks referral_code and stops there, without
        // also comparing password_hash - the code itself is already the
        // sole secret (random, unique, looked up directly), so requiring
        // it to ALSO match password_hash added no real security and
        // actively broke dual login: a GM who is also staff signs in
        // with email + their real password as an employee, so
        // password_hash holds THAT hash, not the code's - checking it
        // again on the code path would reject their own, valid code.
        if (CODE_RE.test(identifier)) {
          const profile = await Profile.findOne({ referral_code: identifier.toUpperCase() });
          if (!profile) return null;
          return {
            id: profile._id.toString(),
            email: profile.email,
            name: profile.full_name,
            loginMode: "code",
          };
        }

        let profile;
        if (identifier.includes("@")) {
          profile = await Profile.findOne({ email: identifier.toLowerCase() });
        } else if (PHONE_RE.test(identifier)) {
          profile = await Profile.findOne({ phone: identifier });
        } else {
          profile = null;
        }
        if (!profile) return null;

        const valid = await bcrypt.compare(password, profile.password_hash);
        if (!valid) return null;

        return {
          id: profile._id.toString(),
          email: profile.email,
          name: profile.full_name,
          loginMode: "credentials",
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) {
        token.sub = user.id;
      }
      // Only present on the initial sign-in call (user is undefined on
      // every later request) - persists into the encoded JWT from there,
      // so it stays stable for this session's lifetime even though this
      // callback runs again on every request.
      if (user?.loginMode) {
        token.loginMode = user.loginMode;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
      }
      if (session.user && token.loginMode) {
        session.user.loginMode = token.loginMode as "code" | "credentials";
      }
      return session;
    },
  },
});
