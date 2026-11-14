// Shared auth form validation and PocketBase error translation.

export const PASSWORD_MIN_LENGTH = 8;

export function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());
}

export function passwordChecks(password = '') {
  return {
    length: password.length >= PASSWORD_MIN_LENGTH,
    letter: /[A-Za-z]/.test(password),
    number: /\d/.test(password),
  };
}

export function isPasswordValid(password) {
  return Object.values(passwordChecks(password)).every(Boolean);
}

export function passwordStrength(password = '') {
  const checks = passwordChecks(password);
  const met = Object.values(checks).filter(Boolean).length;
  if (password.length === 0) return { score: 0, label: 'Enter a password' };
  if (met < 3) return { score: 1, label: 'Weak' };
  if (password.length >= 12) return { score: 3, label: 'Strong' };
  return { score: 2, label: 'Good' };
}

export function normalizeOtp(value) {
  return String(value || '').replace(/\D/g, '').slice(0, 6);
}

export function isValidOtp(value) {
  return /^\d{6}$/.test(String(value || ''));
}

export function authErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;

  const status = error.status || error.response?.status;
  const message = String(error.response?.message || error.message || '');
  const fieldError =
    error.response?.data && typeof error.response.data === 'object'
      ? Object.values(error.response.data).find((value) => value?.message)?.message
      : null;

  if (status === 429) {
    return 'Too many attempts. Wait a minute and try again.';
  }
  if (/Failed to authenticate/i.test(message)) {
    return 'Incorrect email or password.';
  }
  if (/not verified|verify your email|verification/i.test(message)) {
    return 'Verify your email address before signing in.';
  }
  if (/token/i.test(message) && /invalid|expired|already|used/i.test(message)) {
    return 'That link is invalid or has expired. Request a new one.';
  }
  if (/Failed to send email|smtp|mail server|sendmail/i.test(message)) {
    return 'Email delivery is not configured yet. Contact your administrator.';
  }
  if (/Failed to fetch|NetworkError|ECONNREFUSED|Load failed/i.test(message)) {
    return 'Cannot reach the server. Check your connection and try again.';
  }
  if (status === 403 || /not authorized|superuser/i.test(message)) {
    return "You don't have permission to do that.";
  }

  return fieldError || message || fallback;
}
