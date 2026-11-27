import React, { useEffect, useState, useRef } from "react";
import { PaymentSettings } from "../../types";
import { fetchPaymentSettings, updatePaymentSettings } from "../../api";
import { motion, AnimatePresence } from "motion/react";
import {
  QrCode,
  Upload,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Eye,
  Loader2,
  Copy,
  Check,
  CreditCard,
  HelpCircle,
  ExternalLink,
  X,
} from "lucide-react";
import ConfirmDialog from "../../components/ConfirmDialog";

const DEFAULT_QR_URL =
  "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=upi%3A%2F%2Fpay%3Fpa%3Dastrocloud%40upi%26pn%3DAstroCloud%2520Infrastructure%26cu%3DINR";

const DEFAULT_INSTRUCTIONS =
  "1. Scan the QR code using any UPI app (GPay, PhonePe, Paytm) or supported Banking app.\n2. Verify beneficiary: Astro Cloud Infrastructure.\n3. Enter the exact Final Payable Amount.\n4. Complete the transaction and take a clear screenshot showing Transaction ID/UTR.\n5. Upload the screenshot proof below and submit your order.";

export default function AdminPaymentSettings() {
  const [settings, setSettings] = useState<PaymentSettings>({
    qrImageUrl: DEFAULT_QR_URL,
    upiId: "astrocloud@upi",
    accountName: "Astro Cloud Infrastructure Ltd.",
    instructions: DEFAULT_INSTRUCTIONS,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [previewZoom, setPreviewZoom] = useState(false);

  const [showUrlEditor, setShowUrlEditor] = useState(false);
  const [urlDraft, setUrlDraft] = useState("");
  const [confirmAction, setConfirmAction] = useState<"reset" | "clear" | null>(null);
  const [qrImgError, setQrImgError] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const isMountedRef = useRef(true);
  const msgTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    loadSettings();
    return () => {
      isMountedRef.current = false;
      if (msgTimerRef.current) window.clearTimeout(msgTimerRef.current);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setQrImgError(false);
  }, [settings.qrImageUrl]);

  const flashSuccess = (msg: string, ms = 4000) => {
    setSuccessMsg(msg);
    if (msgTimerRef.current) window.clearTimeout(msgTimerRef.current);
    msgTimerRef.current = window.setTimeout(() => {
      if (isMountedRef.current) setSuccessMsg(null);
    }, ms);
  };

  const loadSettings = async () => {
    try {
      setLoading(true);
      const data = await fetchPaymentSettings();
      if (isMountedRef.current && data) {
        setSettings({
          qrImageUrl: data.qrImageUrl || DEFAULT_QR_URL,
          upiId: data.upiId || "",
          accountName: data.accountName || "",
          instructions: data.instructions || "",
          updatedAt: data.updatedAt,
        });
      }
    } catch (err: any) {
      if (isMountedRef.current) {
        setErrorMsg(err.message || "Failed to load payment settings.");
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const updated = await updatePaymentSettings({
        qrImageUrl: settings.qrImageUrl.trim(),
        upiId: settings.upiId.trim(),
        accountName: settings.accountName.trim(),
        instructions: settings.instructions.trim(),
      });
      setSettings(updated);
      flashSuccess("Payment settings updated successfully. Changes are live on checkout.");
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update payment settings.");
    } finally {
      setSaving(false);
    }
  };

  const executeConfirmAction = async () => {
    if (confirmAction === "clear") {
      setSettings((prev) => ({ ...prev, qrImageUrl: "" }));
      setConfirmAction(null);
      return;
    }

    if (confirmAction === "reset") {
      setSaving(true);
      try {
        const defaultPayload = {
          qrImageUrl: DEFAULT_QR_URL,
          upiId: "astrocloud@upi",
          accountName: "Astro Cloud Infrastructure Ltd.",
          instructions: DEFAULT_INSTRUCTIONS,
        };
        const updated = await updatePaymentSettings(defaultPayload);
        setSettings(updated);
        flashSuccess("Payment settings reset to default.", 3000);
      } catch (err: any) {
        setErrorMsg(err.message || "Failed to reset settings.");
      } finally {
        setSaving(false);
        setConfirmAction(null);
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      setErrorMsg("Please select a valid raster image file (PNG, JPG, WEBP).");
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setErrorMsg("Image size exceeds 8MB limit.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setSettings((prev) => ({ ...prev, qrImageUrl: result }));
      setErrorMsg(null);
      flashSuccess("New QR image loaded. Click Save Changes to publish.");
    };
    reader.onerror = () => {
      setErrorMsg("Error reading uploaded image.");
    };
    reader.readAsDataURL(file);
  };

  const applyCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlDraft.trim();
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
        setErrorMsg("QR Image URL must start with http:// or https://");
        return;
      }
    } catch {
      setErrorMsg("Please enter a valid http:// or https:// QR image URL.");
      return;
    }
    setErrorMsg(null);
    setSettings((prev) => ({ ...prev, qrImageUrl: trimmed }));
    setShowUrlEditor(false);
    flashSuccess("QR image URL updated. Click Save Changes to publish.");
  };

  const copyUpiToClipboard = async () => {
    if (!settings.upiId) return;
    try {
      await navigator.clipboard.writeText(settings.upiId);
    } catch {
      const el = document.createElement("textarea");
      el.value = settings.upiId;
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      try {
        document.execCommand("copy");
      } finally {
        document.body.removeChild(el);
      }
    }
    setCopiedUpi(true);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      if (isMountedRef.current) setCopiedUpi(false);
    }, 2000);
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-slate-400 text-sm">
        <Loader2 className="w-6 h-6 animate-spin text-indigo-400 mr-3" />
        Loading payment settings...
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center text-indigo-400 shrink-0">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold text-slate-100 tracking-tight">
              Payment Settings
            </h1>
            <p className="text-sm text-slate-400 mt-0.5">
              Configure checkout QR code, UPI beneficiary handle, and client instructions.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setConfirmAction("reset")}
            disabled={saving}
            className="px-3.5 py-2 bg-[#0F1624] border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Defaults
          </button>
          <button
            type="button"
            onClick={() => handleSave()}
            disabled={saving}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Save Changes
          </button>
        </div>
      </div>

      {/* Feedback Notices */}
      <AnimatePresence>
        {successMsg && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm font-medium flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccessMsg(null)}
              className="text-slate-400 hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}

        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm font-medium flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="text-slate-400 hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: QR Upload & Preview */}
        <div className="lg:col-span-5">
          <div className="bg-[#0F1624] border border-slate-800 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-display font-bold text-slate-100 flex items-center gap-2">
                <QrCode className="w-4 h-4 text-indigo-400" />
                Active QR Code
              </h2>
              {settings.qrImageUrl && (
                <button
                  type="button"
                  onClick={() => setConfirmAction("clear")}
                  className="text-xs text-rose-400 hover:text-rose-300 font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear
                </button>
              )}
            </div>

            <div className="flex flex-col items-center justify-center p-6 bg-[#0B101B] rounded-xl border border-slate-800 text-center">
              <div
                onClick={() => settings.qrImageUrl && !qrImgError && setPreviewZoom(true)}
                className={`p-3 bg-white rounded-xl transition-transform ${
                  settings.qrImageUrl && !qrImgError ? "cursor-pointer hover:scale-[1.02]" : ""
                }`}
              >
                {settings.qrImageUrl && !qrImgError ? (
                  <img
                    src={settings.qrImageUrl}
                    alt="Payment QR Code Preview"
                    onError={() => setQrImgError(true)}
                    className="w-52 h-52 object-contain rounded-lg"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-52 h-52 flex flex-col items-center justify-center bg-slate-100 text-slate-500 text-xs rounded-lg">
                    <QrCode className="w-12 h-12 mb-2 text-slate-400" />
                    <span>{qrImgError ? "Failed to load QR" : "No QR Code Set"}</span>
                  </div>
                )}
              </div>

              {settings.qrImageUrl && !qrImgError && (
                <p className="text-[11px] text-slate-400 mt-3 flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5" /> Click QR image to enlarge
                </p>
              )}
            </div>

            <div className="space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/webp"
                className="hidden"
                onChange={handleFileUpload}
              />

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-2.5 bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 hover:text-white font-semibold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload QR
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setUrlDraft(settings.qrImageUrl);
                    setShowUrlEditor((v) => !v);
                  }}
                  className="w-full py-2.5 bg-[#151F32] hover:bg-slate-800 text-slate-200 font-semibold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 border border-slate-700/70 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Set Image URL
                </button>
              </div>

              {showUrlEditor && (
                <form
                  onSubmit={applyCustomUrl}
                  className="p-3 bg-[#0B101B] border border-slate-800 rounded-lg space-y-2"
                >
                  <label className="block text-[11px] font-semibold text-slate-400">
                    QR Image URL
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      required
                      value={urlDraft}
                      onChange={(e) => setUrlDraft(e.target.value)}
                      placeholder="https://..."
                      className="flex-1 bg-[#070A11] border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg"
                    >
                      Apply
                    </button>
                  </div>
                </form>
              )}

              <p className="text-[11px] text-slate-500 text-center">
                Accepted: PNG, JPG, WEBP up to 8MB.
              </p>
            </div>
          </div>
        </div>

        {/* Right: Recipient Info & Instructions */}
        <div className="lg:col-span-7">
          <form
            onSubmit={handleSave}
            className="bg-[#0F1624] border border-slate-800 rounded-xl p-6 space-y-5"
          >
            <h2 className="text-base font-display font-bold text-slate-100 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-indigo-400" />
              Recipient Details & Checkout Instructions
            </h2>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center justify-between">
                <span>Beneficiary / Account Name</span>
                <span className="text-[11px] font-normal normal-case text-slate-500">
                  Displayed below QR code
                </span>
              </label>
              <input
                type="text"
                value={settings.accountName}
                onChange={(e) => setSettings({ ...settings, accountName: e.target.value })}
                placeholder="e.g. Astro Cloud Infrastructure Ltd."
                className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center justify-between">
                <span>UPI ID / Handle</span>
                <span className="text-[11px] font-normal normal-case text-slate-500">
                  Provides one-click copy on checkout
                </span>
              </label>
              <div className="relative flex items-center">
                <input
                  type="text"
                  value={settings.upiId}
                  onChange={(e) => setSettings({ ...settings, upiId: e.target.value })}
                  placeholder="e.g. astrocloud@upi"
                  className="w-full bg-[#070A11] border border-slate-800 rounded-lg pl-3.5 pr-11 py-2.5 text-sm text-slate-100 font-mono focus:outline-none focus:border-indigo-500"
                />
                {settings.upiId && (
                  <button
                    type="button"
                    onClick={copyUpiToClipboard}
                    className="absolute right-2.5 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-[#151F32]"
                    title="Copy UPI ID"
                  >
                    {copiedUpi ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-indigo-400" />
                  Payment Instructions
                </span>
                <span className="text-[11px] font-normal normal-case text-slate-500">
                  Shown during step 2 of checkout
                </span>
              </label>
              <textarea
                value={settings.instructions}
                onChange={(e) => setSettings({ ...settings, instructions: e.target.value })}
                rows={6}
                placeholder="Enter step-by-step payment instructions..."
                className="w-full bg-[#070A11] border border-slate-800 rounded-lg p-3.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 leading-relaxed font-mono"
              />
            </div>

            {settings.updatedAt && (
              <div className="text-xs text-slate-500 font-mono tabular-nums">
                Last updated: {new Date(settings.updatedAt).toLocaleString()}
              </div>
            )}

            <div className="pt-4 border-t border-slate-800 flex items-center justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" /> Save Payment Settings
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* QR Zoom Modal */}
      <AnimatePresence>
        {previewZoom && settings.qrImageUrl && (
          <div
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setPreviewZoom(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#0F1624] border border-slate-800 rounded-2xl p-6 max-w-sm flex flex-col items-center shadow-2xl"
            >
              <div className="bg-white p-4 rounded-xl mb-4">
                <img
                  src={settings.qrImageUrl}
                  alt="Enlarged QR Preview"
                  className="w-64 h-64 object-contain"
                />
              </div>
              <p className="text-sm font-semibold text-slate-100 mb-1">{settings.accountName}</p>
              {settings.upiId && <p className="text-xs text-indigo-400 font-mono">{settings.upiId}</p>}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={confirmAction !== null}
        title={confirmAction === "reset" ? "Reset Payment Settings?" : "Remove QR Image?"}
        description={
          confirmAction === "reset"
            ? "Restore the default Astro Cloud QR code, UPI ID, and checkout instructions?"
            : "Remove the current QR code preview? Customers will see a placeholder until a new QR is saved."
        }
        confirmLabel={confirmAction === "reset" ? "Reset Defaults" : "Clear QR"}
        variant="danger"
        loading={saving}
        onConfirm={executeConfirmAction}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
