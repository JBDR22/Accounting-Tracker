import { useState } from 'react';
import { Building2 } from 'lucide-react';
import { authService } from '../services/authService';

interface LoginProps {
  onLogin: () => void;
  onShowSignup: () => void;
}

export default function Login({ onLogin, onShowSignup }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setError('');
    setIsSubmitting(true);

    try {
      const auth = await authService.login(email, password);
      authService.saveToken(auth.token);
      onLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred during login.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell subtitle="Please sign in to continue.">
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && <ErrorMessage message={error} />}

        <div>
          <label htmlFor="login-email" className="block text-sm font-medium text-[#333333] mb-1">Email</label>
          <input
            id="login-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all"
            placeholder="Enter your email"
            autoComplete="email"
            required
          />
        </div>

        <div>
          <label htmlFor="login-password" className="block text-sm font-medium text-[#333333] mb-1">Password</label>
          <input
            id="login-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all"
            placeholder="Enter your password"
            autoComplete="current-password"
            required
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-[#0F2D52] hover:bg-[#F4C542] text-white hover:text-[#0F2D52] font-semibold py-3 px-4 rounded-lg transition-all duration-300 shadow-sm mt-4 flex justify-center items-center disabled:opacity-60"
        >
          {isSubmitting ? 'Signing In...' : 'Sign In'}
        </button>
      </form>

      <p className="text-sm text-center text-[#333333]/70 mt-6">
        Don&apos;t have an account?{' '}
        <button type="button" onClick={onShowSignup} className="font-medium text-[#0F2D52] hover:text-[#B38B00]">
          Sign up
        </button>
      </p>
    </AuthShell>
  );
}

export function AuthShell({ subtitle, children }: { subtitle: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#F5F7FA] flex items-center justify-center p-4 font-sans text-[#333333] relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-[#0F2D52]/5 to-transparent pointer-events-none" />
      <div className="bg-white w-full max-w-md p-10 rounded-[12px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] z-10">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-[#0F2D52] rounded-xl flex items-center justify-center mb-4 shadow-md">
            <Building2 className="text-white w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-[#0F2D52] text-center">Procurement Monitoring System</h1>
          <p className="text-[#333333]/70 text-sm mt-2 text-center">{subtitle}</p>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ErrorMessage({ message }: { message: string }) {
  return (
    <div role="alert" className="p-3 bg-red-50 border border-red-100 text-[#C62828] text-sm rounded-lg">
      {message}
    </div>
  );
}
