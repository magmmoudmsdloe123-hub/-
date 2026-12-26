const OWNER_KEY = 'fathalla_owner_auth_v1';
const SALT = 'daleelak_cart_v1:';

export interface OwnerAuthConfig {
  username: string;
  passwordHash: string;
  isDefault: boolean;
  autoLockOnLeave: boolean;
}

async function sha256Hex(input: string): Promise<string> {
  const salted = `${SALT}${input}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(salted);
    const buffer = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Minimal deterministic fallback for non-HTTPS local contexts
  let h = 2166136261;
  for (let i = 0; i < salted.length; i++) {
    h ^= salted.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fb-${(h >>> 0).toString(16)}`;
}

export async function getOwnerConfig(): Promise<OwnerAuthConfig> {
  try {
    const raw = window.localStorage.getItem(OWNER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<OwnerAuthConfig>;
      if (parsed.username && parsed.passwordHash) {
        return {
          username: parsed.username,
          passwordHash: parsed.passwordHash,
          isDefault: Boolean(parsed.isDefault),
          autoLockOnLeave: parsed.autoLockOnLeave !== false,
        };
      }
    }
  } catch {
    // ignore storage errors
  }

  return {
    username: 'admin',
    passwordHash: await sha256Hex('1234'),
    isDefault: true,
    autoLockOnLeave: true,
  };
}

export function saveOwnerConfig(config: OwnerAuthConfig): void {
  try {
    window.localStorage.setItem(OWNER_KEY, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}

export async function verifyOwnerCredentials(
  username: string,
  password: string,
): Promise<{ ok: boolean; config: OwnerAuthConfig }> {
  const config = await getOwnerConfig();
  const hash = await sha256Hex(password);
  const ok =
    username.trim().toLowerCase() === config.username.trim().toLowerCase() &&
    hash === config.passwordHash;
  return { ok, config };
}

export async function updateOwnerCredentials(
  currentPassword: string,
  newUsername: string,
  newPassword: string,
): Promise<{ ok: boolean; errorAr?: string; errorEn?: string; config?: OwnerAuthConfig }> {
  const current = await getOwnerConfig();
  const currentHash = await sha256Hex(currentPassword);
  if (currentHash !== current.passwordHash) {
    return {
      ok: false,
      errorAr: 'كلمة المرور / الرمز الحالي غير صحيح.',
      errorEn: 'Current password / PIN is incorrect.',
    };
  }

  const trimmedUser = newUsername.trim();
  if (trimmedUser.length < 3) {
    return {
      ok: false,
      errorAr: 'يجب أن يكون اسم المالك 3 أحرف على الأقل.',
      errorEn: 'Owner username must be at least 3 characters.',
    };
  }

  let nextHash = current.passwordHash;
  let nextIsDefault = current.isDefault;
  if (newPassword.trim().length > 0) {
    if (newPassword.trim().length < 4) {
      return {
        ok: false,
        errorAr: 'يجب أن لا يقل الرمز الجديد عن 4 أحرف أو أرقام.',
        errorEn: 'New password / PIN must be at least 4 characters.',
      };
    }
    nextHash = await sha256Hex(newPassword.trim());
    nextIsDefault = false;
  }

  const updated: OwnerAuthConfig = {
    ...current,
    username: trimmedUser,
    passwordHash: nextHash,
    isDefault: nextIsDefault,
  };
  saveOwnerConfig(updated);
  return { ok: true, config: updated };
}
