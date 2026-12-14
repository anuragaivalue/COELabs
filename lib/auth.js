
import GoogleProvider from "next-auth/providers/google";
import prisma from "@/lib/prisma";
import { signJwtToken } from "@/lib/jwt";
import {
  ALL_PAGE_KEYS,
  DEFAULT_ROLES,
  normalizeRoleSlug,
  resolveLandingPath,
} from "@/lib/rbac-registry";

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
            // New user registration into userlist with server-assigned audit actor
            await prisma.$executeRaw`
              INSERT INTO userlist (email, name, userType, provider, profileImage, accessToken, accessTillDate, createdBy, updatedBy)
              VALUES (${userEmail}, ${userName}, 'user', ${userProvider}, ${profileImg}, ${tokenStr}, ${expiryDate}, ${userEmail}, ${userEmail})
            `;
            console.log(
              `[Database] Real-time inserted fresh user into userlist as 'user': ${userEmail} (${userProvider})`
            );
          } else {
            // Existing user: preserve role and update authentication parameters.
            // Security fix: Admin and Super-Admin accounts always retain Unlimited access (""),
            // never falling back to the default 30-day expiry window on OAuth sign-in.
            const currentUserType = existingRows[0]?.userType || "user";
            const normalizedRole = normalizeRoleSlug(currentUserType);
            const isUnlimitedAdmin =
              normalizedRole === "admin" || normalizedRole === "super-admin";
            const currentExpiry = isUnlimitedAdmin
              ? ""
              : existingRows[0]?.accessTillDate || expiryDate;
            const finalImage = profileImg || existingRows[0]?.profileImage || "";

            await prisma.$executeRaw`
              UPDATE userlist
              SET name = ${userName},
                  userType = ${currentUserType},
                  provider = ${userProvider},
                  profileImage = ${finalImage},
                  accessToken = ${tokenStr},
                  accessTillDate = ${currentExpiry},
                  updatedBy = ${userEmail}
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

      // Fetch latest userType, roleId, and dynamic RBAC permissions directly from MySQL
      if (token?.email) {
        try {
          const rows = await prisma.$queryRaw`
            SELECT id, name, email, userType, roleId, provider, profileImage, accessTillDate
            FROM userlist
            WHERE LOWER(email) = LOWER(${token.email})
            LIMIT 1
          `;
          if (rows && rows.length > 0) {
            const dbUser = rows[0];
            token.userId = dbUser.id;
            token.userType = dbUser.userType || "user";
            token.provider = dbUser.provider || token.provider || "google";
            if (dbUser.profileImage) {
              token.picture = dbUser.profileImage;
            }

            // Resolve dynamic Role & RolePageAccess directly from Prisma (keeps auth.js free of circular imports)
            const envSuperAdmins = (process.env.SUPER_ADMIN_EMAILS || "")
              .split(",")
              .map((e) => e.trim().toLowerCase())
              .filter(Boolean);
            const isEnvSuperAdmin = Boolean(
              dbUser.email && envSuperAdmins.includes(String(dbUser.email).trim().toLowerCase())
            );

            let roleRecord = null;
            if (dbUser.roleId) {
              const roleRows = await prisma.$queryRaw`
                SELECT id, slug, name, isSuperAdmin, isActive, defaultLandingPath
                FROM roles
                WHERE id = ${Number(dbUser.roleId)}
                LIMIT 1
              `;
              if (roleRows?.[0] && roleRows[0].isActive) {
                roleRecord = roleRows[0];
              }
            }
            const fallbackSlug = normalizeRoleSlug(dbUser.userType || "user");
            if (!roleRecord) {
              const roleRows = await prisma.$queryRaw`
                SELECT id, slug, name, isSuperAdmin, isActive, defaultLandingPath
                FROM roles
                WHERE slug = ${fallbackSlug}
                LIMIT 1
              `;
              if (roleRows?.[0] && roleRows[0].isActive) {
                roleRecord = roleRows[0];
              }
            }

            let roleAccessKeys = [];
            if (roleRecord?.id) {
              const accessRows = await prisma.$queryRaw`
                SELECT pageKey FROM role_page_access WHERE roleId = ${Number(roleRecord.id)} AND canAccess = 1
              `;
              roleAccessKeys = (accessRows || []).map((a) => a.pageKey);
            }

            const defaultTpl =
              DEFAULT_ROLES.find((r) => r.slug === (roleRecord?.slug || fallbackSlug)) ||
              DEFAULT_ROLES.find((r) => r.slug === "user");

            const isSuperAdmin = Boolean(
              isEnvSuperAdmin || roleRecord?.isSuperAdmin || fallbackSlug === "super-admin"
            );
            const allowedPageKeys = isSuperAdmin
              ? ALL_PAGE_KEYS
              : roleRecord && roleRecord.isActive
                ? roleAccessKeys
                : defaultTpl?.pageKeys || [];

            token.roleSlug = isSuperAdmin ? "super-admin" : roleRecord?.slug || fallbackSlug;
            token.roleName = isSuperAdmin ? "Super Admin" : roleRecord?.name || defaultTpl?.name || "User";
            token.role = token.roleSlug;
            token.isSuperAdmin = isSuperAdmin;
            token.allowedPageKeys = allowedPageKeys;
            token.landingPath = resolveLandingPath(
              allowedPageKeys,
              roleRecord?.defaultLandingPath || defaultTpl?.defaultLandingPath || null,
              isSuperAdmin
            );
          } else {
            token.userType = token.userType || token.role || "user";
            token.roleSlug = normalizeRoleSlug(token.userType);
            token.role = token.roleSlug;
            token.isSuperAdmin = token.roleSlug === "super-admin";
            token.allowedPageKeys = [];
          }
        } catch (err) {
          console.warn("[Auth JWT] Could not fetch user RBAC from userlist:", err.message);
          token.userType = token.userType || token.role || "user";
          token.roleSlug = normalizeRoleSlug(token.userType);
          token.role = token.roleSlug;
          token.isSuperAdmin = token.roleSlug === "super-admin";
          token.allowedPageKeys = Array.isArray(token.allowedPageKeys) ? token.allowedPageKeys : [];
        }

        // Generate signed custom JWT containing authorization claims
        try {
          token.jwtToken = signJwtToken({
            sub: token.userId || token.sub,
            email: token.email,
            name: token.name,
            role: token.roleSlug || token.userType || "user",
            roleSlug: token.roleSlug || "user",
            userType: token.userType || "user",
            isSuperAdmin: Boolean(token.isSuperAdmin),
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
        session.user.roleSlug = token.roleSlug || normalizeRoleSlug(session.user.userType);
        session.user.role = session.user.roleSlug;
        session.user.roleName = token.roleName || session.user.roleSlug;
        session.user.isSuperAdmin = Boolean(token.isSuperAdmin);
        session.user.allowedPageKeys = Array.isArray(token.allowedPageKeys) ? token.allowedPageKeys : [];
        session.user.landingPath = token.landingPath || "/dashboard/user";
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
