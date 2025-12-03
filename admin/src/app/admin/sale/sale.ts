import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { API_URL } from '../../api/api';
import { FormsModule } from '@angular/forms';

interface SaleDetail {
  id: number;
  productId: number;
  quantity: number;
  price: number;
  subtotal: number;
  product: {
    id: number;
    name: string;
    barcode: string;
  };
}

interface SaleData {
  id: number;
  description: string;
  total: number;
  createdAt: string;
  details: SaleDetail[];
}

@Component({
  selector: 'app-sale',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './sale.html',
  styleUrls: ['./sale.css']
})
export class Sale implements OnInit {
  private http = inject(HttpClient);
  
  sales: SaleData[] = [];
  loading = false;
  showModal = false;
  showDetailModal = false;
  selectedSale: SaleData | null = null;
  
  // Paginación
  currentPage = 1;
  totalPages = 1;
  limit = 10;
  
  // Nuevo venta (NO incluye price, se obtiene automáticamente del producto)
  newSale = {
    description: '',
    details: [{ productId: 0, quantity: 0 }]
  };
  
  products: any[] = [];

  ngOnInit() {
    this.loadSales();
    this.loadProducts();
  }

  loadSales() {
    this.loading = true;
    this.http.get<any>(`${API_URL}/sale?page=${this.currentPage}&limit=${this.limit}`)
      .subscribe({
        next: (response) => {
          this.sales = response.data;
          this.totalPages = response.meta.totalPages;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading sales:', error);
          this.loading = false;
        }
      });
  }

  loadProducts() {
    this.http.get<any>(`${API_URL}/product?limit=1000`)
      .subscribe({
        next: (response) => {
          this.products = response.data.filter((p: any) => p.isActive);
        },
        error: (error) => console.error('Error loading products:', error)
      });
  }

  openModal() {
    this.showModal = true;
    this.newSale = {
      description: '',
      details: [{ productId: 0, quantity: 0 }]
    };
  }

  closeModal() {
    this.showModal = false;
  }

  addDetail() {
    this.newSale.details.push({ productId: 0, quantity: 0 });
  }

  removeDetail(index: number) {
    if (this.newSale.details.length > 1) {
      this.newSale.details.splice(index, 1);
    }
  }

  createSale() {
    // Validación mejorada
    if (!this.newSale.description.trim()) {
      alert('Por favor ingrese una descripción');
      return;
    }

    if (this.newSale.details.length === 0) {
      alert('Debe agregar al menos un producto');
      return;
    }

    // Validar cada detalle (NO validamos precio porque se obtiene automáticamente)
    for (let i = 0; i < this.newSale.details.length; i++) {
      const detail = this.newSale.details[i];
      
      if (!detail.productId || detail.productId === 0) {
        alert(`Por favor seleccione un producto en la línea ${i + 1}`);
        return;
      }
      
      if (!detail.quantity || detail.quantity <= 0) {
        alert(`La cantidad debe ser mayor a 0 en la línea ${i + 1}`);
        return;
      }
    }

    console.log('📦 Datos a enviar:', JSON.stringify(this.newSale, null, 2));

    this.http.post(`${API_URL}/sale`, this.newSale)
      .subscribe({
        next: () => {
          this.closeModal();
          this.loadSales();
        },
        error: (error) => {
          console.error('❌ Error del servidor:', error);
          const message = error.error?.message || error.message || 'Error desconocido';
          alert('Error al crear venta: ' + message);
        }
      });
  }

  viewDetails(sale: SaleData) {
    this.selectedSale = sale;
    this.showDetailModal = true;
  }

  closeDetailModal() {
    this.showDetailModal = false;
    this.selectedSale = null;
  }

  deleteSale(id: number) {
    if (confirm('¿Está seguro de eliminar este venta? Esto revertirá el stock.')) {
      this.http.delete(`${API_URL}/sale/${id}`)
        .subscribe({
          next: () => this.loadSales(),
          error: (error) => alert('Error al eliminar: ' + error.error.message)
        });
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.loadSales();
    }
  }

  prevPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.loadSales();
    }
  }
}
