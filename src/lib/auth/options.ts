import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import GitHubProvider from "next-auth/providers/github";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateUniqueUserId } from "./unique-id";
import type { AuthProvider } from "@/lib/supabase/types";

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
      allowDangerousEmailAccountLinking: true,
      authorization: {
        params: {
          prompt: "select_account",
          access_type: "offline",
          response_type: "code",
        },
      },
    }),
    GitHubProvider({
      clientId: process.env.GITHUB_ID || "",
      clientSecret: process.env.GITHUB_SECRET || "",
      allowDangerousEmailAccountLinking: true,
      authorization: {
        params: {
          scope: "read:user user:email",
        },
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  pages: {
    signIn: "/auth/signin",
    error: "/auth/signin",
  },
  callbacks: {
    async redirect({ url, baseUrl }) {
      if (url.startsWith("/") && !url.startsWith("//")) {
        return `${baseUrl}${url}`;
      }
      try {
        const target = new URL(url);
        const base = new URL(baseUrl);
        if (target.origin === base.origin) {
          return url;
        }
        // Allow same hostname on different local ports (e.g. localhost:3098 vs NEXTAUTH_URL localhost:3000)
        if (target.hostname === base.hostname && target.hostname === "localhost") {
          return url;
        }
      } catch {
        // Fallback to baseUrl
      }
      return baseUrl;
    },

    async signIn({ user, account, profile }) {
      if (!user.email && account?.provider === "github") {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const ghLogin = (profile as any)?.login || user.id;
        user.email = `${ghLogin}@users.noreply.github.com`;
      }

      if (!user.email) return false;

      try {
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

        if (!supabaseUrl || !serviceKey) {
          return true;
        }

        const adminClient = createAdminClient();
        const provider: AuthProvider =
          account?.provider === "github" ? "github" : "google";
        const providerId = account?.providerAccountId || user.id;

        const { data: existingUser } = await adminClient
          .from("users")
          .select("id, unique_user_id")
          .eq("email", user.email)
          .maybeSingle();

        if (!existingUser) {
          const uniqueUserId = await generateUniqueUserId(adminClient);
          const { data: newUser, error: insertError } = await adminClient
            .from("users")
            .insert({
              email: user.email,
              auth_provider: provider,
              auth_provider_id: providerId,
              unique_user_id: uniqueUserId,
            })
            .select("id")
            .single();

          if (insertError) {
            console.error("Error creating user record in Supabase:", insertError);
            return true;
          }

          if (newUser) {
            await adminClient.from("user_profiles").insert({
              user_id: newUser.id,
              full_name: user.name || null,
              extra_fields: {},
            });
          }
        }

        return true;
      } catch (err) {
        console.error("Error during NextAuth signIn callback:", err);
        return true;
      }
    },

    async jwt({ token, user, account }) {
      if (account?.provider) {
        token.authProvider = account.provider;
      }

      if (user) {
        token.id = user.id;
        token.email = user.email || undefined;
        token.name = user.name || undefined;

        try {
          const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
          const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

          if (supabaseUrl && serviceKey && user.email) {
            const adminClient = createAdminClient();
            const { data: dbUser } = await adminClient
              .from("users")
              .select("id, unique_user_id, auth_provider")
              .eq("email", user.email)
              .maybeSingle();

            if (dbUser) {
              token.id = dbUser.id;
              token.uniqueUserId = dbUser.unique_user_id;
              token.authProvider = dbUser.auth_provider;
            }
          }
        } catch {
          // Do not invent ephemeral uniqueUserId when database lookup fails
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = (token.id as string) || "";
        session.user.uniqueUserId = token.uniqueUserId || undefined;
        session.user.authProvider = token.authProvider || undefined;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
