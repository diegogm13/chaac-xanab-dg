import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface ContactoForm {
  nombre:  string;
  email:   string;
  asunto:  string;
  mensaje: string;
}

@Injectable({ providedIn: 'root' })
export class ContactoService {
  private readonly http = inject(HttpClient);

  enviar(form: ContactoForm): Observable<{ message: string }> {
    return this.http.post<{ message: string }>('/api/contacto', form);
  }
}
