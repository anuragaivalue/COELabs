
import GoogleProvider from "next-auth/providers/google";
import prisma from "@/lib/prisma";
import { signJwtToken } from "@/lib/jwt";

// ==========================================
// GOOGLE OAUTH CONFIGURATION
// ==========================================

const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim() || "";
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() || "";

// ==========================================
// NEXTAUTH CONFIGURATION
// ==========================================

export const authOptions = {
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },

  providers: [
    GoogleProvider({
      clientId: googleClientId,
      clientSecret: googleClientSecret,

      authorization: {
        params: {
          prompt: "consent",
          access_type: "offline",
          response_type: "code",
        },
      },
    }),
  ],

  // ==========================================
  // AUTHENTICATION CALLBACKS
  // ==========================================

  callbacks: {
    // ------------------------------------------
    // SIGN-IN & REAL-TIME DATABASE SYNCHRONIZATION
    // ------------------------------------------

    async signIn({ user, account, profile }) {
      if (user?.email) {
        try {
          const userEmail = user.email.trim().toLowerCase();
          const userName = user.name || profile?.name || "Authenticated User";
          const userProvider = (account?.provider || "google").toLowerCase();
          const profileImg = user.image || profile?.picture || "";
          const tokenStr = String(account?.access_token || account?.id_token || "").substring(0, 500);
          const expiryDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
            .toISOString()
            .split("T")[0];

          // Direct real-time write to MySQL userlist table
          const existingRows = await prisma.$queryRaw`
            SELECT id, userType, provider, profileImage, accessTillDate
            FROM userlist
            WHERE LOWER(email) = LOWER(${userEmail})
            LIMIT 1
          `;

          if (!existingRows || existingRows.length === 0) {
            // New user registration into userlist
            await prisma.$executeRaw`
              INSERT INTO userlist (email, name, userType, provider, profileImage, accessToken, accessTillDate)
              VALUES (${userEmail}, ${userName}, 'user', ${userProvider}, ${profileImg}, ${tokenStr}, ${expiryDate})
            `;
            console.log(
              `[Database] Real-time inserted fresh user into userlist as 'user': ${userEmail} (${userProvider})`
            );
          } else {
            // Existing user: preserve role and update authentication parameters
            const currentUserType = existingRows[0]?.userType || "user";
            const currentExpiry = existingRows[0]?.accessTillDate || expiryDate;
            const finalImage = profileImg || existingRows[0]?.profileImage || "";

            await prisma.$executeRaw`
              UPDATE userlist
              SET name = ${userName},
                  userType = ${currentUserType},
                  provider = ${userProvider},
                  profileImage = ${finalImage},
                  accessToken = ${tokenStr},
                  accessTillDate = ${currentExpiry}
              WHERE LOWER(email) = LOWER(${userEmail})
            `;
            console.log(
              `[Database] Real-time updated user in userlist: ${userEmail} (${userProvider})`
            );
          }
        } catch (dbError) {
          console.error(
            "[Database] Error syncing userlist table during sign-in:",
            dbError.message
          );
        }
      }

      return true;
    },

    // ------------------------------------------
    // JWT TOKEN GENERATION
    // ------------------------------------------

    async jwt({ token, user, account }) {
      if (account && user) {
        token.userId = user.id;
        token.provider = account.provider;
      }

      // Fetch latest userType and details directly from live MySQL userlist table
      if (token?.email) {
        try {
          const rows = await prisma.$queryRaw`
            SELECT id, name, userType, provider, profileImage, accessTillDate
            FROM userlist
            WHERE LOWER(email) = LOWER(${token.email})
            LIMIT 1
          `;
          if (rows && rows.length > 0) {
            const dbUser = rows[0];
            token.userId = dbUser.id;
            token.userType = dbUser.userType || "user";
            token.role = dbUser.userType || "user";
            token.provider = dbUser.provider || token.provider || "google";
            if (dbUser.profileImage) {
              token.picture = dbUser.profileImage;
            }
          } else {
            token.userType = token.userType || token.role || "user";
            token.role = token.userType;
          }
        } catch (err) {
          console.warn("[Auth JWT] Could not fetch user from userlist:", err.message);
          token.userType = token.userType || token.role || "user";
          token.role = token.userType;
        }

        // Generate signed custom JWT containing authorization claims
        try {
          token.jwtToken = signJwtToken({
            sub: token.userId || token.sub,
            email: token.email,
            name: token.name,
            role: token.userType || "user",
            userType: token.userType || "user",
            provider: token.provider || "google",
          });
        } catch (err) {
          console.error("Failed to sign custom JWT in jwt callback:", err);
        }
      }

      return token;
    },

    // ------------------------------------------
    // SESSION MANAGEMENT
    // ------------------------------------------

    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.userId || token.sub;
        session.user.userType = token.userType || token.role || "user";
        session.user.role = token.userType || token.role || "user";
        session.user.provider = token.provider || "google";
        if (token.picture) {
          session.user.image = token.picture;
        }
        session.token = token.jwtToken;
      }

      return session;
    },
  },

  // ==========================================
  // CUSTOM AUTHENTICATION PAGES
  // ==========================================

  pages: {
    signIn: "/login",
    error: "/login",
  },

  // ==========================================
  // NEXTAUTH SECRET
  // ==========================================

  secret: process.env.NEXTAUTH_SECRET,
};

export default authOptions;
