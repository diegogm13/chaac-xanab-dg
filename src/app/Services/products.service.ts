import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Product, Categoria } from '../models/product.model';
import { ExternalProduct } from '../models/external-product.model';

export interface BusquedaResponse {
  ownProducts: Product[];
  externalProducts: ExternalProduct[];
  /** Solo si la tienda no tiene el producto: buscador oficial de Nike con la misma consulta. */
  officialSearchUrl?: string;
  /** Qué motor resolvió la búsqueda propia — informativo, no afecta el diseño. */
  motor?: 'elasticsearch' | 'supabase';
}

@Injectable({ providedIn: 'root' })
export class ProductsService {
  private readonly http = inject(HttpClient);

  getCategorias(): Observable<Categoria[]> {
    return this.http.get<Categoria[]>('/api/categorias');
  }

  getProductos(filters?: { categoria?: string; badge?: string }): Observable<Product[]> {
    let params = new HttpParams();
    if (filters?.categoria) params = params.set('categoria_slug', filters.categoria);
    if (filters?.badge)     params = params.set('badge', filters.badge);
    return this.http.get<Product[]>('/api/productos', { params });
  }

  getProducto(id: string): Observable<Product> {
    return this.http.get<Product>(`/api/productos/${id}`);
  }

  /** Busca en el catálogo propio; si no hay resultados, el backend consulta Channel3. */
  buscar(q: string): Observable<BusquedaResponse> {
    const params = new HttpParams().set('q', q);
    return this.http.get<BusquedaResponse>('/api/busqueda', { params });
  }
}
