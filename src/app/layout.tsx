import './globals.css';
import { AuthProvider } from '@/components/providers/auth-provider';
import { ErrorBoundary } from '@/components/error-boundary';
import { ConsoleLogger } from '@/components/console-logger';

export const metadata = {
  title: 'AI Knowledge Hub',
  description: 'Upload documents and query them using AI-powered natural language search',
  icons: {
    icon: 'https://images.pexels.com/photos/159711/books-bookstore-book-reading-159711.jpeg?auto=compress&cs=tinysrgb&w=32&h=32&fit=crop&crop=center',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <ErrorBoundary>
          <AuthProvider>
            <ConsoleLogger />
            {children}
          </AuthProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}