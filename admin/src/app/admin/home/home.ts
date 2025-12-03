import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { API_URL } from '../../api/api';
import { RouterLink } from '@angular/router';

interface LowStockProduct {
  id: number;
  name: string;
  stock: number;
  barcode: string;
  category: { name: string };
  provider: { name: string };
}

@Component({
  selector: 'app-home',
  imports: [CommonModule, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnInit {
  private http = inject(HttpClient);
  
  lowStockProducts: LowStockProduct[] = [];
  loading = false;
  threshold = 10; // Umbral de stock bajo

  ngOnInit() {
    this.loadLowStockProducts();
  }

  loadLowStockProducts() {
    this.loading = true;
    this.http.get<any>(`${API_URL}/product/low-stock?threshold=${this.threshold}`)
      .subscribe({
        next: (response) => {
          this.lowStockProducts = response.data || [];
          this.loading = false;
        },
        error: (error) => {
          console.error('Error al cargar productos con stock bajo:', error);
          this.loading = false;
        }
      });
  }

  getStockClass(stock: number): string {
    if (stock === 0) return 'text-red-600 font-bold';
    if (stock <= 3) return 'text-red-500 font-semibold';
    if (stock <= 5) return 'text-orange-500 font-semibold';
    return 'text-yellow-600 font-semibold';
  }

  getStockIcon(stock: number): string {
    if (stock === 0) return '🚫';
    if (stock <= 3) return '🔴';
    if (stock <= 5) return '🟠';
    return '🟡';
  }
}
