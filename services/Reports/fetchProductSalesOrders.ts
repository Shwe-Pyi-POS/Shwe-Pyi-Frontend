import axios from "../axios";
import type { FetchOrdersResponse } from "../Order/fetchOrders";

interface ProductOrdersQuery {
  inventoryId: string;
  storefrontId?: string;
  saleType: "storefront" | "direct-sale" | null;
  startDate: string | null;
  endDate: string | null;
  unitPrice?: number;
  buyingPrice?: number;
  page: number;
  limit: number;
}

export async function fetchProductSalesOrders(
  params: ProductOrdersQuery,
  signal: AbortSignal,
) {
  const { data } = await axios.get<FetchOrdersResponse>("/sale-report/products/orders", {
    params,
    signal,
  });
  return data;
}
