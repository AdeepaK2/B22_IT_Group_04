// Area: SAL – Sales Management (owner: Nethmal).
// Minimal clean-up helper added by 224110P (Category). Extend THIS file – do not create another one.

import { MAX_PAGE_SIZE } from "../../api/common/apiClient";
import { salesApi } from "../../api/sales/salesApi";

/** Deletes every sale (a plant with sales records cannot be deleted). */
export function deleteAllSales(token: string): void {
  salesApi.list(token, { size: MAX_PAGE_SIZE }).then((response) => {
    if (response.status !== 200 || !response.body.data) {
      throw new Error(`Clean-up failed: could not list sales: HTTP ${response.status}`);
    }
    const sales = response.body.data.content;
    if (sales.length === 0) {
      return;
    }
    sales.forEach((sale) => {
      salesApi.remove(token, sale.id).then((deleted) => {
        if (deleted.status !== 200) {
          throw new Error(
            `Clean-up failed: could not delete sale ${sale.id} of "${sale.plantName}": ` +
              `HTTP ${deleted.status} – ${deleted.body.message}`,
          );
        }
      });
    });
    deleteAllSales(token);
  });
}
