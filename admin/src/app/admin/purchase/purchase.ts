import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { API_URL } from '../../api/api';
import { FormsModule } from '@angular/forms';

interface PurchaseDetail {
  id: number;
  productId: number;
  quantity: number;
  coste: number;
  subtotal: number;
  product: {
    id: number;
    name: string;
    barcode: string;
  };
}

interface PurchaseData {
  id: number;
  description: string;
  total: number;
  createdAt: string;
  details: PurchaseDetail[];
}

@Component({
  selector: 'app-purchase',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './purchase.html',
  styleUrls: ['./purchase.css']
})
export class Purchase implements OnInit {
  private http = inject(HttpClient);
  
  purchases: PurchaseData[] = [];
  loading = false;
  showModal = false;
  showDetailModal = false;
  selectedPurchase: PurchaseData | null = null;
  
  // Paginación
  currentPage = 1;
  totalPages = 1;
  limit = 10;
  
  // Nuevo compra
  newPurchase = {
    description: '',
    details: [{ productId: 0, quantity: 0, coste: 0 }]
  };
  
  products: any[] = [];

  ngOnInit() {
    this.loadPurchases();
    this.loadProducts();
  }

  loadPurchases() {
    this.loading = true;
    this.http.get<any>(`${API_URL}/purchase?page=${this.currentPage}&limit=${this.limit}`)
      .subscribe({
        next: (response) => {
          this.purchases = response.data;
          this.totalPages = response.meta.totalPages;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading purchases:', error);
          this.loading = false;
        }
      });
  }

  loadProducts() {
    this.http.get<any>(`${API_URL}/product?limit=1000`)
      .subscribe({
        next: (response) => {
          this.products = response.data;
        },
        error: (error) => console.error('Error loading products:', error)
      });
  }

  openModal() {
    this.showModal = true;
    this.newPurchase = {
      description: '',
      details: [{ productId: 0, quantity: 0, coste: 0 }]
    };
  }

  closeModal() {
    this.showModal = false;
  }

  addDetail() {
    this.newPurchase.details.push({ productId: 0, quantity: 0, coste: 0 });
  }

  removeDetail(index: number) {
    if (this.newPurchase.details.length > 1) {
      this.newPurchase.details.splice(index, 1);
    }
  }

  createPurchase() {
    // Validación mejorada
    if (!this.newPurchase.description.trim()) {
      alert('Por favor ingrese una descripción');
      return;
    }

    if (this.newPurchase.details.length === 0) {
      alert('Debe agregar al menos un producto');
      return;
    }

    // Validar cada detalle
    for (let i = 0; i < this.newPurchase.details.length; i++) {
      const detail = this.newPurchase.details[i];
      
      if (!detail.productId || detail.productId === 0) {
        alert(`Por favor seleccione un producto en la línea ${i + 1}`);
        return;
      }
      
      if (!detail.quantity || detail.quantity <= 0) {
        alert(`La cantidad debe ser mayor a 0 en la línea ${i + 1}`);
        return;
      }
      
      if (detail.coste === undefined || detail.coste === null || detail.coste < 0) {
        alert(`El costo debe ser mayor o igual a 0 en la línea ${i + 1}`);
        return;
      }
    }

    console.log('📦 Datos a enviar:', JSON.stringify(this.newPurchase, null, 2));

    this.http.post(`${API_URL}/purchase`, this.newPurchase)
      .subscribe({
        next: () => {
          this.closeModal();
          this.loadPurchases();
        },
        error: (error) => {
          console.error('❌ Error del servidor:', error);
          const message = error.error?.message || error.message || 'Error desconocido';
          alert('Error al crear compra: ' + message);
        }
      });
  }

  viewDetails(purchase: PurchaseData) {
    this.selectedPurchase = purchase;
    this.showDetailModal = true;
  }

  closeDetailModal() {
    this.showDetailModal = false;
    this.selectedPurchase = null;
  }

  deletePurchase(id: number) {
    if (confirm('¿Está seguro de eliminar este compra? Esto revertirá el stock.')) {
      this.http.delete(`${API_URL}/purchase/${id}`)
        .subscribe({
          next: () => this.loadPurchases(),
          error: (error) => alert('Error al eliminar: ' + error.error.message)
        });
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.loadPurchases();
    }
  }

  prevPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.loadPurchases();
    }
  }
}
