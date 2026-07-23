const AUTH_API_URL = 'http://localhost:5000/api/auth';

interface AuthUser {
  id: number;
  fullName: string;
  email: string;
  role: string;
  createdAt: string;
}

export interface AuthResponse {
  message: string;
  token: string;
  user: AuthUser;
}

async function requestAuth(path: string, body: Record<string, string>): Promise<unknown> {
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

  return data;
}

function isJwt(token: unknown): token is string {
  return typeof token === 'string'
    && token.split('.').length === 3
    && token.split('.').every(Boolean);
}

function requireAuthResponse(data: unknown): AuthResponse {
  if (
    typeof data !== 'object'
    || data === null
    || !isJwt((data as Partial<AuthResponse>).token)
    || typeof (data as Partial<AuthResponse>).user !== 'object'
    || (data as Partial<AuthResponse>).user === null
  ) {
    throw new Error('The server did not return a valid authentication token.');
  }

  return data as AuthResponse;
}

export const authService = {
  async login(email: string, password: string) {
    const data = await requestAuth('login', { email, password });
    return requireAuthResponse(data);
  },

  async register(fullName: string, email: string, password: string) {
    const data = await requestAuth('register', { fullName, email, password });

    // Older local backend processes may still return only { message, user }.
    // Registration has succeeded in that case, so use the known-good login
    // endpoint to obtain the token rather than storing an undefined value.
    if (
      typeof data === 'object'
      && data !== null
      && !isJwt((data as Partial<AuthResponse>).token)
      && typeof (data as Partial<AuthResponse>).user === 'object'
      && (data as Partial<AuthResponse>).user !== null
    ) {
      return this.login(email, password);
    }

    return requireAuthResponse(data);
  },

  saveToken(token: string) {
    if (!isJwt(token)) {
      throw new Error('Cannot save an invalid authentication token.');
    }

    localStorage.setItem('token', token);
  },
};
