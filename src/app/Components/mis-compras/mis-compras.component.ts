import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ComprasService } from '../../Services/compras.service';
import { Compra } from '../../models/product.model';

@Component({
  selector: 'app-mis-compras',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './mis-compras.component.html',
  styleUrl: './mis-compras.component.css'
})
export class MisComprasComponent implements OnInit {
  static readonly POR_PAGINA = 20;

  compras: Compra[] = [];
  isLoading = true;
  cargandoMas = false;
  hayMas = false;
  errorMsg  = '';

  expandedId: string | null = null;

  constructor(private comprasService: ComprasService) {}

  ngOnInit(): void {
    this.comprasService.getMisCompras(MisComprasComponent.POR_PAGINA).subscribe({
      next: (data) => {
        this.compras   = data;
        // Un backend sin paginación devuelve todo: si llegan más de 20, ya no hay páginas.
        this.hayMas    = data.length === MisComprasComponent.POR_PAGINA;
        this.isLoading = false;
      },
      error: () => {
        this.errorMsg  = 'No se pudieron cargar tus compras.';
        this.isLoading = false;
      }
    });
  }

  cargarMas(): void {
    const ultima = this.compras[this.compras.length - 1];
    if (!ultima || this.cargandoMas) return;
    this.cargandoMas = true;
    this.comprasService.getMisCompras(MisComprasComponent.POR_PAGINA, ultima.created_at).subscribe({
      next: (data) => {
        const ids = new Set(this.compras.map(c => c.id));
        const nuevas = data.filter(c => !ids.has(c.id));
        this.compras = [...this.compras, ...nuevas];
        this.hayMas = nuevas.length === MisComprasComponent.POR_PAGINA;
        this.cargandoMas = false;
      },
      error: () => { this.cargandoMas = false; }
    });
  }

  toggle(id: string): void {
    this.expandedId = this.expandedId === id ? null : id;
  }

  statusLabel(status: string): string {
    const map: Record<string, string> = {
      pendiente:  'Pendiente',
      procesando: 'Procesando',
      enviado:    'Enviado',
      entregado:  'Entregado',
      cancelado:  'Cancelado'
    };
    return map[status] ?? status;
  }
}
