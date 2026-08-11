import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Product, Compra, Categoria } from '../models/product.model';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  activo: boolean;
  deleted_at: string | null;
  created_at: string;
}

export interface Role {
  id: string;
  nombre: string;
  descripcion?: string;
  created_at: string;
}

export interface Permiso {
  id: string;
  codigo: string;
  descripcion?: string;
}

export interface BitacoraEntry {
  id: string;
  usuario_id: string | null;
  usuario_email: string | null;
  accion: string;
  detalle: string | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export interface BitacoraPage {
  data: BitacoraEntry[];
  total: number;
  page: number;
  limit: number;
}

export interface BitacoraFiltros {
  accion?: string;
  page?: number;
  limit?: number;
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly BASE = '/api/admin';

  // ─── Productos ───────────────────────────────────────────────────────────────
  getProductos(): Observable<Product[]> {
    return this.http.get<Product[]>(`${this.BASE}/productos`);
  }

  createProducto(form: FormData): Observable<Product> {
    return this.http.post<Product>(`${this.BASE}/productos`, form);
  }

  updateProducto(id: string, form: FormData): Observable<Product> {
    return this.http.put<Product>(`${this.BASE}/productos/${id}`, form);
  }

  deleteProducto(id: string): Observable<void> {
    return this.http.delete<void>(`${this.BASE}/productos/${id}`);
  }

  ajustarStock(id: string, delta: number): Observable<Product> {
    return this.http.put<Product>(`${this.BASE}/productos/${id}/stock`, { delta });
  }

  // ─── Compras ─────────────────────────────────────────────────────────────────
  getCompras(): Observable<Compra[]> {
    return this.http.get<Compra[]>(`${this.BASE}/compras`);
  }

  updateCompraStatus(id: string, status: string): Observable<Compra> {
    return this.http.put<Compra>(`${this.BASE}/compras/${id}/status`, { status });
  }

  // ─── Usuarios ────────────────────────────────────────────────────────────────
  getUsuarios(): Observable<AdminUser[]> {
    return this.http.get<AdminUser[]>(`${this.BASE}/usuarios`);
  }

  createUsuario(data: { name: string; email: string; password: string; role: string }): Observable<AdminUser> {
    return this.http.post<AdminUser>(`${this.BASE}/usuarios`, data);
  }

  updateUsuario(id: string, data: { name?: string; email?: string; role?: string }): Observable<AdminUser> {
    return this.http.put<AdminUser>(`${this.BASE}/usuarios/${id}`, data);
  }

  deleteUsuario(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.BASE}/usuarios/${id}`);
  }

  setUsuarioEstado(id: string, activo: boolean): Observable<AdminUser> {
    return this.http.patch<AdminUser>(`${this.BASE}/usuarios/${id}/estado`, { activo });
  }

  changeUsuarioPassword(id: string, newPassword: string): Observable<{ message: string }> {
    return this.http.patch<{ message: string }>(`${this.BASE}/usuarios/${id}/password`, { newPassword });
  }

  // ─── Roles y permisos ────────────────────────────────────────────────────────
  getRoles(): Observable<Role[]> {
    return this.http.get<Role[]>(`${this.BASE}/roles`);
  }

  createRole(data: { nombre: string; descripcion?: string }): Observable<Role> {
    return this.http.post<Role>(`${this.BASE}/roles`, data);
  }

  getPermisos(): Observable<Permiso[]> {
    return this.http.get<Permiso[]>(`${this.BASE}/permisos`);
  }

  getPermisosByRole(roleId: string): Observable<Permiso[]> {
    return this.http.get<Permiso[]>(`${this.BASE}/roles/${roleId}/permisos`);
  }

  updateRolePermisos(roleId: string, permisoIds: string[]): Observable<Permiso[]> {
    return this.http.put<Permiso[]>(`${this.BASE}/roles/${roleId}/permisos`, { permisoIds });
  }

  // ─── Bitácora ────────────────────────────────────────────────────────────────
  getBitacora(filtros: BitacoraFiltros = {}): Observable<BitacoraPage> {
    let params = new HttpParams();
    if (filtros.accion) params = params.set('accion', filtros.accion);
    if (filtros.page)   params = params.set('page', filtros.page);
    if (filtros.limit)  params = params.set('limit', filtros.limit);
    return this.http.get<BitacoraPage>(`${this.BASE}/bitacora`, { params });
  }

  // ─── Categorías ──────────────────────────────────────────────────────────────
  getCategorias(): Observable<Categoria[]> {
    return this.http.get<Categoria[]>('/api/categorias');
  }

  createCategoria(form: FormData): Observable<Categoria> {
    return this.http.post<Categoria>(`${this.BASE}/categorias`, form);
  }

  updateCategoria(id: string, form: FormData): Observable<Categoria> {
    return this.http.put<Categoria>(`${this.BASE}/categorias/${id}`, form);
  }

  deleteCategoria(id: string): Observable<void> {
    return this.http.delete<void>(`${this.BASE}/categorias/${id}`);
  }
}
