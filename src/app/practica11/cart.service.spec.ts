// Práctica 11 — White Box del SITIO WEB: método de PROCESAMIENTO / CÁLCULO
// src/app/Services/cart.service.ts → addToCart(), updateQuantity(), getTotal(), loadCart()
//
// addToCart:      D1 existingIndex >= 0 (mismo NOMBRE y talla) → V(G) = 2
// updateQuantity: D1 newQty < 1                                → V(G) = 2
// loadCart:       D1 JSON.parse lanza                          → V(G) = 2
import { TestBed } from '@angular/core/testing';
import { CartProduct, CartService } from '../Services/cart.service';

const KEY = 'chaac_cart';
const tenis = (o: Partial<CartProduct> = {}): CartProduct => ({
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', name: 'Chaac Runner', price: 2000,
  image: 'a.jpg', description: '', sizes: ['26', '27'], ...o,
});

function nuevo(): CartService {
  TestBed.resetTestingModule();
  return TestBed.inject(CartService);
}

describe('CartService — caminos y valores límite', () => {
  beforeEach(() => localStorage.clear());

  it('addToCart D1=F producto nuevo → cantidad 1', () => {
    const c = nuevo();
    c.addToCart(tenis(), '26');
    expect(c.getCount()).toBe(1);
    expect(c.getTotal()).toBe(2000);
  });

  it('addToCart D1=V mismo producto y talla → incrementa', () => {
    const c = nuevo();
    c.addToCart(tenis(), '26');
    c.addToCart(tenis(), '26');
    expect(c.getCount()).toBe(2);
    expect(c.getTotal()).toBe(4000);
  });

  it('addToCart misma talla distinta → renglón separado', () => {
    const c = nuevo();
    c.addToCart(tenis(), '26');
    c.addToCart(tenis(), '27');
    let n = 0;
    c.cart$.subscribe((items) => (n = items.length)).unsubscribe();
    expect(n).toBe(2);
  });

  it('updateQuantity +1 / −1 y límite inferior: no baja de 1', () => {
    const c = nuevo();
    c.addToCart(tenis(), '26');
    c.updateQuantity(0, +1);
    expect(c.getCount()).toBe(2);
    c.updateQuantity(0, -1);
    expect(c.getCount()).toBe(1);
    c.updateQuantity(0, -1); // newQty = 0 → D1=V, se ignora
    expect(c.getCount()).toBe(1);
  });

  it('removeFromCart y clearCart', () => {
    const c = nuevo();
    c.addToCart(tenis(), '26');
    c.addToCart(tenis({ name: 'Xanab', price: 3500 }), '27');
    c.removeFromCart(0);
    expect(c.getTotal()).toBe(3500);
    c.clearCart();
    expect(c.getCount()).toBe(0);
    expect(localStorage.getItem(KEY)).toBe('[]');
  });

  it('persistencia: el carrito sobrevive a una nueva instancia (localStorage)', () => {
    nuevo().addToCart(tenis(), '26');
    expect(nuevo().getTotal()).toBe(2000);
  });

  it('loadCart D1=V JSON corrupto → carrito vacío (sin excepción)', () => {
    localStorage.setItem(KEY, '{esto no es json');
    expect(nuevo().getCount()).toBe(0);
  });

  it('DEFECTO DEF-13: dos productos DISTINTOS con el mismo nombre se fusionan', () => {
    const c = nuevo();
    c.addToCart(tenis({ id: '11111111-1111-4111-8111-111111111111', price: 2000 }), '26');
    c.addToCart(tenis({ id: '22222222-2222-4222-8222-222222222222', price: 3500 }), '26');
    let items: { product: CartProduct; quantity: number }[] = [];
    c.cart$.subscribe((i) => (items = i)).unsubscribe();
    // Se compara por product.name, no por product.id: el 2.º producto se pierde
    // y el total usa el precio del 1.º.
    expect(items.length).toBe(1);
    expect(items[0].quantity).toBe(2);
    expect(c.getTotal()).toBe(4000); // debería ser 5500
  });

  it('DEFECTO DEF-13: sin tope de stock en el cliente (100 clics → 100 piezas)', () => {
    const c = nuevo();
    for (let i = 0; i < 100; i++) c.addToCart(tenis(), '26');
    expect(c.getCount()).toBe(100); // el servidor lo rechazará hasta el checkout
  });

  it('DEFECTO DEF-13: localStorage con JSON válido pero no-lista rompe getTotal()', () => {
    localStorage.setItem(KEY, '{"a":1}');
    const c = nuevo();
    expect(() => c.getTotal()).toThrow(TypeError);
  });

  it('updateQuantity con índice inexistente lanza TypeError (no hay validación)', () => {
    const c = nuevo();
    expect(() => c.updateQuantity(5, 1)).toThrow(TypeError);
  });
});
