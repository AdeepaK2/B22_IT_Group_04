// Area: SHP – Plant Catalog (owner: Dinushi). Guest lookup for the category filter regression.
import { apiRequest, PageOf } from "@api/common/apiClient";

interface CatalogPlant {
  id: number;
  name: string;
  stockStatus: string;
}

export function searchCatalog(search: string, categoryId?: number) {
  return apiRequest<PageOf<CatalogPlant>>({
    method: "GET",
    url: "/api/client/public/plants",
    qs: categoryId === undefined ? { search } : { search, categoryId },
  });
}
