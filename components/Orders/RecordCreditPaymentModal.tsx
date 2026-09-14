import React, { useState, useEffect } from "react";
import {
  X,
  DollarSign,
  CreditCard,
  Receipt,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Order } from "../../services/Order/fetchOrders";
import { createCreditRecord } from "../../services/Credit/createCreditRecord";
import { useLanguage } from "../../context/LanguageContext";
import { toast } from "sonner";

interface RecordCreditPaymentModalProps {
  isOpen: boolean;
  order: Order;
  onClose: () => void;
  onSuccess: () => void;
}

export const RecordCreditPaymentModal: React.FC<RecordCreditPaymentModalProps> = ({
  isOpen,
  order,
  onClose,
  onSuccess,
}) => {
  const { t } = useLanguage();

  const totalAmount = order.finalAmount || 0;
  const currentPaid = order.paidAmount || 0;
  const remainingBalance =
    order.remainingBalance !== undefined && order.remainingBalance !== null
      ? order.remainingBalance
      : Math.max(0, totalAmount - currentPaid);

  const [paidAmount, setPaidAmount] = useState<number | "">(remainingBalance > 0 ? remainingBalance : "");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset form when modal opens or order changes
  useEffect(() => {
    if (isOpen) {
      setPaidAmount(remainingBalance > 0 ? remainingBalance : "");
      setPaymentMethod("cash");
      setNotes("");
      setIsSubmitting(false);
    }
  }, [isOpen, order._id, remainingBalance]);

  if (!isOpen) return null;

  const numAmount = typeof paidAmount === "number" ? paidAmount : 0;
  const isExceeded = numAmount > remainingBalance;
  const isValidAmount = numAmount > 0 && !isExceeded;
  const remainingAfterPayment = Math.max(0, remainingBalance - numAmount);

  const paymentMethods = [
    { value: "cash", label: "Cash (ငွေသား)" },
    { value: "kpay", label: "KBZ Pay" },
    { value: "wavepay", label: "Wave Pay" },
    { value: "ayapay", label: "AYA Pay" },
    { value: "uabpay", label: "UAB Pay" },
    { value: "bank_transfer", label: "Bank Transfer" },
    { value: "MMQR", label: "MMQR" },
  ];

  const handlePayFull = () => {
    setPaidAmount(remainingBalance);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isValidAmount) {
      if (numAmount <= 0) {
        toast.error(t("creditDetail.enterAmount") || "Please enter a valid payment amount");
      } else if (isExceeded) {
        toast.error(
          `${t("creditDetail.exceedsRemaining") || "Payment exceeds remaining balance by"} ${(
            numAmount - remainingBalance
          ).toLocaleString()} MMK`
        );
      }
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await createCreditRecord({
        orderId: order._id,
        paidAmount: numAmount,
        paymentMethod,
        notes: notes.trim() || undefined,
      });

      if (response.success) {
        toast.success(
          t("creditDetail.paymentRecorded") || "Credit payment recorded successfully"
        );
        onSuccess();
      } else {
        toast.error(response.message || t("creditDetail.failedToRecord") || "Failed to record payment");
      }
    } catch (error: any) {
      console.error("Error creating credit record:", error);
      toast.error(t("creditDetail.failedToRecord") || "Failed to record payment");
    } finally {
      setIsSubmitting(false);
    }
  };

  const customerName =
    (typeof order.creditPersonId === "object" ? order.creditPersonId?.name : null) ||
    order.customerName?.trim() ||
    null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-100 transform transition-all">
        {/* Modal Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b bg-emerald-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700 shadow-sm">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                {t("creditDetail.recordPayment") || "Record Credit Payment"}
              </h3>
              <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                <Receipt className="w-3.5 h-3.5 text-slate-400" />
                <span>Order: </span>
                <span className="font-semibold text-emerald-700">{order.orderNumber}</span>
                {customerName && (
                  <>
                    <span className="text-slate-300">•</span>
                    <span className="text-slate-600 font-medium">{customerName}</span>
                  </>
                )}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Summary Card */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80 space-y-2.5 text-sm">
            <div className="flex justify-between items-center text-slate-600">
              <span>{t("creditDetail.orderTotal") || "Order Total"}:</span>
              <span className="font-semibold text-slate-800">
                {totalAmount.toLocaleString()} MMK
              </span>
            </div>
            <div className="flex justify-between items-center text-slate-600">
              <span>{t("creditDetail.alreadyPaid") || "Paid So Far"}:</span>
              <span className="font-semibold text-emerald-600">
                {currentPaid.toLocaleString()} MMK
              </span>
            </div>
            <div className="flex justify-between items-center pt-2.5 border-t border-slate-200">
              <span className="font-medium text-slate-700">
                {t("creditDetail.remaining") || "Remaining Balance"}:
              </span>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-orange-600">
                  {remainingBalance.toLocaleString()} MMK
                </span>
                {remainingBalance > 0 && (
                  <button
                    type="button"
                    onClick={handlePayFull}
                    className="text-xs font-semibold bg-emerald-100 hover:bg-emerald-200 text-emerald-800 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                  >
                    {t("creditDetail.payFull") || "Pay Full"}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Amount Input */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-sm font-medium text-slate-700">
                {t("creditDetail.amount") || "Payment Amount (MMK)"}{" "}
                <span className="text-red-500">*</span>
              </label>
              {remainingBalance > 0 && (
                <button
                  type="button"
                  onClick={handlePayFull}
                  className="text-xs text-emerald-600 hover:text-emerald-700 font-medium hover:underline"
                >
                  {t("creditDetail.payFull") || "Pay Full"} ({remainingBalance.toLocaleString()} MMK)
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type="number"
                min="1"
                max={remainingBalance > 0 ? remainingBalance : undefined}
                className={`w-full text-base font-semibold border rounded-xl p-3 pl-4 pr-16 outline-none transition-all ${
                  isExceeded
                    ? "border-red-400 bg-red-50/20 focus:ring-2 focus:ring-red-400"
                    : "border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                }`}
                placeholder={t("creditDetail.enterAmount") || "Enter payment amount"}
                value={paidAmount}
                onChange={(e) => {
                  const val = e.target.value;
                  setPaidAmount(val === "" ? "" : Number(val));
                }}
                autoFocus
              />
              <span className="absolute right-3.5 top-3.5 text-xs font-semibold text-slate-400">
                MMK
              </span>
            </div>

            {/* Real-time remaining preview or error alert */}
            {numAmount > 0 && (
              <div className="mt-2 text-xs">
                {isExceeded ? (
                  <div className="flex items-center gap-1.5 text-red-600 font-medium bg-red-50 p-2 rounded-lg border border-red-200">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>
                      {t("creditDetail.exceedsRemaining") || "Exceeds remaining balance by"}{" "}
                      {(numAmount - remainingBalance).toLocaleString()} MMK
                    </span>
                  </div>
                ) : (
                  <div className="flex justify-between items-center text-slate-600 bg-emerald-50/60 p-2 rounded-lg border border-emerald-200/60">
                    <span className="flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      {t("creditDetail.remainingAfterPayment") || "Remaining After Payment"}:
                    </span>
                    <span
                      className={`font-bold ${
                        remainingAfterPayment === 0 ? "text-emerald-700" : "text-orange-600"
                      }`}
                    >
                      {remainingAfterPayment === 0
                        ? t("creditOrders.statusFullyPaid") || "Fully Paid (၀ MMK)"
                        : `${remainingAfterPayment.toLocaleString()} MMK`}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Payment Method Selector */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center gap-1.5">
              <CreditCard className="w-4 h-4 text-slate-500" />
              {t("creditDetail.paymentMethod") || "Payment Method"}
            </label>
            <select
              className="w-full border border-slate-300 rounded-xl p-3 bg-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none text-slate-800 font-medium"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              {paymentMethods.map((method) => (
                <option key={method.value} value={method.value}>
                  {method.label}
                </option>
              ))}
            </select>
          </div>

          {/* Notes (Optional) */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              {t("pos.note") || "Note / Remark"} (Optional)
            </label>
            <input
              type="text"
              className="w-full border border-slate-300 rounded-xl p-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none placeholder:text-slate-400"
              placeholder="e.g., Payment received via shop or bank..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {/* Modal Footer Buttons */}
          <div className="pt-2 border-t flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 text-slate-600 hover:bg-slate-100 rounded-xl text-sm font-semibold transition-colors"
            >
              {t("common.cancel") || "Cancel"}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !isValidAmount}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t("common.loading") || "Processing..."}</span>
                </>
              ) : (
                <>
                  <DollarSign className="w-4 h-4" />
                  <span>{t("creditDetail.recordPayment") || "Record Payment"}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
