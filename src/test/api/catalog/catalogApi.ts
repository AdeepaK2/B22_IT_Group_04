// Area: SHP – Plant Catalog (owner: Dinushi). Guest lookup for the category filter regression.
<<<<<<< HEAD
import { apiRequest, ApiResponse, PageOf } from "../common/apiClient";
=======
import { apiRequest, PageOf } from "@api/common/apiClient";
>>>>>>> origin/main

interface CatalogPlant {
  id: number;
  name: string;
  price: number;
  categoryId: number;
  categoryName: string;
  parentCategoryName: string | null;
  categoryPath: string;
  stockStatus: string;
  stockLabel: string;
  availableQuantity?: number;
  canBuy: boolean;
}

export interface BuyInformation {
  plantId: number;
  plantName: string;
  unitPrice: number;
  availableStock: number;
  outOfStock: boolean;
}

export interface Purchase {
  id: number;
  plantId: number;
  plantName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  purchaseDate: string;
}

export function searchCatalog(search: string, categoryId?: number) {
  return apiRequest<PageOf<CatalogPlant>>({
    method: "GET",
    url: "/api/client/public/plants",
    qs: categoryId === undefined ? { search } : { search, categoryId },
  });
}

export function getCatalog(query: Partial<{
  search: string;
  categoryId: number;
  page: number;
  size: number;
  sortBy: "name" | "price";
  sortDir: "asc" | "desc";
}> = {}) {
  return apiRequest<PageOf<CatalogPlant>>({ method: "GET", url: "/api/client/public/plants", qs: query });
}

export function getCatalogPlant(id: number | string) {
  return apiRequest<CatalogPlant>({ method: "GET", url: `/api/client/public/plants/${id}` });
}

export function getBuyInformation(token: string | undefined, id: number | string) {
  return apiRequest<BuyInformation>({ method: "GET", url: `/api/client/plants/${id}/buy-info`, token });
}

export function makePurchase(token: string, plantId: number, quantity: number) {
  return apiRequest<Purchase>({ method: "POST", url: "/api/client/purchases", token, body: { plantId, quantity } });
}

export function getPurchases(token: string | undefined, query: Partial<{ page: number; size: number }> = {}) {
  return apiRequest<PageOf<Purchase>>({ method: "GET", url: "/api/client/purchases", token, qs: query });
}
