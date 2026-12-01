import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { CartService, CartItem } from '../../Services/cart.service';
import { AuthService } from '../../Services/auth.service';
import { ComprasService } from '../../Services/compras.service';

@Component({
  selector: 'app-carrito',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './carrito.component.html',
  styleUrl: './carrito.component.css'
})
export class CarritoComponent implements OnInit, OnDestroy {
  items:      CartItem[] = [];
  isLoggedIn  = false;
  isCheckingOut = false;
  errorMsg    = '';

  // Dirección de envío requerida para confirmar compra
  direccion = {
    calle:          '',
    numero_ext:     '',
    numero_int:     '',
    colonia:        '',
    ciudad:         '',
    estado:         '',
    codigo_postal:  '',
    pais:           'México'
  };

  private sub!: Subscription;

  constructor(
    public  cartService:   CartService,
    public  authService:   AuthService,
    private comprasService: ComprasService,
    private router:        Router
  ) {}

  ngOnInit(): void {
    this.isLoggedIn = this.authService.isLoggedIn();
    this.sub = this.cartService.cart$.subscribe(items => this.items = items);
    if (this.isLoggedIn) this.precargarDireccion();
  }

  /** Llena los datos de envío con la dirección guardada en el perfil (se pueden editar antes de pagar). */
  private precargarDireccion(): void {
    this.authService.getDireccion().subscribe({
      next: (dir: any) => {
        if (!dir) return;
        // Solo si el cliente todavía no empezó a escribir otra dirección.
        if (Object.entries(this.direccion).some(([k, v]) => k !== 'pais' && v)) return;
        this.direccion = {
          calle:         dir.calle ?? '',
          numero_ext:    dir.numero_ext ?? '',
          numero_int:    dir.numero_int ?? '',
          colonia:       dir.colonia ?? '',
          ciudad:        dir.ciudad ?? '',
          estado:        dir.estado ?? '',
          codigo_postal: dir.codigo_postal ?? '',
          pais:          dir.pais || 'México',
        };
      },
      error: () => {}, // sin dirección guardada o sin red: se llena a mano, como antes
    });
  }

  ngOnDestroy(): void { this.sub?.unsubscribe(); }

  get total(): number { return this.cartService.getTotal(); }

  removeItem(index: number): void  { this.cartService.removeFromCart(index); }
  changeQty(index: number, delta: number): void { this.cartService.updateQuantity(index, delta); }
  getSubtotal(item: CartItem): number { return item.product.price * item.quantity; }

  isDireccionValid(): boolean {
    const d = this.direccion;
    return !!(d.calle && d.numero_ext && d.colonia && d.ciudad && d.estado && d.codigo_postal);
  }

  checkout(): void {
    this.errorMsg = '';
    if (!this.isLoggedIn) return;

    // Verificar que todos los productos tienen ID del backend
    const missingId = this.items.some(i => !i.product.id);
    if (missingId) {
      this.errorMsg = 'Algunos productos no tienen referencia válida. Vuelve a agregarlos.';
      return;
    }
    if (!this.isDireccionValid()) {
      this.errorMsg = 'Por favor completa todos los datos de envío.';
      return;
    }

    this.isCheckingOut = true;
    const dto = {
      items: this.items.map(i => ({
        producto_id: i.product.id!,
        size:        i.size,
        quantity:    i.quantity
      })),
      // Solo los campos de la dirección; numero_int vacío no se envía.
      direccion: {
        calle:         this.direccion.calle.trim(),
        numero_ext:    this.direccion.numero_ext.trim(),
        ...(this.direccion.numero_int?.trim() ? { numero_int: this.direccion.numero_int.trim() } : {}),
        colonia:       this.direccion.colonia.trim(),
        ciudad:        this.direccion.ciudad.trim(),
        estado:        this.direccion.estado.trim(),
        codigo_postal: this.direccion.codigo_postal.trim(),
        pais:          this.direccion.pais || 'México',
      }
    };

    this.comprasService.crearCompra(dto).subscribe({
      next: () => {
        this.cartService.clearCart();
        this.router.navigate(['/gracias']);
      },
      error: (err) => {
        this.isCheckingOut = false;
        this.errorMsg = err?.error?.message ?? 'Error al procesar la compra. Inténtalo de nuevo.';
      }
    });
  }
}
