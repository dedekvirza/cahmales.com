import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import Google from 'next-auth/providers/google';
import { compare } from 'bcryptjs';
import { query } from '@/lib/db/client';

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: 'jwt', maxAge: 60 * 60 * 24 * 30 }, // 30 days
  pages: {
    signIn: '/auth/signin',
    error: '/auth/error',
  },
  providers: [
    Credentials({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const users = await query<{
          id: string;
          email: string;
          password_hash: string;
          full_name: string;
          is_admin: boolean;
        }>(
          'SELECT id, email, password_hash, full_name, is_admin FROM app.users WHERE email = $1 LIMIT 1',
          [credentials.email as string]
        );

        if (!users[0]) return null;

        const valid = await compare(credentials.password as string, users[0].password_hash);
        if (!valid) return null;

        return {
          id: users[0].id,
          email: users[0].email,
          name: users[0].full_name,
          isAdmin: users[0].is_admin,
        };
      },
    }),
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.isAdmin = (user as any).isAdmin;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).isAdmin = token.isAdmin;
      }
      return session;
    },
    async signIn({ user, account }) {
      // For OAuth (Google), allow sign-in even if user doesn't exist yet
      if (account?.provider === 'google') return true;
      return true;
    },
  },
});
