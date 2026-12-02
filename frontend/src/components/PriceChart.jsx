import React, { useEffect, useRef } from 'react';
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  Tooltip,
  Legend
} from 'chart.js';
import { dateTime, money } from './Ui';

Chart.register(LineController, LineElement, PointElement, LinearScale, Tooltip, Legend);
const colors = ['#0b1f3a', '#12b28f', '#3b82f6', '#f59e0b', '#8b5cf6', '#ef4444'];
Chart.defaults.font.family = "'DM Sans', Arial, sans-serif";
Chart.defaults.color = '#5d6b7e';
Chart.defaults.borderColor = '#e6ebf2';

export default function PriceChart({ group }) {
  const canvas = useRef(null);
  useEffect(() => {
    const suppliers = new Map();
    for (const row of group.rows) {
      if (!suppliers.has(row.phone)) {
        const color = colors[suppliers.size % colors.length];
        suppliers.set(row.phone, {
          label: row.supplier,
          borderColor: color,
          backgroundColor: color,
          data: [],
          pointRadius: 4,
          tension: 0.25,
          borderWidth: 2
        });
      }
      suppliers
        .get(row.phone)
        .data.push({ x: new Date(row.date).getTime(), y: row.unitPaise / 100 });
    }
    const first = new Date(group.rows[0].date).getTime();
    const last = new Date(group.rows[group.rows.length - 1].date).getTime();
    const oneHour = 60 * 60 * 1000;
    const sameDay = new Date(first).toDateString() === new Date(last).toDateString();
    function tickLabel(time) {
      return sameDay
        ? new Date(time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
        : dateTime(time, true);
    }
    const chart = new Chart(canvas.current, {
      type: 'line',
      data: { datasets: [...suppliers.values()] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        scales: {
          x: {
            type: 'linear',
            min: first === last ? first - oneHour : first,
            max: first === last ? last + oneHour : last,
            ticks: { maxTicksLimit: 5, callback: tickLabel },
            title: {
              display: true,
              text: sameDay ? 'Quotation time · ' + dateTime(first, true) : 'Quotation date'
            }
          },
          y: { title: { display: true, text: 'INR per ' + group.unit } }
        },
        plugins: {
          legend: { position: 'bottom' },
          tooltip: {
            callbacks: {
              title: (items) => dateTime(items[0].parsed.x),
              label: (item) => item.dataset.label + ': ' + money(Math.round(item.parsed.y * 100))
            }
          }
        }
      }
    });
    return () => chart.destroy();
  }, [group]);
  return (
    <div className="chart">
      <canvas
        ref={canvas}
        role="img"
        aria-label={'Unit price history for ' + group.name + '. Exact values follow in the table.'}
      />
    </div>
  );
}
