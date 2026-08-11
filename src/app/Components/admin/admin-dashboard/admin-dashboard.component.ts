import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AdminService, AdminUser, Role, Permiso, BitacoraEntry } from '../../../Services/admin.service';
import { AuthService } from '../../../Services/auth.service';
import { ThemeService } from '../../../Services/theme.service';
import { Product, Compra, Categoria } from '../../../models/product.model';
import { DonutChartComponent, DonutSegment, buildDonutSegments } from '../donut-chart/donut-chart.component';

type Tab = 'estadisticas' | 'categorias' | 'productos' | 'compras' | 'usuarios' | 'roles' | 'bitacora';

const ACCION_LABELS: Record<string, string> = {
  LOGIN:              'Inicio de sesión',
  LOGIN_FALLIDO:      'Intento fallido',
  CUENTA_BLOQUEADA:   'Cuenta bloqueada',
  LOGOUT:             'Cierre de sesión',
  CAMBIO_PASSWORD:    'Cambio de contraseña',
  ALTA_USUARIO:       'Alta de usuario',
  BAJA_USUARIO:       'Baja de usuario',
  CAMBIO_ROL:         'Cambio de rol',
  ACTIVAR_USUARIO:    'Activación de cuenta',
  DESACTIVAR_USUARIO: 'Desactivación de cuenta',
};

interface ProductForm {
  name:           string;
  description:    string;
  price:          number | null;
  original_price: number | null;
  badge:          string;
  sizes:          string;    // comma-separated
  stock:          number | null;
  activo:         boolean;
  categoria_id:   string;
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, DonutChartComponent],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.css'
})
export class AdminDashboardComponent implements OnInit {
  activeTab: Tab = 'estadisticas';

  // ── Categorías ────────────────────────────────────────────────────────────
  showCatModal   = false;
  editingCat: Categoria | null = null;
  catForm = this.emptyCatForm();
  catFile: File | null = null;
  savingCat  = false;
  catMsg     = '';
  catError   = '';

  readonly SLUGS_VALIDOS = [
    'running','lifestyle','basquetbol','nuevo',
    'hombre','mujer','ninos','ofertas','snkrs'
  ];

  // ── Productos ──────────────────────────────────────────────────────────────
  productos:   Product[]   = [];
  categorias:  Categoria[] = [];
  loadingProds = true;

  showProductModal = false;
  editingProduct: Product | null = null;
  productForm: ProductForm = this.emptyForm();
  selectedFile: File | null = null;
  savingProduct  = false;
  productMsg     = '';
  productError   = '';

  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  // ── Compras ────────────────────────────────────────────────────────────────
  compras:      Compra[]    = [];
  loadingCompras = true;
  expandedCompra: string | null = null;
  updatingStatus: Record<string, boolean> = {};

  // ── Usuarios ───────────────────────────────────────────────────────────────
  usuarios:       AdminUser[] = [];
  loadingUsers    = true;
  showUserModal   = false;
  editingUser:    AdminUser | null = null;
  userForm        = this.emptyUserForm();
  savingUser      = false;
  userMsg         = '';
  userError       = '';

  showPasswordModal   = false;
  passwordTargetUser:  AdminUser | null = null;
  newPasswordValue    = '';
  savingPassword       = false;
  passwordMsg          = '';
  passwordError        = '';

  // ── Roles y permisos ──────────────────────────────────────────────────────
  roles:    Role[]    = [];
  permisos: Permiso[] = [];
  loadingRoles = true;

  selectedRole: Role | null = null;
  selectedRolePermisoIds = new Set<string>();
  loadingRolePermisos = false;
  savingRolePermisos  = false;
  roleMsg  = '';
  roleError = '';

  showNewRoleModal = false;
  newRoleForm = { nombre: '', descripcion: '' };
  savingNewRole = false;
  newRoleError  = '';

  // ── Bitácora ───────────────────────────────────────────────────────────────
  bitacora:        BitacoraEntry[] = [];
  bitacoraTotal    = 0;
  bitacoraPage     = 1;
  bitacoraLimit    = 20;
  loadingBitacora  = true;
  bitacoraFiltroAccion = '';
  readonly accionesBitacora = Object.keys(ACCION_LABELS);

  isDark = false;

  constructor(
    private adminService: AdminService,
    private authService:  AuthService,
    private router:       Router,
    private themeService: ThemeService
  ) {}

  ngOnInit(): void {
    this.loadCategorias();
    this.loadProductos();
    this.loadCompras();
    this.loadUsuarios();
    this.loadRoles();
    this.loadPermisos();
    this.loadBitacora();
    this.isDark = this.themeService.isDark;
  }

  toggleTheme(): void {
    this.isDark = this.themeService.toggle();
  }

  // ─── Tabs ─────────────────────────────────────────────────────────────────
  setTab(tab: Tab): void { this.activeTab = tab; }

  // ─── Categorías ────────────────────────────────────────────────────────────
  private loadCategorias(): void {
    this.adminService.getCategorias().subscribe(c => this.categorias = c);
  }

  openCreateCatModal(): void {
    this.editingCat = null;
    this.catForm    = this.emptyCatForm();
    this.catFile    = null;
    this.catMsg     = '';
    this.catError   = '';
    this.showCatModal = true;
  }

  openEditCatModal(cat: Categoria): void {
    this.editingCat = cat;
    this.catForm = { slug: cat.slug, name: cat.name, subtitle: cat.subtitle ?? '', orden: cat.orden };
    this.catFile  = null;
    this.catMsg   = '';
    this.catError = '';
    this.showCatModal = true;
  }

  closeCatModal(): void { this.showCatModal = false; }

  onCatFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.catFile = input.files?.[0] ?? null;
  }

  saveCat(): void {
    this.catMsg = '';
    this.catError = '';
    this.savingCat = true;

    const fd = new FormData();
    fd.append('name', this.catForm.name);
    if (!this.editingCat) fd.append('slug', this.catForm.slug);
    if (this.catForm.subtitle) fd.append('subtitle', this.catForm.subtitle);
    if (this.catForm.orden != null) fd.append('orden', String(this.catForm.orden));
    if (this.catFile) fd.append('image', this.catFile);

    const req$ = this.editingCat
      ? this.adminService.updateCategoria(this.editingCat.id, fd)
      : this.adminService.createCategoria(fd);

    req$.subscribe({
      next: () => {
        this.catMsg    = this.editingCat ? 'Categoría actualizada.' : 'Categoría creada.';
        this.savingCat = false;
        this.loadCategorias();
        // refresh dropdown in productos modal too
        setTimeout(() => { this.showCatModal = false; }, 1200);
      },
      error: (err) => {
        this.catError  = err?.error?.message ?? 'Error al guardar categoría.';
        this.savingCat = false;
      }
    });
  }

  deleteCat(cat: Categoria): void {
    if (!confirm(`¿Eliminar categoría "${cat.name}"?`)) return;
    this.adminService.deleteCategoria(cat.id).subscribe({
      next: () => this.loadCategorias(),
      error: () => alert('Error al eliminar categoría.')
    });
  }

  private emptyCatForm() {
    return { slug: '', name: '', subtitle: '', orden: 0 };
  }

  // ─── Productos ─────────────────────────────────────────────────────────────
  private loadProductos(): void {
    this.loadingProds = true;
    this.adminService.getProductos().subscribe({
      next: (data) => { this.productos = data; this.loadingProds = false; },
      error: ()     => { this.loadingProds = false; }
    });
  }

  openCreateModal(): void {
    this.editingProduct = null;
    this.productForm    = this.emptyForm();
    this.selectedFile   = null;
    this.productMsg     = '';
    this.productError   = '';
    this.showProductModal = true;
  }

  openEditModal(p: Product): void {
    this.editingProduct = p;
    this.productForm = {
      name:           p.name,
      description:    p.description,
      price:          p.price,
      original_price: p.original_price ?? null,
      badge:          p.badge ?? '',
      sizes:          p.sizes.join(', '),
      stock:          p.stock,
      activo:         p.activo,
      categoria_id:   p.categorias?.id ?? ''
    };
    this.selectedFile = null;
    this.productMsg   = '';
    this.productError = '';
    this.showProductModal = true;
  }

  closeModal(): void { this.showProductModal = false; }

  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFile = input.files?.[0] ?? null;
  }

  saveProduct(): void {
    this.productMsg   = '';
    this.productError = '';
    this.savingProduct = true;

    const fd = new FormData();
    fd.append('name',        this.productForm.name);
    fd.append('description', this.productForm.description);
    fd.append('price',       String(this.productForm.price ?? 0));
    fd.append('stock',       String(this.productForm.stock ?? 0));
    fd.append('activo',      String(this.productForm.activo));
    fd.append('sizes',       JSON.stringify(
      this.productForm.sizes.split(',').map(s => s.trim()).filter(Boolean)
    ));
    if (this.productForm.original_price != null)
      fd.append('original_price', String(this.productForm.original_price));
    if (this.productForm.badge)
      fd.append('badge', this.productForm.badge);
    if (this.productForm.categoria_id)
      fd.append('categoria_id', this.productForm.categoria_id);
    if (this.selectedFile)
      fd.append('image', this.selectedFile);

    const req$ = this.editingProduct
      ? this.adminService.updateProducto(this.editingProduct.id, fd)
      : this.adminService.createProducto(fd);

    req$.subscribe({
      next: () => {
        this.productMsg    = this.editingProduct ? 'Producto actualizado.' : 'Producto creado.';
        this.savingProduct = false;
        this.loadProductos();
        setTimeout(() => { this.showProductModal = false; }, 1200);
      },
      error: (err) => {
        this.productError  = err?.error?.message ?? 'Error al guardar producto.';
        this.savingProduct = false;
      }
    });
  }

  deleteProduct(p: Product): void {
    if (!confirm(`¿Eliminar "${p.name}"?`)) return;
    this.adminService.deleteProducto(p.id).subscribe({
      next: () => this.loadProductos(),
      error: () => alert('Error al eliminar producto.')
    });
  }

  // ─── Compras ───────────────────────────────────────────────────────────────
  private loadCompras(): void {
    this.loadingCompras = true;
    this.adminService.getCompras().subscribe({
      next: (data) => { this.compras = data; this.loadingCompras = false; },
      error: ()     => { this.loadingCompras = false; }
    });
  }

  toggleCompra(id: string): void {
    this.expandedCompra = this.expandedCompra === id ? null : id;
  }

  updateStatus(compra: Compra, status: string): void {
    this.updatingStatus[compra.id] = true;
    this.adminService.updateCompraStatus(compra.id, status).subscribe({
      next: (updated) => {
        compra.status = updated.status;
        this.updatingStatus[compra.id] = false;
      },
      error: () => { this.updatingStatus[compra.id] = false; }
    });
  }

  // ─── Usuarios ──────────────────────────────────────────────────────────────
  private loadUsuarios(): void {
    this.loadingUsers = true;
    this.adminService.getUsuarios().subscribe({
      next: (data) => { this.usuarios = data; this.loadingUsers = false; },
      error: ()     => { this.loadingUsers = false; }
    });
  }

  openCreateUserModal(): void {
    this.editingUser = null;
    this.userForm    = this.emptyUserForm();
    this.userMsg     = '';
    this.userError   = '';
    this.showUserModal = true;
  }

  openEditUserModal(u: AdminUser): void {
    this.editingUser = u;
    this.userForm    = { name: u.name, email: u.email, password: '', role: u.role };
    this.userMsg     = '';
    this.userError   = '';
    this.showUserModal = true;
  }

  closeUserModal(): void { this.showUserModal = false; }

  saveUser(): void {
    this.userMsg   = '';
    this.userError = '';
    this.savingUser = true;

    if (this.editingUser) {
      const payload: { name?: string; email?: string; role?: string } = {
        name:  this.userForm.name,
        email: this.userForm.email,
        role:  this.userForm.role,
      };
      this.adminService.updateUsuario(this.editingUser.id, payload).subscribe({
        next: (updated) => {
          Object.assign(this.editingUser!, updated);
          this.userMsg    = 'Usuario actualizado.';
          this.savingUser = false;
          setTimeout(() => { this.showUserModal = false; }, 1200);
        },
        error: (err) => {
          this.userError  = err?.error?.message ?? 'Error al actualizar usuario.';
          this.savingUser = false;
        }
      });
    } else {
      this.adminService.createUsuario(this.userForm).subscribe({
        next: (created) => {
          this.usuarios.unshift(created);
          this.userMsg    = 'Usuario creado.';
          this.savingUser = false;
          setTimeout(() => { this.showUserModal = false; }, 1200);
        },
        error: (err) => {
          this.userError  = err?.error?.message ?? 'Error al crear usuario.';
          this.savingUser = false;
        }
      });
    }
  }

  deleteUsuario(usuario: AdminUser): void {
    if (!confirm(`¿Eliminar PERMANENTEMENTE al usuario "${usuario.name}" (${usuario.email})? Esta acción no se puede deshacer.`)) return;
    this.adminService.deleteUsuario(usuario.id).subscribe({
      next: () => {
        this.usuarios = this.usuarios.filter(u => u.id !== usuario.id);
        this.loadBitacora();
      },
      error: (err) => alert(err?.error?.message ?? 'Error al eliminar usuario.')
    });
  }

  openChangePasswordModal(u: AdminUser): void {
    this.passwordTargetUser = u;
    this.newPasswordValue   = '';
    this.passwordMsg        = '';
    this.passwordError      = '';
    this.showPasswordModal  = true;
  }

  closePasswordModal(): void { this.showPasswordModal = false; }

  saveNewPassword(): void {
    if (!this.passwordTargetUser) return;
    this.passwordMsg    = '';
    this.passwordError  = '';
    this.savingPassword = true;

    this.adminService.changeUsuarioPassword(this.passwordTargetUser.id, this.newPasswordValue).subscribe({
      next: () => {
        this.passwordMsg    = 'Contraseña actualizada.';
        this.savingPassword = false;
        this.loadBitacora();
        setTimeout(() => { this.showPasswordModal = false; }, 1200);
      },
      error: (err) => {
        this.passwordError  = err?.error?.message ?? 'Error al cambiar la contraseña.';
        this.savingPassword = false;
      }
    });
  }

  toggleEstadoUsuario(usuario: AdminUser): void {
    const nuevoEstado = !usuario.activo;
    const verbo = nuevoEstado ? 'activar' : 'desactivar';
    if (!confirm(`¿Deseas ${verbo} al usuario "${usuario.name}"?`)) return;

    this.adminService.setUsuarioEstado(usuario.id, nuevoEstado).subscribe({
      next: (updated) => {
        usuario.activo = updated.activo;
        this.loadBitacora();
      },
      error: () => alert(`Error al ${verbo} el usuario.`)
    });
  }

  estadoLabel(usuario: AdminUser): string {
    if (usuario.deleted_at) return 'Eliminado';
    return usuario.activo ? 'Activo' : 'Inactivo';
  }

  private emptyUserForm() {
    return { name: '', email: '', password: '', role: 'customer' };
  }

  // ─── Roles y permisos ──────────────────────────────────────────────────────
  private loadRoles(): void {
    this.loadingRoles = true;
    this.adminService.getRoles().subscribe({
      next: (data) => { this.roles = data; this.loadingRoles = false; },
      error: ()     => { this.loadingRoles = false; }
    });
  }

  private loadPermisos(): void {
    this.adminService.getPermisos().subscribe(p => this.permisos = p);
  }

  selectRole(role: Role): void {
    this.selectedRole   = role;
    this.roleMsg   = '';
    this.roleError = '';
    this.loadingRolePermisos = true;
    this.adminService.getPermisosByRole(role.id).subscribe({
      next: (permisos) => {
        this.selectedRolePermisoIds = new Set(permisos.map(p => p.id));
        this.loadingRolePermisos = false;
      },
      error: () => { this.loadingRolePermisos = false; }
    });
  }

  togglePermiso(permisoId: string): void {
    if (this.selectedRolePermisoIds.has(permisoId)) this.selectedRolePermisoIds.delete(permisoId);
    else this.selectedRolePermisoIds.add(permisoId);
  }

  saveRolePermisos(): void {
    if (!this.selectedRole) return;
    this.roleMsg   = '';
    this.roleError = '';
    this.savingRolePermisos = true;
    this.adminService.updateRolePermisos(this.selectedRole.id, Array.from(this.selectedRolePermisoIds)).subscribe({
      next: () => {
        this.roleMsg = 'Permisos actualizados.';
        this.savingRolePermisos = false;
      },
      error: (err) => {
        this.roleError = err?.error?.message ?? 'Error al actualizar permisos.';
        this.savingRolePermisos = false;
      }
    });
  }

  openNewRoleModal(): void {
    this.newRoleForm  = { nombre: '', descripcion: '' };
    this.newRoleError = '';
    this.showNewRoleModal = true;
  }

  closeNewRoleModal(): void { this.showNewRoleModal = false; }

  saveNewRole(): void {
    this.newRoleError  = '';
    this.savingNewRole = true;
    this.adminService.createRole(this.newRoleForm).subscribe({
      next: (role) => {
        this.roles.push(role);
        this.savingNewRole = false;
        this.showNewRoleModal = false;
      },
      error: (err) => {
        this.newRoleError  = err?.error?.message ?? 'Error al crear rol.';
        this.savingNewRole = false;
      }
    });
  }

  // ─── Bitácora ──────────────────────────────────────────────────────────────
  private loadBitacora(): void {
    this.loadingBitacora = true;
    this.adminService.getBitacora({
      accion: this.bitacoraFiltroAccion || undefined,
      page:   this.bitacoraPage,
      limit:  this.bitacoraLimit,
    }).subscribe({
      next: (res) => {
        this.bitacora     = res.data;
        this.bitacoraTotal = res.total;
        this.loadingBitacora = false;
      },
      error: () => { this.loadingBitacora = false; }
    });
  }

  onBitacoraFiltroChange(): void {
    this.bitacoraPage = 1;
    this.loadBitacora();
  }

  bitacoraNextPage(): void {
    if (this.bitacoraPage * this.bitacoraLimit >= this.bitacoraTotal) return;
    this.bitacoraPage++;
    this.loadBitacora();
  }

  bitacoraPrevPage(): void {
    if (this.bitacoraPage <= 1) return;
    this.bitacoraPage--;
    this.loadBitacora();
  }

  accionLabel(accion: string): string {
    return ACCION_LABELS[accion] ?? accion;
  }

  // ─── Helpers ───────────────────────────────────────────────────────────────
  private emptyForm(): ProductForm {
    return {
      name:           '',
      description:    '',
      price:          null,
      original_price: null,
      badge:          '',
      sizes:          '',
      stock:          0,
      activo:         true,
      categoria_id:   ''
    };
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  statusOptions = ['pendiente', 'procesando', 'enviado', 'entregado', 'cancelado'];

  statusLabel(s: string): string {
    const m: Record<string, string> = {
      pendiente: 'Pendiente', procesando: 'Procesando',
      enviado: 'Enviado', entregado: 'Entregado', cancelado: 'Cancelado'
    };
    return m[s] ?? s;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // ESTADÍSTICAS — todo calculado en el cliente a partir de los datos reales
  // ya cargados (compras, usuarios, productos). Nada inventado ni mock.
  // ═══════════════════════════════════════════════════════════════════════

  readonly UMBRAL_BAJO_STOCK = 5;
  readonly MESES_INGRESOS_MIN = 6;

  // ─── KPIs ───────────────────────────────────────────────────────────────
  get kpiIngresosTotales(): number {
    return this.compras
      .filter(c => c.status !== 'cancelado')
      .reduce((sum, c) => sum + c.total, 0);
  }

  get kpiComprasValidas(): number {
    return this.compras.filter(c => c.status !== 'cancelado').length;
  }

  get kpiTicketPromedio(): number {
    return this.kpiComprasValidas ? this.kpiIngresosTotales / this.kpiComprasValidas : 0;
  }

  get kpiUsuariosActivos(): number {
    return this.usuarios.filter(u => u.activo).length;
  }

  get kpiProductosActivos(): number {
    return this.productos.filter(p => p.activo).length;
  }

  get kpiBajoStock(): number {
    return this.productos.filter(p => p.activo && p.stock <= this.UMBRAL_BAJO_STOCK).length;
  }

  formatMXN(n: number): string {
    return '$' + Math.round(n).toLocaleString('es-MX');
  }

  // ─── Colores (paleta validada con el script de accesibilidad del skill dataviz) ──
  private statusColor(status: string): string {
    // [claro, oscuro] — pendiente/entregado/cancelado usan la paleta de estado
    // (fija en ambos modos); procesando/enviado toman tonos categóricos.
    const map: Record<string, [string, string]> = {
      pendiente:  ['#fab219', '#fab219'],
      procesando: ['#2a78d6', '#3987e5'],
      enviado:    ['#1baf7a', '#199e70'],
      entregado:  ['#0ca30c', '#0ca30c'],
      cancelado:  ['#d03b3b', '#d03b3b'],
    };
    const pair = map[status] ?? ['#898781', '#898781'];
    return this.isDark ? pair[1] : pair[0];
  }

  private roleColor(index: number): string {
    const light = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4'];
    const dark  = ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181'];
    return (this.isDark ? dark : light)[index % light.length];
  }

  get colorSecuencial(): string {
    return this.isDark ? '#3987e5' : '#2a78d6';
  }

  // ─── Compras por estado ─────────────────────────────────────────────────
  get comprasPorEstado(): { status: string; label: string; count: number; color: string }[] {
    return this.statusOptions.map(s => ({
      status: s,
      label:  this.statusLabel(s),
      count:  this.compras.filter(c => c.status === s).length,
      color:  this.statusColor(s),
    }));
  }

  get maxComprasPorEstado(): number {
    return Math.max(1, ...this.comprasPorEstado.map(e => e.count));
  }

  // ─── Ingresos por mes (compras no canceladas) ───────────────────────────
  // Meses calendario, del más antiguo con compras reales al mes actual
  // (mínimo 6 meses en el eje, máximo 12 para que no se sature).
  get ingresosPorMes(): { label: string; amount: number }[] {
    const hoy = new Date();
    const finMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);

    const validas = this.compras.filter(c => c.status !== 'cancelado');

    let inicioMes = finMes;
    if (validas.length) {
      const minTs = Math.min(...validas.map(c => new Date(c.created_at).getTime()));
      const minFecha = new Date(minTs);
      inicioMes = new Date(minFecha.getFullYear(), minFecha.getMonth(), 1);
    }

    const mesesConDatos =
      (finMes.getFullYear() - inicioMes.getFullYear()) * 12 +
      (finMes.getMonth() - inicioMes.getMonth()) + 1;
    const totalMeses = Math.min(12, Math.max(this.MESES_INGRESOS_MIN, mesesConDatos));

    const buckets: { key: string; label: string; amount: number }[] = [];
    for (let i = totalMeses - 1; i >= 0; i--) {
      const d = new Date(finMes.getFullYear(), finMes.getMonth() - i, 1);
      buckets.push({
        key:    `${d.getFullYear()}-${d.getMonth()}`,
        label:  d.toLocaleDateString('es-MX', { month: 'short', year: '2-digit' }),
        amount: 0,
      });
    }

    const byKey = new Map(buckets.map(b => [b.key, b]));
    for (const c of validas) {
      const d = new Date(c.created_at);
      const bucket = byKey.get(`${d.getFullYear()}-${d.getMonth()}`);
      if (bucket) bucket.amount += c.total;
    }
    return buckets;
  }

  get maxIngresoMensual(): number {
    return Math.max(1, ...this.ingresosPorMes.map(d => d.amount));
  }

  // ─── Top 5 productos más vendidos (por unidades, compras no canceladas) ──
  get topProductosVendidos(): { name: string; cantidad: number }[] {
    const totals = new Map<string, number>();
    for (const c of this.compras) {
      if (c.status === 'cancelado') continue;
      for (const item of c.compras_items ?? []) {
        totals.set(item.name, (totals.get(item.name) ?? 0) + item.quantity);
      }
    }
    return Array.from(totals.entries())
      .map(([name, cantidad]) => ({ name, cantidad }))
      .sort((a, b) => b.cantidad - a.cantidad)
      .slice(0, 5);
  }

  get maxProductoVendido(): number {
    return Math.max(1, ...this.topProductosVendidos.map(p => p.cantidad));
  }

  // ─── Usuarios por rol ────────────────────────────────────────────────────
  get usuariosPorRol(): { rol: string; count: number; color: string }[] {
    const nombresRoles = this.roles.length
      ? this.roles.map(r => r.nombre)
      : Array.from(new Set(this.usuarios.map(u => u.role)));
    return nombresRoles.map((rol, i) => ({
      rol,
      count: this.usuarios.filter(u => u.role === rol).length,
      color: this.roleColor(i),
    }));
  }

  get maxUsuariosPorRol(): number {
    return Math.max(1, ...this.usuariosPorRol.map(r => r.count));
  }

  // ─── Usuarios por estado (activo/inactivo — deleted_at ya se excluye en el backend) ──
  get usuariosPorEstado(): { label: string; count: number; color: string }[] {
    return [
      { label: 'Activos',   count: this.usuarios.filter(u => u.activo).length,  color: '#0ca30c' },
      { label: 'Inactivos', count: this.usuarios.filter(u => !u.activo).length, color: '#fab219' },
    ];
  }

  get maxUsuariosPorEstado(): number {
    return Math.max(1, ...this.usuariosPorEstado.map(e => e.count));
  }

  // ─── Versiones circulares (donut) de las gráficas de parte-del-todo ─────
  // Top productos e ingresos por mes se quedan como barras a propósito:
  // un donut para un ranking o una serie de tiempo sería engañoso.
  get donutComprasPorEstado(): DonutSegment[] {
    return buildDonutSegments(this.comprasPorEstado.map(e => ({
      label: e.label, count: e.count, color: e.color,
    })));
  }

  get donutUsuariosPorRol(): DonutSegment[] {
    return buildDonutSegments(this.usuariosPorRol.map(r => ({
      label: r.rol.charAt(0).toUpperCase() + r.rol.slice(1), count: r.count, color: r.color,
    })));
  }

  get donutUsuariosPorEstado(): DonutSegment[] {
    return buildDonutSegments(this.usuariosPorEstado);
  }
}
