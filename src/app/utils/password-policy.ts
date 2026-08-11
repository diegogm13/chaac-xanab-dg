// Política de contraseña segura — debe reflejar exactamente la validación
// del backend (IsStrongPassword en los DTOs de auth): mínimo 8 caracteres,
// una mayúscula, una minúscula, un número y un símbolo.

export const PASSWORD_POLICY_HINT =
  'Mínimo 8 caracteres, con al menos una mayúscula, una minúscula, un número y un símbolo.';

export function passwordPolicyError(password: string): string | null {
  if (password.length < 8) return `La contraseña debe tener al menos 8 caracteres.`;
  if (!/[a-z]/.test(password)) return 'La contraseña debe incluir al menos una letra minúscula.';
  if (!/[A-Z]/.test(password)) return 'La contraseña debe incluir al menos una letra mayúscula.';
  if (!/[0-9]/.test(password)) return 'La contraseña debe incluir al menos un número.';
  if (!/[^A-Za-z0-9]/.test(password)) return 'La contraseña debe incluir al menos un símbolo (ej. !@#$%).';
  return null;
}
