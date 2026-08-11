import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ContactoService } from '../../Services/contacto.service';

@Component({
  selector: 'app-contacto',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './contacto.component.html',
  styleUrl: './contacto.component.css'
})
export class ContactoComponent {
  nombre  = '';
  email   = '';
  asunto  = '';
  mensaje = '';

  errorMsg   = '';
  successMsg = '';
  loading    = false;

  constructor(private contactoService: ContactoService) {}

  onSubmit(): void {
    this.errorMsg   = '';
    this.successMsg = '';

    if (!this.nombre.trim() || !this.email.trim() || !this.asunto.trim() || !this.mensaje.trim()) {
      this.errorMsg = 'Por favor completa todos los campos.';
      return;
    }
    if (this.mensaje.trim().length < 10) {
      this.errorMsg = 'Cuéntanos un poco más — el mensaje debe tener al menos 10 caracteres.';
      return;
    }

    this.loading = true;
    this.contactoService.enviar({
      nombre:  this.nombre.trim(),
      email:   this.email.trim(),
      asunto:  this.asunto.trim(),
      mensaje: this.mensaje.trim(),
    }).subscribe({
      next: (res) => {
        this.loading    = false;
        this.successMsg = res.message;
        this.nombre = this.email = this.asunto = this.mensaje = '';
      },
      error: (err) => {
        this.loading  = false;
        this.errorMsg = err?.error?.message ?? 'No pudimos enviar tu mensaje. Intenta más tarde.';
      }
    });
  }
}
