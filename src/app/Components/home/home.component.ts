import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Subscription, combineLatest, of } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap, catchError } from 'rxjs/operators';
import { ProductsService } from '../../Services/products.service';
import { CartService } from '../../Services/cart.service';
import { SearchService } from '../../Services/search.service';
import { Categoria, Product } from '../../models/product.model';
import { ExternalProduct } from '../../models/external-product.model';

const MIN_TERM_LENGTH = 2;

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit, OnDestroy {
  categorias:    Categoria[] = [];
  allProducts:   Product[]   = [];
  searchTerm     = '';
  isLoading      = true;

  // Resultados del buscador combinado (propio → Channel3 si no hay propios)
  ownResults:      Product[]         = [];
  externalResults: ExternalProduct[] = [];
  /** Buscador oficial de Nike cuando la tienda no tiene lo buscado. */
  officialSearchUrl: string | null = null;
  searchLoading    = false;
  searchError      = false;

  selectedSizes: Record<string, string>  = {};
  addedToCart:   Record<string, boolean> = {};

  private subs = new Subscription();

  constructor(
    private productsService: ProductsService,
    private cartService: CartService,
    private searchService: SearchService
  ) {}

  ngOnInit(): void {
    // Refleja el término al instante en el encabezado de resultados
    this.subs.add(
      this.searchService.term$.subscribe(term => this.searchTerm = term)
    );

    // Dispara la búsqueda real contra el backend (con debounce, para no
    // llamar a Channel3 en cada tecleo) y separa propios vs externos.
    // El catchError va DENTRO del switchMap: si una búsqueda falla, solo esa
    // búsqueda se marca como error — el buscador sigue funcionando para la siguiente.
    this.subs.add(
      this.searchService.term$.pipe(
        debounceTime(400),
        distinctUntilChanged(),
        switchMap(term => {
          const q = term.trim();
          if (q.length < MIN_TERM_LENGTH) {
            this.ownResults = [];
            this.externalResults = [];
            this.officialSearchUrl = null;
            this.searchLoading = false;
            this.searchError = false;
            return of(null);
          }
          this.searchLoading = true;
          this.searchError = false;
          return this.productsService.buscar(q).pipe(
            catchError(() => of('error' as const))
          );
        })
      ).subscribe(res => {
        if (res === null) return;
        this.searchLoading = false;
        if (res === 'error') {
          this.ownResults      = [];
          this.externalResults = [];
          this.officialSearchUrl = null;
          this.searchError     = true;
          return;
        }
        this.ownResults      = res.ownProducts;
        this.externalResults = res.externalProducts;
        this.officialSearchUrl = res.officialSearchUrl ?? null;
      })
    );

    this.subs.add(
      combineLatest([
        this.productsService.getCategorias(),
        this.productsService.getProductos()
      ]).subscribe({
        next: ([categorias, productos]) => {
          this.categorias  = categorias;
          this.allProducts = productos.filter(p => p.activo);
          this.isLoading   = false;
        },
        error: () => { this.isLoading = false; }
      })
    );
  }

  ngOnDestroy(): void { this.subs.unsubscribe(); }

  get isSearching(): boolean { return this.searchTerm.length > 0; }

  get featuredProducts(): Product[] {
    return this.allProducts.filter(p => p.badge === 'new');
  }

  get bestSellers(): Product[] {
    return this.allProducts.filter(p => p.badge === 'popular');
  }

  get hasSearchResults(): boolean {
    return this.ownResults.length > 0 || this.externalResults.length > 0;
  }

  /** Reintenta la última búsqueda tras un error, sin esperar el debounce. */
  retrySearch(): void {
    const q = this.searchTerm.trim();
    if (q.length < MIN_TERM_LENGTH) return;
    this.searchLoading = true;
    this.searchError   = false;
    this.productsService.buscar(q).subscribe({
      next: res => {
        this.ownResults      = res.ownProducts;
        this.externalResults = res.externalProducts;
        this.officialSearchUrl = res.officialSearchUrl ?? null;
        this.searchLoading   = false;
      },
      error: () => {
        this.searchLoading = false;
        this.searchError   = true;
      }
    });
  }

  badgeLabel(badge: string): string {
    const map: Record<string, string> = { new: 'Nuevo', sale: 'Oferta', popular: 'Popular' };
    return map[badge] ?? badge;
  }

  addToCart(product: Product, size: string): void {
    if (!size || product.demo) return; // los productos de ejemplo no son inventario real

    if (!this.cartService.addToCart({
      id:          product.id,
      name:        product.name,
      price:       product.price,
      image:       product.image_url,
      description: product.description,
      sizes:       product.sizes,
      badge:       product.badge,
      stock:       product.stock,
    }, size)) return; // agotado o al tope de existencias
    const key = product.id + size;
    this.addedToCart[key] = true;
    setTimeout(() => { this.addedToCart[key] = false; }, 1500);
  }

  clearSearch(): void { this.searchService.clearTerm(); }
}
