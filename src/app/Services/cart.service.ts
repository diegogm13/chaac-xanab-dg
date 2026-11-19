import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface CartProduct {
  id?: string;      // UUID del producto en Supabase — requerido para confirmar compra
  name: string;
  price: number;
  image: string;
  description: string;
  sizes: string[];
  badge?: string;
  stock?: number;   // existencias al agregar; limita la cantidad en el cliente (DEF-13)
}

export interface CartItem {
  product: CartProduct;
  size: string;
  quantity: number;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly CART_KEY = 'chaac_cart';
  private cartSubject = new BehaviorSubject<CartItem[]>(this.loadCart());

  cart$: Observable<CartItem[]> = this.cartSubject.asObservable();

  /** DEF-13: sólo se aceptan listas de renglones bien formados (antes un JSON válido pero no-lista rompía getTotal()). */
  private loadCart(): CartItem[] {
    try {
      const datos: unknown = JSON.parse(localStorage.getItem(this.CART_KEY) || '[]');
      if (!Array.isArray(datos)) return [];
      return datos.filter((i): i is CartItem =>
        !!i && typeof i === 'object' && typeof i.size === 'string' && Number.isInteger(i.quantity) && i.quantity > 0 &&
        !!i.product && typeof i.product.name === 'string' && typeof i.product.price === 'number');
    } catch {
      return [];
    }
  }

  /** Mismo producto = mismo id (antes se comparaba el NOMBRE y se fusionaban productos distintos). */
  private mismoProducto(a: CartProduct, b: CartProduct): boolean {
    return a.id && b.id ? a.id === b.id : a.name === b.name;
  }

  private tope(p: CartProduct): number {
    return typeof p.stock === 'number' && p.stock > 0 ? p.stock : Number.MAX_SAFE_INTEGER;
  }

  private saveCart(items: CartItem[]): void {
    localStorage.setItem(this.CART_KEY, JSON.stringify(items));
    this.cartSubject.next(items);
  }

  /** Devuelve false si no se pudo agregar (agotado o ya está al tope de existencias). */
  addToCart(product: CartProduct, size: string): boolean {
    if (product.stock === 0) return false;
    const items = [...this.cartSubject.value];
    const existingIndex = items.findIndex(i => this.mismoProducto(i.product, product) && i.size === size);
    if (existingIndex >= 0) {
      const actual = items[existingIndex];
      if (actual.quantity >= this.tope(product)) return false;
      items[existingIndex] = { ...actual, product, quantity: actual.quantity + 1 };
    } else {
      items.push({ product, size, quantity: 1 });
    }
    this.saveCart(items);
    return true;
  }

  removeFromCart(index: number): void {
    const items = [...this.cartSubject.value];
    if (!Number.isInteger(index) || index < 0 || index >= items.length) return;
    items.splice(index, 1);
    this.saveCart(items);
  }

  updateQuantity(index: number, delta: number): void {
    const items = [...this.cartSubject.value];
    if (!Number.isInteger(index) || index < 0 || index >= items.length) return;
    const newQty = items[index].quantity + delta;
    if (newQty < 1 || newQty > this.tope(items[index].product)) return;
    items[index] = { ...items[index], quantity: newQty };
    this.saveCart(items);
  }

  clearCart(): void {
    this.saveCart([]);
  }

  getTotal(): number {
    return this.cartSubject.value.reduce(
      (sum, item) => sum + item.product.price * item.quantity,
      0
    );
  }

  getCount(): number {
    return this.cartSubject.value.reduce((sum, item) => sum + item.quantity, 0);
  }
}
