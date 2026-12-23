import React, { useState, useEffect } from "react";
import { Store } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { Navigate } from "react-router-dom";
import { toast } from "sonner";
import {
  fetchLocationProfiles,
  LocationProfile,
} from "../services/Location/fetchLocationProfiles";
import {
  fetchSaleReport,
  fetchAllStorefrontsSaleReport,
  SaleReportResponse,
} from "../services/Reports/fetchSaleReport";
import {
  fetchPaidOrdersReport,
  fetchAllStorefrontsPaidOrdersReport,
  PaidOrdersReportResponse,
} from "../services/Reports/fetchPaidOrdersReport";
import {
  fetchCreditOrdersReport,
  fetchAllStorefrontsCreditOrdersReport,
  CreditOrdersReportResponse,
} from "../services/Reports/fetchCreditOrdersReport";
import {
  fetchCreditRecords,
  CreditRecord,
} from "../services/Reports/fetchCreditRecords";
import {
  fetchProductSalesStatistics,
  fetchAllStorefrontsProductSalesStatistics,
  ProductSalesStatisticsResponse,
} from "../services/Reports/fetchProductSalesStatistics";
import {
  fetchStorefrontStock,
  StorefrontStockItem,
} from "../services/Storefront/fetchStorefrontStock";
import { fetchExpenses } from "../services/Expense/fetchExpenses";
import { fetchActiveStorefronts } from "../services/Storefront/fetchStorefrontProfiles";
import {
  fetchFOCOrders,
  fetchAllStorefrontsFOCOrders,
  FOCOrder,
} from "../services/Reports/fetchFOCOrders";
import {
  ReportsHeader,
  ReportsDataSource,
} from "../components/Reports/ReportsHeader";
import { ReportTabs, type TabType } from "../components/Reports/ReportTabs";
import { OverallReportTab } from "../components/Reports/OverallReportTab";
import { PaidOrdersTab } from "../components/Reports/PaidOrdersTab";
import { CreditOrdersTab } from "../components/Reports/CreditOrdersTab";
import { SaleStatisticsTab } from "../components/Reports/SaleStatisticsTab";
import { TotalRevenueTab } from "../components/Reports/TotalRevenueTab";
import { FOCTab } from "../components/Reports/FOCTab";

// Helper function to get today's date
const getToday = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
};

export const Reports: React.FC = () => {
  const { t } = useLanguage();
  let admin;
  try {
    admin = JSON.parse(localStorage.getItem("adminData") || "null");
  } catch {
    return <Navigate to="/" replace />;
  }
  if (admin?.role === "cashier") {
    const location = admin.locationId;
    if (location != null && (!location._id || location.type !== "storefront")) {
      return <p className="p-6">{t("reports.storefrontRequired")}</p>;
    }
    return <ReportsPage key={location?._id ?? "all"} statisticsOnly cashierStorefront={location ?? undefined} />;
  }
  if (admin?.role !== "owner" && admin?.role !== "admin") {
    return <Navigate to="/" replace />;
  }
  return <ReportsPage />;
};

interface ReportsPageProps {
  statisticsOnly?: boolean;
  cashierStorefront?: LocationProfile;
}

const ReportsPage: React.FC<ReportsPageProps> = ({
  statisticsOnly = false,
  cashierStorefront,
}) => {
  const [storefronts, setStorefronts] = useState<LocationProfile[]>([]);
  const [saleReports, setSaleReports] = useState<SaleReportResponse[]>([]);
  const [allStorefrontsReport, setAllStorefrontsReport] =
    useState<SaleReportResponse | null>(null);
  const [paidOrdersReport, setPaidOrdersReport] =
    useState<PaidOrdersReportResponse | null>(null);
  const [allStorefrontsPaidOrdersReport, setAllStorefrontsPaidOrdersReport] =
    useState<PaidOrdersReportResponse | null>(null);
  const [creditOrdersReport, setCreditOrdersReport] =
    useState<CreditOrdersReportResponse | null>(null);
  const [
    allStorefrontsCreditOrdersReport,
    setAllStorefrontsCreditOrdersReport,
  ] = useState<CreditOrdersReportResponse | null>(null);
  const [creditRecordsData, setCreditRecordsData] = useState<CreditRecord[]>(
    [],
  );
  const [cumulativeCreditRecordsData, setCumulativeCreditRecordsData] =
    useState<CreditRecord[]>([]);
  const [productSalesStatistics, setProductSalesStatistics] =
    useState<ProductSalesStatisticsResponse | null>(null);
  const [
    allStorefrontsProductSalesStatistics,
    setAllStorefrontsProductSalesStatistics,
  ] = useState<ProductSalesStatisticsResponse | null>(null);
  const [storefrontStock, setStorefrontStock] = useState<StorefrontStockItem[]>(
    [],
  );
  const [allStorefrontsStock, setAllStorefrontsStock] = useState<
    StorefrontStockItem[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [buyingCost, setBuyingCost] = useState<number>(0);
  const [totalExpense, setTotalExpense] = useState<number>(0);
  const [loadingProfit, setLoadingProfit] = useState(false);
  const [loadingPaidOrders, setLoadingPaidOrders] = useState(false);
  const [loadingCreditOrders, setLoadingCreditOrders] = useState(false);
  const [loadingStatistics, setLoadingStatistics] = useState(false);
  const statisticsRequest = React.useRef(0);
  const [loadingRevenue, setLoadingRevenue] = useState(false);
  const [loadingFOC, setLoadingFOC] = useState(false);
  const [locationId, setSelectedStorefront] = useState("all");
  const [selectedTab, setActiveTab] = useState<TabType>("overall");
  const selectedStorefront = cashierStorefront?._id ?? locationId;
  const activeTab = statisticsOnly ? "statistics" : selectedTab;
  // Initialize dates to today
  const [startDate, setStartDate] = useState<Date | null>(getToday());
  const [endDate, setEndDate] = useState<Date | null>(getToday());
  const [focOrders, setFocOrders] = useState<FOCOrder[]>([]);
  const [allStorefrontsFocOrders, setAllStorefrontsFocOrders] = useState<
    FOCOrder[]
  >([]);

  const [reportsDataSource, setReportsDataSource] =
    useState<ReportsDataSource>("all");

  const reportSaleType =
    reportsDataSource === "all"
      ? null
      : reportsDataSource === "direct-sale"
        ? "direct-sale"
        : "storefront";

  const selectedLocation = storefronts.find((sf) => sf._id === selectedStorefront);
  const isWarehouse = selectedLocation?.type === "warehouse";

  // The cashier view never loads Overall, which normally populates the location picker.
  useEffect(() => {
    if (!statisticsOnly || cashierStorefront) return;
    let cancelled = false;
    fetchActiveStorefronts()
      .then((locations) => {
        if (!cancelled) setStorefronts(locations);
      })
      .catch(() => {
        if (!cancelled) toast.error("Failed to load storefronts");
      });
    return () => { cancelled = true; };
  }, [statisticsOnly, cashierStorefront]);

  useEffect(() => {
    if (isWarehouse && activeTab !== "overall") {
      setActiveTab("overall");
    }
  }, [isWarehouse, activeTab]);

  useEffect(() => {
    if (isWarehouse) {
      loadOverallProfitDetails();
      return;
    }

    if (selectedStorefront !== "all") {
      if (activeTab === "paid") {
        loadPaidOrdersReport();
      } else if (activeTab === "credit") {
        loadCreditOrdersReport();
      } else if (activeTab === "statistics") {
        loadProductSalesStatistics();
      } else if (activeTab === "revenue") {
        loadRevenueData();
      } else if (activeTab === "foc") {
        loadFOCOrders();
      } else if (activeTab === "overall") {
        loadReports();
        loadOverallProfitDetails();
      }
    } else {
      // Load all storefronts reports when "all" is selected
      if (activeTab === "paid") {
        loadAllStorefrontsPaidOrdersReport();
      } else if (activeTab === "credit") {
        loadAllStorefrontsCreditOrdersReport();
      } else if (activeTab === "statistics") {
        loadProductSalesStatistics();
      } else if (activeTab === "revenue") {
        loadRevenueData();
      } else if (activeTab === "foc") {
        loadAllStorefrontsFOCOrders();
      } else if (activeTab === "overall") {
        loadReports();
        loadOverallProfitDetails();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedStorefront, activeTab, startDate, endDate, reportsDataSource, isWarehouse]);

  const formatDateForAPI = (date: Date | null): string | null => {
    if (!date) return null;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const loadReports = async () => {
    setLoading(true);
    try {
      const locationResponse = await fetchLocationProfiles();
      if (locationResponse.success) {
        const storefrontList = locationResponse.data.filter(
          (loc) => (loc.type === "storefront" || loc.type === "warehouse") && loc.status === "active",
        );
        setStorefronts(storefrontList.reverse());

        const startDateStr = formatDateForAPI(startDate);
        const endDateStr = formatDateForAPI(endDate);

        // Load all storefronts report
        const allReportResponse = await fetchAllStorefrontsSaleReport(
          startDateStr,
          endDateStr,
          reportSaleType,
        );
        setAllStorefrontsReport(allReportResponse);

        // Load individual storefront reports (exclude warehouses because they have no sales)
        const storefrontOnlyList = storefrontList.filter((loc) => loc.type === "storefront");
        const reports = await Promise.all(
          storefrontOnlyList.map((storefront) =>
            fetchSaleReport(
              storefront._id,
              startDateStr,
              endDateStr,
              reportSaleType,
            ),
          ),
        );
        setSaleReports(reports);

        // Don't auto-switch away from "all" (needed for direct-sale where storefront can be null).
        if (storefrontList.length > 0 && !selectedStorefront) {
          setSelectedStorefront(storefrontList[0]._id);
        }
      } else {
        toast.error("Failed to load storefronts");
      }
    } catch (error) {
      console.error("Error loading reports:", error);
      toast.error("Failed to load reports");
    } finally {
      setLoading(false);
    }
  };

  const loadOverallProfitDetails = async () => {
    setLoadingProfit(true);
    try {
      const startDateStr = formatDateForAPI(startDate);
      const endDateStr = formatDateForAPI(endDate);

      // 1. Fetch buying cost
      let buyingCostVal = 0;
      if (!isWarehouse) {
        if (selectedStorefront === "all") {
          const statsResponse = await fetchAllStorefrontsProductSalesStatistics(
            startDateStr,
            endDateStr,
            reportSaleType,
          );
          if (statsResponse.success && statsResponse.data.totals) {
            buyingCostVal = statsResponse.data.totals.totalBuyingCost || 0;
          }
        } else {
          const statsResponse = await fetchProductSalesStatistics(
            selectedStorefront,
            startDateStr,
            endDateStr,
            reportSaleType,
          );
          if (statsResponse.success && statsResponse.data.totals) {
            buyingCostVal = statsResponse.data.totals.totalBuyingCost || 0;
          }
        }
      }
      setBuyingCost(buyingCostVal);

      // 2. Fetch expenses
      const expenseLocId = selectedStorefront === "all" ? null : selectedStorefront;
      const expenseResponse = await fetchExpenses(startDateStr, endDateStr, expenseLocId);
      if (expenseResponse.success) {
        const totalExp = expenseResponse.data.reduce((sum, item) => sum + (item.amount || 0), 0);
        setTotalExpense(totalExp);
      } else {
        setTotalExpense(0);
      }
    } catch (error) {
      console.error("Error loading overall profit details:", error);
    } finally {
      setLoadingProfit(false);
    }
  };

  const loadPaidOrdersReport = async () => {
    if (selectedStorefront === "all") return;

    setLoadingPaidOrders(true);
    try {
      const startDateStr = formatDateForAPI(startDate);
      const endDateStr = formatDateForAPI(endDate);
      const response = await fetchPaidOrdersReport(
        selectedStorefront,
        startDateStr,
        endDateStr,
        reportSaleType,
      );
      setPaidOrdersReport(response);
    } catch (error) {
      console.error("Error loading paid orders report:", error);
      toast.error("Failed to load paid orders report");
    } finally {
      setLoadingPaidOrders(false);
    }
  };

  const loadAllStorefrontsPaidOrdersReport = async () => {
    setLoadingPaidOrders(true);
    try {
      const startDateStr = formatDateForAPI(startDate);
      const endDateStr = formatDateForAPI(endDate);
      const response = await fetchAllStorefrontsPaidOrdersReport(
        startDateStr,
        endDateStr,
        reportSaleType,
      );
      setAllStorefrontsPaidOrdersReport(response);
    } catch (error) {
      console.error("Error loading all storefronts paid orders report:", error);
      toast.error("Failed to load all storefronts paid orders report");
    } finally {
      setLoadingPaidOrders(false);
    }
  };

  const loadCreditOrdersReport = async () => {
    if (selectedStorefront === "all") return;

    setLoadingCreditOrders(true);
    try {
      const startDateStr = formatDateForAPI(startDate);
      const endDateStr = formatDateForAPI(endDate);
      const response = await fetchCreditOrdersReport(
        selectedStorefront,
        startDateStr,
        endDateStr,
        reportSaleType,
      );
      setCreditOrdersReport(response);
    } catch (error) {
      console.error("Error loading credit orders report:", error);
      toast.error("Failed to load credit orders report");
    } finally {
      setLoadingCreditOrders(false);
    }
  };

  const loadAllStorefrontsCreditOrdersReport = async () => {
    setLoadingCreditOrders(true);
    try {
      const startDateStr = formatDateForAPI(startDate);
      const endDateStr = formatDateForAPI(endDate);
      const response = await fetchAllStorefrontsCreditOrdersReport(
        startDateStr,
        endDateStr,
        reportSaleType,
      );
      setAllStorefrontsCreditOrdersReport(response);
    } catch (error) {
      console.error(
        "Error loading all storefronts credit orders report:",
        error,
      );
      toast.error("Failed to load all storefronts credit orders report");
    } finally {
      setLoadingCreditOrders(false);
    }
  };

  const loadProductSalesStatistics = async () => {
    // Ignore stale responses when switching branches or date ranges quickly.
    const request = ++statisticsRequest.current;
    setLoadingStatistics(true);
    try {
      const start = formatDateForAPI(startDate);
      const end = formatDateForAPI(endDate);
      const all = selectedStorefront === "all";
      const response = all
        ? await fetchAllStorefrontsProductSalesStatistics(start, end, reportSaleType)
        : await fetchProductSalesStatistics(selectedStorefront, start, end, reportSaleType);
      if (request !== statisticsRequest.current) return;
      if (all) setAllStorefrontsProductSalesStatistics(response);
      else setProductSalesStatistics(response);
    } catch (error) {
      if (request !== statisticsRequest.current) return;
      console.error("Error loading product sales statistics:", error);
      toast.error("Failed to load product sales statistics");
    } finally {
      if (request === statisticsRequest.current) setLoadingStatistics(false);
    }
  };

  // const loadStorefrontStock = async () => {
  //   if (selectedStorefront === "all") return;

  //   setLoadingRevenue(true);
  //   try {
  //     const response = await fetchStorefrontStock(selectedStorefront);
  //     if (response.success) {
  //       setStorefrontStock(response.data);
  //     } else {
  //       toast.error("Failed to load storefront inventory");
  //     }
  //   } catch (error) {
  //     console.error("Error loading storefront stock:", error);
  //     toast.error("Failed to load storefront inventory");
  //   } finally {
  //     setLoadingRevenue(false);
  //   }
  // };

  // const loadAllStorefrontsStock = async () => {
  //   setLoadingRevenue(true);
  //   try {
  //     // This would need to be implemented - for now using empty array
  //     setAllStorefrontsStock([]);
  //   } catch (error) {
  //     console.error("Error loading all storefronts stock:", error);
  //     toast.error("Failed to load all storefronts stock");
  //   } finally {
  //     setLoadingRevenue(false);
  //   }
  // };

  const loadFOCOrders = async () => {
    if (selectedStorefront === "all") return;

    setLoadingFOC(true);
    try {
      const startDateStr = formatDateForAPI(startDate);
      const endDateStr = formatDateForAPI(endDate);
      const response = await fetchFOCOrders(
        selectedStorefront,
        startDateStr,
        endDateStr,
        reportSaleType,
      );
      setFocOrders(response);
    } catch (error) {
      console.error("Error loading FOC orders:", error);
      toast.error("Failed to load FOC orders");
    } finally {
      setLoadingFOC(false);
    }
  };

  const loadAllStorefrontsFOCOrders = async () => {
    setLoadingFOC(true);
    try {
      const startDateStr = formatDateForAPI(startDate);
      const endDateStr = formatDateForAPI(endDate);
      const response = await fetchAllStorefrontsFOCOrders(
        startDateStr,
        endDateStr,
        reportSaleType,
      );
      setAllStorefrontsFocOrders(response);
    } catch (error) {
      console.error("Error loading all storefronts FOC orders:", error);
      toast.error("Failed to load all storefronts FOC orders");
    } finally {
      setLoadingFOC(false);
    }
  };

  const loadRevenueData = async () => {
    setLoadingRevenue(true);
    try {
      // For revenue tab, we use single date mode, so startDate and endDate should be the same (the chosen date).
      // However, for Credit Remaining, we want "2025-12-01" to chosen date.
      const chosenDateStr = formatDateForAPI(endDate); // endDate is the chosen date in single mode
      const fixedStartStr = "2025-12-01";

      if (selectedStorefront === "all") {
        const [
          stockResponse,
          creditResponse,
          paidResponse,
          creditRecordsResponse,
          cumulativeCreditRecordsResponse,
        ] = await Promise.all([
          fetchStorefrontStock(),
          fetchAllStorefrontsCreditOrdersReport(
            fixedStartStr,
            chosenDateStr,
            reportSaleType,
          ),
          fetchAllStorefrontsPaidOrdersReport(
            chosenDateStr,
            chosenDateStr,
            reportSaleType,
          ),
          fetchCreditRecords(
            chosenDateStr || undefined,
            chosenDateStr || undefined,
            "all",
          ),
          fetchCreditRecords(fixedStartStr, chosenDateStr || undefined, "all"),
        ]);

        if (stockResponse.success) setAllStorefrontsStock(stockResponse.data);
        setAllStorefrontsCreditOrdersReport(creditResponse);
        setAllStorefrontsPaidOrdersReport(paidResponse);
        if (creditRecordsResponse.success) {
          setCreditRecordsData(creditRecordsResponse.data);
        }
        if (cumulativeCreditRecordsResponse.success) {
          setCumulativeCreditRecordsData(cumulativeCreditRecordsResponse.data);
        }
      } else {
        const [
          stockResponse,
          creditResponse,
          paidResponse,
          creditRecordsResponse,
          cumulativeCreditRecordsResponse,
        ] = await Promise.all([
          fetchStorefrontStock(selectedStorefront),
          fetchCreditOrdersReport(
            selectedStorefront,
            fixedStartStr,
            chosenDateStr,
            reportSaleType,
          ),
          fetchPaidOrdersReport(
            selectedStorefront,
            chosenDateStr,
            chosenDateStr,
            reportSaleType,
          ),
          fetchCreditRecords(
            chosenDateStr || undefined,
            chosenDateStr || undefined,
            selectedStorefront,
          ),
          fetchCreditRecords(
            fixedStartStr,
            chosenDateStr || undefined,
            selectedStorefront,
          ),
        ]);

        if (stockResponse.success) setStorefrontStock(stockResponse.data);
        setCreditOrdersReport(creditResponse);
        setPaidOrdersReport(paidResponse);
        if (creditRecordsResponse.success)
          setCreditRecordsData(creditRecordsResponse.data);
        if (cumulativeCreditRecordsResponse.success)
          setCumulativeCreditRecordsData(cumulativeCreditRecordsResponse.data);
      }
    } catch (error) {
      console.error("Error loading revenue data:", error);
      toast.error("Failed to load revenue data");
    } finally {
      setLoadingRevenue(false);
    }
  };

  const handleTabChange = (tab: TabType) => {
    if (statisticsOnly) return;
    setActiveTab(tab);
    // Logic to reset date if switching away from revenue or to revenue handled by user choice or default
    // We don't force fixed start date anymore.

    if (selectedStorefront !== "all") {
      if (tab === "paid" && !paidOrdersReport) {
        loadPaidOrdersReport();
      } else if (tab === "credit" && !creditOrdersReport) {
        loadCreditOrdersReport();
      } else if (
        tab === "revenue" &&
        (storefrontStock.length === 0 ||
          !creditOrdersReport ||
          !paidOrdersReport)
      ) {
        loadRevenueData();
      }
    } else {
      if (tab === "paid" && !allStorefrontsPaidOrdersReport) {
        loadAllStorefrontsPaidOrdersReport();
      } else if (tab === "credit" && !allStorefrontsCreditOrdersReport) {
        loadAllStorefrontsCreditOrdersReport();
      } else if (
        tab === "revenue" &&
        (allStorefrontsStock.length === 0 ||
          !allStorefrontsCreditOrdersReport ||
          !allStorefrontsPaidOrdersReport)
      ) {
        loadRevenueData();
      }
    }
  };

  const handleRefresh = () => {
    if (!statisticsOnly) loadReports();
    if (activeTab === "overall") {
      loadOverallProfitDetails();
    } else if (activeTab === "paid") {
      if (selectedStorefront === "all") {
        loadAllStorefrontsPaidOrdersReport();
      } else {
        loadPaidOrdersReport();
      }
    } else if (activeTab === "credit") {
      if (selectedStorefront === "all") {
        loadAllStorefrontsCreditOrdersReport();
      } else {
        loadCreditOrdersReport();
      }
    } else if (activeTab === "statistics") {
      loadProductSalesStatistics();
    } else if (activeTab === "revenue") {
      loadRevenueData();
    }
  };

  const handleDateRangeChange = (
    newStartDate: Date | null,
    newEndDate: Date | null,
  ) => {
    setStartDate(newStartDate);
    setEndDate(newEndDate);
  };

  // Aggregate data from all storefronts (fallback)
  const aggregatedReport = saleReports.reduce(
    (acc, report) => {
      if (report.success) {
        acc.finalAmount += report.data.report.finalAmount;
        acc.paidAmount += report.data.report.paidAmount;
        acc.subTotal += report.data.report.subTotal;
        acc.tax += report.data.report.tax;
        acc.discount += report.data.report.discount;
        acc.transportFee += report.data.report.transportFee;
        acc.extraChange += report.data.report.extraChange;
        acc.orderCount += report.data.report.orderCount;
        acc.creditOrderCount += report.data.report.creditOrderCount;
        acc.paidOrderCount += report.data.report.paidOrderCount;
      }
      return acc;
    },
    {
      finalAmount: 0,
      paidAmount: 0,
      subTotal: 0,
      tax: 0,
      discount: 0,
      transportFee: 0,
      extraChange: 0,
      orderCount: 0,
      creditOrderCount: 0,
      paidOrderCount: 0,
    },
  );

  // Filter reports based on selected storefront
  const filteredReports =
    selectedStorefront === "all"
      ? saleReports
      : saleReports.filter(
          (report) =>
            report.data.storefront?._id === selectedStorefront ||
            // Some responses might use `id` instead of `_id`
            (report.data.storefront as unknown as { id?: string } | null)
              ?.id === selectedStorefront ||
            // Direct-sale aggregate responses may not include storefront at all
            report.data.storefront == null,
        );

  // Use the appropriate report based on selection
  const displayReport =
    selectedStorefront === "all"
      ? allStorefrontsReport?.data.report || aggregatedReport
      : filteredReports[0]?.data.report ||
        allStorefrontsReport?.data.report ||
        aggregatedReport;

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
      <ReportsHeader
        storefronts={cashierStorefront ? [cashierStorefront] : storefronts}
        fixedStorefront={!!cashierStorefront}
        selectedStorefront={selectedStorefront}
        onStorefrontChange={setSelectedStorefront}
        onRefresh={handleRefresh}
        loading={statisticsOnly ? loadingStatistics : loading}
        startDate={startDate}
        endDate={endDate}
        onDateRangeChange={handleDateRangeChange}
        reportDataSource={reportsDataSource}
        onReportDataSourceChange={setReportsDataSource}
      />

      <ReportTabs activeTab={activeTab} onTabChange={handleTabChange} statisticsOnly={statisticsOnly} />

      {/* Overall Tab */}
      {activeTab === "overall" && (
        <OverallReportTab
          displayReport={displayReport}
          saleReports={saleReports}
          allStorefrontsReport={allStorefrontsReport}
          selectedStorefront={selectedStorefront}
          loading={loading || loadingProfit}
          buyingCost={buyingCost}
          totalExpense={totalExpense}
          isWarehouse={isWarehouse}
        />
      )}

      {/* Paid Orders Tab */}
      {activeTab === "paid" && (
        <PaidOrdersTab
          paidOrdersReport={
            selectedStorefront === "all"
              ? allStorefrontsPaidOrdersReport
              : paidOrdersReport
          }
          loading={loadingPaidOrders}
        />
      )}

      {/* Credit Orders Tab */}
      {activeTab === "credit" && (
        <CreditOrdersTab
          creditOrdersReport={
            selectedStorefront === "all"
              ? allStorefrontsCreditOrdersReport
              : creditOrdersReport
          }
          loading={loadingCreditOrders}
        />
      )}

      {/* Sale Statistics Tab */}
      {activeTab === "statistics" && (
        <SaleStatisticsTab
          cashierView={statisticsOnly}
          saleType={reportSaleType}
          onOrderUpdate={handleRefresh}
          productSalesStatistics={
            selectedStorefront === "all"
              ? allStorefrontsProductSalesStatistics
              : productSalesStatistics
          }
          loading={loadingStatistics}
          startDate={startDate}
          endDate={endDate}
          selectedStorefront={selectedStorefront}
        />
      )}

      {/* FOC Products Tab */}
      {activeTab === "foc" && (
        <FOCTab
          focOrders={
            selectedStorefront === "all" ? allStorefrontsFocOrders : focOrders
          }
          loading={loadingFOC}
        />
      )}

      {/* Total Revenue Tab */}
      {activeTab === "revenue" && (
        <TotalRevenueTab
          storefrontStock={storefrontStock}
          allStorefrontsStock={allStorefrontsStock}
          selectedStorefront={selectedStorefront}
          loading={loadingRevenue}
          creditOrdersReport={creditOrdersReport}
          allStorefrontsCreditOrdersReport={allStorefrontsCreditOrdersReport}
          paidOrdersReport={paidOrdersReport}
          allStorefrontsPaidOrdersReport={allStorefrontsPaidOrdersReport}
          totalCreditPaidAmountFromRecords={creditRecordsData.reduce(
            (sum, record) => sum + (record.paidAmount || 0),
            0,
          )}
          totalCumulativeCreditPaidAmountFromRecords={cumulativeCreditRecordsData.reduce(
            (sum, record) => sum + (record.paidAmount || 0),
            0,
          )}
        />
      )}

      {/* Show message if no data available */}
      {((activeTab === "paid" &&
        ((selectedStorefront === "all" && !allStorefrontsPaidOrdersReport) ||
          (selectedStorefront !== "all" && !paidOrdersReport))) ||
        (activeTab === "credit" &&
          ((selectedStorefront === "all" &&
            !allStorefrontsCreditOrdersReport) ||
            (selectedStorefront !== "all" && !creditOrdersReport))) ||
        (activeTab === "statistics" &&
          ((selectedStorefront === "all" &&
            !allStorefrontsProductSalesStatistics) ||
            (selectedStorefront !== "all" && !productSalesStatistics))) ||
        (activeTab === "revenue" &&
          ((selectedStorefront === "all" && allStorefrontsStock.length === 0) ||
            (selectedStorefront !== "all" &&
              storefrontStock.length === 0)))) && (
        <div className="bg-white rounded-xl shadow-sm border p-12 text-center">
          <Store className="w-12 h-12 text-slate-400 mx-auto mb-4" />
          <p className="text-slate-600">
            Loading{" "}
            {activeTab === "statistics"
              ? "sale statistics"
              : activeTab === "revenue"
                ? "revenue data"
                : `${activeTab} orders`}{" "}
            report for{" "}
            {selectedStorefront === "all"
              ? "all storefronts"
              : "selected storefront"}
          </p>
        </div>
      )}
    </div>
  );
};
