import { useState } from 'react';
import { authService } from '../services/authService';
import { AuthShell, ErrorMessage } from './Login';

interface SignupProps {
  onSignup: () => void;
  onShowLogin: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Signup({ onSignup, onShowLogin }: SignupProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const normalizedEmail = email.trim();

    if (!fullName.trim() || !normalizedEmail || !password || !confirmPassword) {
      setError('Please complete all fields.');
      return;
    }
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setError('');
    setIsSubmitting(true);

    try {
      const auth = await authService.register(fullName, normalizedEmail, password);
      authService.saveToken(auth.token);
      onSignup();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred during signup.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell subtitle="Create an account for local access.">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <ErrorMessage message={error} />}

        <Field id="signup-name" label="Name" type="text" value={fullName} onChange={setFullName} autoComplete="name" />
        <Field id="signup-email" label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" />
        <Field id="signup-password" label="Password" type="password" value={password} onChange={setPassword} autoComplete="new-password" />
        <Field id="signup-confirm-password" label="Confirm Password" type="password" value={confirmPassword} onChange={setConfirmPassword} autoComplete="new-password" />

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-[#0F2D52] hover:bg-[#F4C542] text-white hover:text-[#0F2D52] font-semibold py-3 px-4 rounded-lg transition-all duration-300 shadow-sm mt-4 disabled:opacity-60"
        >
          {isSubmitting ? 'Creating Account...' : 'Sign Up'}
        </button>
      </form>

      <p className="text-sm text-center text-[#333333]/70 mt-6">
        Already have an account?{' '}
        <button type="button" onClick={onShowLogin} className="font-medium text-[#0F2D52] hover:text-[#B38B00]">
          Log in
        </button>
      </p>
    </AuthShell>
  );
}

interface FieldProps {
  id: string;
  label: string;
  type: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
}

function Field({ id, label, type, value, onChange, autoComplete }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-[#333333] mb-1">{label}</label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all"
        autoComplete={autoComplete}
        required
      />
    </div>
  );
}
