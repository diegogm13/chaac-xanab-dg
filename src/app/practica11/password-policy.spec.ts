// Práctica 11 — White Box del SITIO WEB: método de VALIDACIÓN
// src/app/utils/password-policy.ts → passwordPolicyError()
//
// Grafo: 5 decisiones en cascada (if … return) → V(G) = 6, 6 caminos:
//   P1 D1 longitud < 8      P2 D2 sin minúscula   P3 D3 sin mayúscula
//   P4 D4 sin número        P5 D5 sin símbolo     P6 todo cumple → null
import { PASSWORD_POLICY_HINT, passwordPolicyError } from '../utils/password-policy';

describe('passwordPolicyError() — caminos independientes', () => {
  it('P1 D1=V  "" (vacía) → error de longitud', () => {
    expect(passwordPolicyError('')).toContain('al menos 8 caracteres');
  });

  it('P1 D1=V  7 caracteres (límite − 1) → error de longitud', () => {
    expect(passwordPolicyError('Ab#4567')).toContain('al menos 8 caracteres');
  });

  it('D1=F  8 caracteres (límite) → pasa la longitud', () => {
    expect(passwordPolicyError('Ab#45678')).toBeNull();
  });

  it('P2 D2=V  sin minúscula', () => {
    expect(passwordPolicyError('CHAAC#2026')).toContain('minúscula');
  });

  it('P3 D3=V  sin mayúscula', () => {
    expect(passwordPolicyError('chaac#2026')).toContain('mayúscula');
  });

  it('P4 D4=V  sin número', () => {
    expect(passwordPolicyError('Chaac#Xanab')).toContain('número');
  });

  it('P5 D5=V  sin símbolo', () => {
    expect(passwordPolicyError('Chaac2026')).toContain('símbolo');
  });

  it('P6 todas F → null', () => {
    expect(passwordPolicyError('Chaac#2026')).toBeNull();
  });

  it('el orden de las decisiones define qué error se informa primero', () => {
    // Falla longitud Y minúscula: sólo se reporta la primera regla.
    expect(passwordPolicyError('AB1#')).toContain('8 caracteres');
  });

  it('espacio y acentos cuentan como símbolo (igual que IsStrongPassword y la app móvil)', () => {
    expect(passwordPolicyError('Chaac 2026')).toBeNull();
    expect(passwordPolicyError('Chaacñ2026')).toBeNull();
  });

  it('el texto de ayuda menciona las 5 reglas', () => {
    for (const r of ['8 caracteres', 'mayúscula', 'minúscula', 'número', 'símbolo']) {
      expect(PASSWORD_POLICY_HINT).toContain(r);
    }
  });
});
