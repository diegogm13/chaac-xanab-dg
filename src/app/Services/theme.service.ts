import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

const STORAGE_KEY = 'chaac-xanab-theme';
const TOAST_CLASS = 'theme-toast';

/**
 * Modo oscuro implementado con la API nativa del DOM (no bindings de Angular):
 * selecciona <html> y el toast existente, modifica clases, crea y elimina
 * el elemento del aviso, todo en respuesta al clic del usuario.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  get isDark(): boolean {
    if (!this.isBrowser) return false;
    return document.documentElement.classList.contains('dark-mode');
  }

  /** Aplica el tema guardado en localStorage o, si no hay, el preferido por el sistema. */
  init(): void {
    if (!this.isBrowser) return;
    const guardado = localStorage.getItem(STORAGE_KEY);
    const prefiereOscuro = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const oscuro = guardado ? guardado === 'dark' : prefiereOscuro;
    this.aplicar(oscuro);
  }

  /** Alterna el tema; devuelve el nuevo estado para que el componente actualice su ícono. */
  toggle(): boolean {
    if (!this.isBrowser) return false;
    const nuevoEstado = !this.isDark;
    this.aplicar(nuevoEstado);
    this.mostrarAviso(nuevoEstado);
    return nuevoEstado;
  }

  private aplicar(oscuro: boolean): void {
    // Seleccionar el elemento raíz del documento y modificar su clase
    document.documentElement.classList.toggle('dark-mode', oscuro);
    localStorage.setItem(STORAGE_KEY, oscuro ? 'dark' : 'light');
  }

  private mostrarAviso(oscuro: boolean): void {
    // Elimina un aviso previo si el usuario alternó varias veces seguidas
    document.querySelector(`.${TOAST_CLASS}`)?.remove();

    // Crear un elemento nuevo y agregarlo al DOM
    const toast = document.createElement('div');
    toast.className = TOAST_CLASS;
    toast.textContent = oscuro ? '🌙 Modo oscuro activado' : '☀️ Modo claro activado';
    document.body.appendChild(toast);

    // Actualiza la interfaz eliminando el elemento después de un momento
    setTimeout(() => toast.remove(), 1800);
  }
}
