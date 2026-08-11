import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface DonutSegment {
  label: string;
  count: number;
  color: string;
  pct: number;
  dashArray: string;
  dashOffset: number;
}

const R = 50;
const C = 2 * Math.PI * R;
const GAP = 4; // separación visible entre segmentos (equivalente al "surface gap" del skill de dataviz)

/** Construye los segmentos de un donut a partir de {label, count, color}[]. No filtra en 0 — un segmento en 0 simplemente no dibuja arco, pero sigue apareciendo en la leyenda. */
export function buildDonutSegments(items: { label: string; count: number; color: string }[]): DonutSegment[] {
  const total = items.reduce((s, i) => s + i.count, 0);
  let offset = 0;
  return items.map(i => {
    const pct = total ? (i.count / total) * 100 : 0;
    const arcFull = (pct / 100) * C;
    const arcDrawn = Math.max(0, arcFull - GAP);
    const seg: DonutSegment = {
      label: i.label,
      count: i.count,
      color: i.color,
      pct,
      dashArray: `${arcDrawn} ${C - arcDrawn}`,
      dashOffset: -offset,
    };
    offset += arcFull;
    return seg;
  });
}

@Component({
  selector: 'app-donut-chart',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="donut-wrap">
      <svg viewBox="0 0 120 120" class="donut-svg" [attr.role]="'img'" [attr.aria-label]="centerLabel + ': ' + centerValue">
        <circle cx="60" cy="60" r="50" class="donut-track"></circle>
        @for (s of segments; track s.label) {
          @if (s.count > 0) {
            <circle cx="60" cy="60" r="50" class="donut-seg"
                    [attr.stroke]="s.color"
                    [attr.stroke-dasharray]="s.dashArray"
                    [attr.stroke-dashoffset]="s.dashOffset">
              <title>{{ s.label }}: {{ s.count }} ({{ s.pct.toFixed(0) }}%)</title>
            </circle>
          }
        }
        <text x="60" y="57" text-anchor="middle" class="donut-center-value">{{ centerValue }}</text>
        <text x="60" y="73" text-anchor="middle" class="donut-center-label">{{ centerLabel }}</text>
      </svg>
      <ul class="donut-legend">
        @for (s of segments; track s.label) {
          <li>
            <span class="donut-swatch" [style.background]="s.color"></span>
            <span class="donut-legend-label">{{ s.label }}</span>
            <span class="donut-legend-value">{{ s.count }} ({{ s.pct.toFixed(0) }}%)</span>
          </li>
        }
      </ul>
    </div>
  `,
  styleUrl: './donut-chart.component.css',
})
export class DonutChartComponent {
  @Input() segments: DonutSegment[] = [];
  @Input() centerValue: string | number = '';
  @Input() centerLabel = '';
}
