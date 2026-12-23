import axios from "../axios";

export interface StorefrontProfile {
  _id: string;
  type: string;
  locationCode: string;
  locationName: string;
  storefrontName?: string;
  locationAddress: string;
  locationPhone: string;
  locationEmail?: string | null;
  managerName?: string | null;
  status: "active" | "inactive";
  description?: string;
  notes?: string;
  isDeleted?: boolean;
  deletedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

interface FetchStorefrontProfilesResponse {
  success: boolean;
  message: string;
  data: StorefrontProfile[];
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
  };
}

export const fetchActiveStorefronts = async (): Promise<StorefrontProfile[]> => {
  const storefronts: StorefrontProfile[] = [];
  let page = 1;
  while (true) {
    const { data } = await axios.get<FetchStorefrontProfilesResponse>(
      "/storefront-profile",
      { params: { status: "active", sortBy: "_id", sortOrder: "asc", page, limit: 100 } },
    );
    if (!data.success) throw new Error(data.message);
    storefronts.push(...data.data);
    if (!data.pagination || page >= data.pagination.totalPages) return storefronts;
    page++;
  }
};

export const fetchStorefrontProfiles =
  async (): Promise<FetchStorefrontProfilesResponse> => {
    try {
      const response = await axios.get("/storefront-profile");
      return response.data;
    } catch (error: any) {
      console.error("Error fetching storefront profiles:", error);
      return {
        success: false,
        message:
          error.response?.data?.message ||
          "Failed to fetch storefront profiles",
        data: [],
      };
    }
  };
