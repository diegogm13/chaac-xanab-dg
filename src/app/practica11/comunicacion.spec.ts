// Práctica 11 — White Box del SITIO WEB: métodos de COMUNICACIÓN con el servicio
//   interceptors/auth.interceptor.ts  D1 token?  D2 err.status === 401 (C1) && token (C2)
//   Services/auth.service.ts          getCurrentUser (D1 token, D2 catch), isLoggedIn (D1 user, D2 exp && expirado)
//   guards/auth.guard.ts, guards/admin.guard.ts
//   Services/compras.service.ts
import { provideHttpClient, withInterceptors, HttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';
import { authInterceptor } from '../interceptors/auth.interceptor';
import { AuthService } from '../Services/auth.service';
import { ComprasService } from '../Services/compras.service';
import { authGuard } from '../guards/auth.guard';
import { adminGuard } from '../guards/admin.guard';

/** Codifica un JWT como lo hace jsonwebtoken en el backend (base64url + UTF-8). */
function jwt(payload: object): string {
  const b64url = (s: string) => {
    let bin = '';
    new TextEncoder().encode(s).forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  return `${b64url('{"alg":"HS256","typ":"JWT"}')}.${b64url(JSON.stringify(payload))}.firma`;
}
const enUnaHora = () => Math.floor(Date.now() / 1000) + 3600;
const cliente = () => jwt({ sub: 'u1', email: 'ana@chaac.mx', role: 'customer', name: 'Ana', exp: enUnaHora() });
const admin = () => jwt({ sub: 'a1', email: 'admin@chaac.mx', role: 'admin', name: 'Admin', exp: enUnaHora() });

let http: HttpClient;
let ctrl: HttpTestingController;
let auth: AuthService;
let router: Router;

beforeEach(() => {
  localStorage.clear();
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideHttpClient(withInterceptors([authInterceptor])),
      provideHttpClientTesting(),
    ],
  });
  http = TestBed.inject(HttpClient);
  ctrl = TestBed.inject(HttpTestingController);
  auth = TestBed.inject(AuthService);
  router = TestBed.inject(Router);
  vi.spyOn(router, 'navigate').mockResolvedValue(true);
});

afterEach(() => ctrl.verify());

describe('authInterceptor', () => {
  it('D1=F sin token → no envía Authorization', () => {
    http.get('/api/productos').subscribe();
    expect(ctrl.expectOne('/api/productos').request.headers.has('Authorization')).toBe(false);
  });

  it('D1=V con token → Authorization: Bearer <token>', () => {
    const t = cliente();
    auth.saveToken(t);
    http.get('/api/auth/me').subscribe();
    expect(ctrl.expectOne('/api/auth/me').request.headers.get('Authorization')).toBe(`Bearer ${t}`);
  });

  it('D2 C1=V C2=V 401 con sesión → borra token y redirige a /login?sessionExpired=1', () => {
    auth.saveToken(cliente());
    let status = 0;
    http.get('/api/compras/mis-compras').subscribe({ error: (e) => (status = e.status) });
    ctrl.expectOne('/api/compras/mis-compras').flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    expect(status).toBe(401); // el error se re-lanza al componente
    expect(auth.getToken()).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/login'], { queryParams: { sessionExpired: 1 } });
  });

  it('D2 C1=V C2=F 401 sin sesión (login fallido) → NO redirige', () => {
    http.post('/api/auth/login', {}).subscribe({ error: () => {} });
    ctrl.expectOne('/api/auth/login').flush({ message: 'Correo o contraseña incorrectos' }, { status: 401, statusText: 'Unauthorized' });
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('D2 C1=F 403 → conserva la sesión (autorización ≠ autenticación)', () => {
    auth.saveToken(cliente());
    http.get('/api/admin/productos').subscribe({ error: () => {} });
    ctrl.expectOne('/api/admin/productos').flush({ message: 'No tienes permisos' }, { status: 403, statusText: 'Forbidden' });
    expect(auth.getToken()).not.toBeNull();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('error de red (status 0) se propaga sin cerrar sesión', () => {
    auth.saveToken(cliente());
    let status = -1;
    http.get('/api/productos').subscribe({ error: (e) => (status = e.status) });
    ctrl.expectOne('/api/productos').error(new ProgressEvent('error'));
    expect(status).toBe(0);
    expect(auth.getToken()).not.toBeNull();
  });
});

describe('AuthService', () => {
  it('login() guarda el token sólo si responde 2xx', () => {
    auth.login('ana@chaac.mx', 'Chaac#2026').subscribe();
    const r = ctrl.expectOne('/api/auth/login');
    expect(r.request.method).toBe('POST');
    expect(r.request.body).toEqual({ email: 'ana@chaac.mx', password: 'Chaac#2026' });
    r.flush({ token: 'jwt-nuevo' });
    expect(auth.getToken()).toBe('jwt-nuevo');

    localStorage.clear();
    auth.login('ana@chaac.mx', 'mala').subscribe({ error: () => {} });
    ctrl.expectOne('/api/auth/login').flush({ message: 'x' }, { status: 401, statusText: 'Unauthorized' });
    expect(auth.getToken()).toBeNull();
  });

  it('logout() borra el token aunque el servidor falle', () => {
    auth.saveToken(cliente());
    auth.logout();
    ctrl.expectOne('/api/auth/logout').error(new ProgressEvent('error'));
    expect(auth.getToken()).toBeNull();
  });

  it('getCurrentUser: D1 sin token → null; D2 token mal formado → null; válido → payload', () => {
    expect(auth.getCurrentUser()).toBeNull();
    auth.saveToken('no-es-un-jwt');
    expect(auth.getCurrentUser()).toBeNull();
    auth.saveToken(cliente());
    expect(auth.getCurrentUser()?.email).toBe('ana@chaac.mx');
  });

  it('isLoggedIn: expirado → false y borra token; sin exp → true; vigente → true', () => {
    auth.saveToken(jwt({ sub: 'u1', role: 'customer', exp: Math.floor(Date.now() / 1000) - 60 }));
    expect(auth.isLoggedIn()).toBe(false);
    expect(auth.getToken()).toBeNull();
    auth.saveToken(jwt({ sub: 'u1', role: 'customer' }));
    expect(auth.isLoggedIn()).toBe(true);
    auth.saveToken(cliente());
    expect(auth.isLoggedIn()).toBe(true);
  });

  it('contrato: cada método llama a la ruta y verbo que existen en AuthController del backend', () => {
    auth.register('Ana', 'ana@chaac.mx', 'Chaac#2026').subscribe();
    auth.verifyEmail('tok').subscribe();
    auth.verifyEmailByToken('acc').subscribe();
    auth.resendVerification('ana@chaac.mx').subscribe();
    auth.getMe().subscribe();
    auth.updateMe({ name: 'Ana L.' }).subscribe();
    auth.changePassword('Vieja#1', 'Nueva#2026').subscribe();
    auth.getDireccion().subscribe();
    auth.saveDireccion({ calle: 'Calle 60' }).subscribe();
    const esperado: [string, string][] = [
      ['POST', '/api/auth/register'], ['GET', '/api/auth/verify-email?token=tok'],
      ['POST', '/api/auth/verify-email-token'], ['POST', '/api/auth/resend-verification'],
      ['GET', '/api/auth/me'], ['PUT', '/api/auth/me'], ['PUT', '/api/auth/me/password'],
      ['GET', '/api/auth/me/direccion'], ['PUT', '/api/auth/me/direccion'],
    ];
    for (const [method, url] of esperado) {
      ctrl.expectOne((r) => r.method === method && r.urlWithParams === url).flush({});
    }
  });

  it('isAdmin según el rol del JWT', () => {
    auth.saveToken(cliente());
    expect(auth.isAdmin()).toBe(false);
    auth.saveToken(admin());
    expect(auth.isAdmin()).toBe(true);
  });

  it('DEFECTO DEF-14: nombre con acentos sale corrupto (atob no decodifica UTF-8)', () => {
    auth.saveToken(jwt({ sub: 'u1', role: 'customer', name: 'José Peña', exp: enUnaHora() }));
    expect(auth.getCurrentUser()?.name).not.toBe('José Peña');
    expect(auth.getCurrentUser()?.name).toBe('JosÃ© PeÃ±a');
  });

  it('DEFECTO DEF-14: payload base64url con "-" o "_" → sesión válida tratada como cerrada', () => {
    // Busca un nombre real cuyo payload, en base64url, contenga "-" o "_"
    // (jsonwebtoken los usa; atob() sólo acepta "+" y "/").
    let token = '';
    for (const nombre of ['Ana?', 'Ana??', 'Ana???', 'Luis>>', 'Mari~~', 'Ana ~?>']) {
      const t = jwt({ sub: 'u1', role: 'customer', name: nombre, exp: enUnaHora() });
      if (/[-_]/.test(t.split('.')[1])) { token = t; break; }
    }
    expect(token).not.toBe('');
    auth.saveToken(token);
    expect(auth.getCurrentUser()).toBeNull();
    expect(auth.isLoggedIn()).toBe(false); // el usuario tiene un token vigente
  });
});

describe('Guards', () => {
  const correr = (g: typeof authGuard) =>
    TestBed.runInInjectionContext(() => g({} as never, {} as never)) as boolean | UrlTree;
  const ruta = (r: boolean | UrlTree) => (r instanceof UrlTree ? router.serializeUrl(r) : r);

  it('authGuard: sin sesión → /login; con sesión → true', () => {
    expect(ruta(correr(authGuard))).toBe('/login');
    auth.saveToken(cliente());
    expect(correr(authGuard)).toBe(true);
  });

  it('adminGuard: sin sesión → /login; cliente → /; admin → true', () => {
    expect(ruta(correr(adminGuard))).toBe('/login');
    auth.saveToken(cliente());
    expect(ruta(correr(adminGuard))).toBe('/');
    auth.saveToken(admin());
    expect(correr(adminGuard)).toBe(true);
  });

  it('HALLAZGO: el rol se lee del JWT sin verificar firma → un token editado abre /admin en el cliente', () => {
    auth.saveToken(jwt({ sub: 'u1', role: 'admin', exp: enUnaHora() })); // firma falsa
    expect(correr(adminGuard)).toBe(true);
    // Mitigado en el servidor: el backend valida la firma y responde 401/403 (ver http.e2e.spec.ts).
  });
});

describe('ComprasService', () => {
  it('crearCompra → POST /api/compras con el DTO; errores 400 se propagan', () => {
    const svc = TestBed.inject(ComprasService);
    const dto = {
      items: [{ producto_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', size: '26', quantity: 1 }],
      direccion: { calle: 'Calle 60', numero_ext: '1', colonia: 'Centro', ciudad: 'Mérida', estado: 'Yucatán', codigo_postal: '97000' },
    };
    let status = 0;
    svc.crearCompra(dto).subscribe({ error: (e) => (status = e.status) });
    const r = ctrl.expectOne('/api/compras');
    expect(r.request.method).toBe('POST');
    expect(r.request.body).toEqual(dto);
    r.flush({ message: ['Stock insuficiente'] }, { status: 400, statusText: 'Bad Request' });
    expect(status).toBe(400);
  });

  it('getMisCompras y getCompra usan las rutas correctas', () => {
    const svc = TestBed.inject(ComprasService);
    svc.getMisCompras().subscribe();
    svc.getCompra('c-1').subscribe();
    ctrl.expectOne({ method: 'GET', url: '/api/compras/mis-compras' }).flush([]);
    ctrl.expectOne({ method: 'GET', url: '/api/compras/c-1' }).flush({});
  });
});
