import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AuthService, UserProfile } from '../../Services/auth.service';
import { WebAuthnService } from '../../Services/webauthn.service';
import { DireccionUsuario } from '../../models/product.model';
import { passwordPolicyError, PASSWORD_POLICY_HINT } from '../../utils/password-policy';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './perfil.component.html',
  styleUrl: './perfil.component.css'
})
export class PerfilComponent implements OnInit {
  profile: UserProfile | null = null;
  isLoading = true;

  // Editar perfil
  editName  = '';
  editEmail = '';
  profileMsg  = '';
  profileError = '';
  savingProfile = false;

  // Cambiar contraseña
  currentPassword = '';
  newPassword     = '';
  confirmNewPwd   = '';
  passwordMsg     = '';
  passwordError   = '';
  savingPassword  = false;
  readonly passwordHint = PASSWORD_POLICY_HINT;

  // Dirección
  direccion: DireccionUsuario = {
    calle: '', numero_ext: '', colonia: '', ciudad: '', estado: '', codigo_postal: '', pais: 'México'
  };
  addressMsg   = '';
  addressError = '';
  savingAddress = false;

  // Huella digital
  biometricSupported  = false;
  biometricLoading    = false;
  biometricRegistered = false;
  biometricMsg        = '';
  biometricError      = '';
  biometricDate: string | null = null;

  constructor(
    private authService: AuthService,
    private webAuthn: WebAuthnService,
  ) {}

  async ngOnInit(): Promise<void> {
    this.authService.getMe().subscribe({
      next: (profile) => {
        this.profile   = profile;
        this.editName  = profile.name;
        this.editEmail = profile.email;
        this.isLoading = false;
      },
      error: () => { this.isLoading = false; }
    });

    this.authService.getDireccion().subscribe({
      next: (dir: any) => { if (dir) this.direccion = dir; },
      error: () => {}
    });

    this.biometricSupported = await this.webAuthn.isSupported();
    if (this.biometricSupported) await this.cargarEstadoHuella();
  }

  /** Consulta al servidor si ya hay una huella registrada para mostrar el estado correcto. */
  private async cargarEstadoHuella(): Promise<void> {
    try {
      const e = await this.webAuthn.estado();
      this.biometricRegistered = e.registrada;
      this.biometricDate = e.creada ?? null;
    } catch {
      // Si no se puede consultar, se deja el botón para activarla.
    }
  }

  /** Mensaje del servidor (si lo hay) en lugar de un texto genérico. */
  private mensajeServidor(err: any, porDefecto: string): string {
    const m = err?.error?.message;
    if (Array.isArray(m) && m.length) return String(m[0]);
    return typeof m === 'string' && m ? m : porDefecto;
  }

  saveProfile(): void {
    this.profileMsg = '';
    this.profileError = '';
    this.savingProfile = true;
    this.authService.updateMe({ name: this.editName, email: this.editEmail }).subscribe({
      next: (updated) => {
        this.profile!.name  = updated.name;
        this.profile!.email = updated.email;
        this.profileMsg     = 'Perfil actualizado correctamente.';
        this.savingProfile  = false;
      },
      error: () => {
        this.profileError  = 'Error al actualizar perfil.';
        this.savingProfile = false;
      }
    });
  }

  savePassword(): void {
    this.passwordMsg = '';
    this.passwordError = '';
    if (this.newPassword !== this.confirmNewPwd) {
      this.passwordError = 'Las contraseñas no coinciden.';
      return;
    }
    const policyError = passwordPolicyError(this.newPassword);
    if (policyError) {
      this.passwordError = policyError;
      return;
    }
    this.savingPassword = true;
    this.authService.changePassword(this.currentPassword, this.newPassword).subscribe({
      next: () => {
        this.passwordMsg    = 'Contraseña actualizada.';
        this.currentPassword = '';
        this.newPassword     = '';
        this.confirmNewPwd   = '';
        this.savingPassword  = false;
      },
      error: (err) => {
        this.passwordError  = err?.error?.message ?? 'Contraseña actual incorrecta.';
        this.savingPassword = false;
      }
    });
  }

  saveAddress(): void {
    this.addressMsg = '';
    this.addressError = '';
    this.savingAddress = true;
    // Solo los campos que acepta el backend: la dirección cargada de la base trae id, user_id
    // y fechas, y el servidor rechaza (400) cualquier campo extra.
    const d = this.direccion;
    const payload: DireccionUsuario = {
      calle: (d.calle ?? '').trim(),
      numero_ext: (d.numero_ext ?? '').trim(),
      ...(d.numero_int?.trim() ? { numero_int: d.numero_int.trim() } : {}),
      colonia: (d.colonia ?? '').trim(),
      ciudad: (d.ciudad ?? '').trim(),
      estado: (d.estado ?? '').trim(),
      codigo_postal: (d.codigo_postal ?? '').trim(),
      pais: d.pais || 'México',
    };
    this.authService.saveDireccion(payload).subscribe({
      next: () => {
        this.addressMsg   = 'Dirección guardada.';
        this.savingAddress = false;
      },
      error: (err) => {
        this.addressError  = this.mensajeServidor(err, 'Error al guardar dirección.');
        this.savingAddress = false;
      }
    });
  }

  async registerBiometric(): Promise<void> {
    if (!this.profile) return;
    this.biometricMsg   = '';
    this.biometricError = '';
    this.biometricLoading = true;
    try {
      await this.webAuthn.register(this.profile.email, this.profile.name);
      this.biometricRegistered = true;
      this.biometricDate = new Date().toISOString();
      this.biometricMsg = 'Huella registrada. Ya puedes iniciar sesión con ella.';
    } catch (err: any) {
      if (err?.status === 409) {
        // Ya tenía una huella: se muestra como activa en lugar de un error.
        this.biometricRegistered = true;
        this.biometricMsg = 'Ya tienes una huella registrada en tu cuenta.';
        await this.cargarEstadoHuella();
      } else if (err?.name === 'NotAllowedError') {
        this.biometricError = 'Registro cancelado o tiempo agotado.';
      } else if (err?.name === 'InvalidStateError') {
        this.biometricError = 'Este dispositivo ya tiene una huella registrada para esta cuenta.';
      } else {
        this.biometricError = this.mensajeServidor(err, 'No se pudo registrar la huella. Inténtalo de nuevo.');
      }
    } finally {
      this.biometricLoading = false;
    }
  }

  async removeBiometric(): Promise<void> {
    this.biometricMsg = '';
    this.biometricError = '';
    this.biometricLoading = true;
    try {
      await this.webAuthn.eliminar();
      this.biometricRegistered = false;
      this.biometricDate = null;
      this.biometricMsg = 'Huella eliminada. Puedes volver a registrarla cuando quieras.';
    } catch (err: any) {
      this.biometricError = this.mensajeServidor(err, 'No se pudo quitar la huella. Inténtalo de nuevo.');
    } finally {
      this.biometricLoading = false;
    }
  }
}
