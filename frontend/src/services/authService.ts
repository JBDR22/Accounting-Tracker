const AUTH_API_URL = 'http://localhost:5000/api/auth';

interface AuthUser {
  id: number;
  fullName: string;
  email: string;
  role: string;
  createdAt: string;
}

interface AuthResponse {
  message: string;
  token: string;
  user: AuthUser;
}

async function requestAuth(path: string, body: Record<string, string>): Promise<AuthResponse> {
  let response: Response;

  try {
    response = await fetch(`${AUTH_API_URL}/${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Unable to connect to the server. Please try again.');
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.error || 'Server error. Please try again.');
  }

  return data as AuthResponse;
}

export const authService = {
  login(email: string, password: string) {
    return requestAuth('login', { email, password });
  },

  register(fullName: string, email: string, password: string) {
    return requestAuth('register', { fullName, email, password });
  },

  saveAuth(auth: AuthResponse) {
    localStorage.setItem('token', auth.token);
  },
};
