import type { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { getDb } from './db';
import bcrypt from 'bcryptjs';

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        action: { label: 'Action', type: 'text' },
        name: { label: 'Name', type: 'text' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        try {
          const db = await getDb();
          const users = db.collection('users');

          if (credentials.action === 'register') {
            const existingUser = await users.findOne({ email: credentials.email });
            if (existingUser) {
              throw new Error('User already exists');
            }

            const hashedPassword = await bcrypt.hash(credentials.password, 12);
            const result = await users.insertOne({
              email: credentials.email,
              name: credentials.name || 'User',
              password: hashedPassword,
              createdAt: new Date(),
            });

            return {
              id: result.insertedId.toString(),
              email: credentials.email,
              name: credentials.name || 'User',
            };
          } else {
            const user = await users.findOne({ email: credentials.email });
            if (!user || !await bcrypt.compare(credentials.password, user.password)) {
              return null;
            }

            return {
              id: user._id.toString(),
              email: user.email,
              name: user.name,
            };
          }
        } catch (error) {
          console.error('Auth error:', error);
          return null;
        }
      },
    }),
  ],
  session: { strategy: 'jwt' },
  secret: process.env.NEXTAUTH_SECRET,
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.user = { id: user.id, name: user.name, email: user.email };
      }
      return token;
    },
    async session({ session, token }) {
      if (token?.user) {
        (session as any).user = token.user as any;
      }
      return session;
    },
  },
  pages: {
    signIn: '/auth',
  },
};