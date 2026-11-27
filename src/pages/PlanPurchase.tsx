import React, { useEffect, useState, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Plan, Category, PaymentSettings, CouponValidationResult } from "../types";
import { fetchPlans, fetchCategories, fetchPaymentSettings, validateCoupon, createOrder } from "../api";
import { useAuth } from "../context/AuthContext";
import { AnimatePresence, motion } from "motion/react";
import PublicHeader from "../components/PublicHeader";
import {
  ArrowLeft,
  Server,
  Cpu,
  MemoryStick,
  Database,
  Activity,
  Tag,
  QrCode,
  Upload,
  CheckCircle2,
  AlertCircle,
  Shield,
  Copy,
  Check,
  X,
  Eye,
  FileText,
  Loader2,
  HelpCircle,
} from "lucide-react";

export default function PlanPurchase() {
  const { planId } = useParams<{ planId: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [plan, setPlan] = useState<Plan | null>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);

  // Coupon state
  const [couponInput, setCouponInput] = useState("");
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidationResult | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponSuccess, setCouponSuccess] = useState<string | null>(null);

  // Payment Proof & Notes state
  const [screenshotData, setScreenshotData] = useState<string | null>(null);
  const [screenshotFileName, setScreenshotFileName] = useState<string | null>(null);
  const [screenshotError, setScreenshotError] = useState<string | null>(null);
  const [userNote, setUserNote] = useState("");
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [qrImgError, setQrImgError] = useState(false);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);

  // Order submission
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!planId) {
      setPageError("No plan specified.");
      setLoading(false);
      return;
    }

    let isMounted = true;
    Promise.all([fetchPlans(), fetchCategories(), fetchPaymentSettings()])
      .then(([plans, categories, pSettings]) => {
        if (!isMounted) return;
        const foundPlan = plans.find((p) => p.id === planId);
        const foundCat = foundPlan ? categories.find((c) => c.id === foundPlan.categoryId) : undefined;
        if (!foundPlan) {
          setPageError("Requested cloud plan could not be found.");
        } else if (foundPlan.active === false || foundCat?.active === false) {
          setPageError("This compute plan is currently unavailable for purchase.");
        } else {
          setPlan(foundPlan);
          if (foundCat) setCategory(foundCat);
        }
        setPaymentSettings(pSettings);
        setQrImgError(false);
      })
      .catch((err) => {
        if (!isMounted) return;
        setPageError(err.message || "Failed to load checkout details.");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [planId]);

  const handleApplyCoupon = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!plan) return;
    const cleanCode = couponInput.trim().toUpperCase();
    if (!cleanCode) {
      setCouponError("Please enter a coupon code.");
      return;
    }

    setValidatingCoupon(true);
    setCouponError(null);
    setCouponSuccess(null);

    try {
      const result = await validateCoupon(cleanCode, plan.id);
      setAppliedCoupon(result);
      setCouponSuccess(
        `Coupon ${result.coupon.code} applied! Saved ₹${result.discountAmount.toLocaleString("en-IN")}.`
      );
    } catch (err: any) {
      setAppliedCoupon(null);
      setCouponError(err.message || "Invalid or expired coupon code.");
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponError(null);
    setCouponSuccess(null);
  };

  const handleCopyUpi = async () => {
    if (!paymentSettings?.upiId) return;
    try {
      await navigator.clipboard.writeText(paymentSettings.upiId);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = paymentSettings.upiId;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopiedUpi(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    processSelectedFile(file);
  };

  const processSelectedFile = (file?: File) => {
    setScreenshotError(null);
    if (!file) return;

    const validTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
    if (!validTypes.includes(file.type.toLowerCase())) {
      setScreenshotError("Unsupported file type. Please upload a JPG, PNG, or WEBP image.");
      return;
    }

    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      setScreenshotError("File size exceeds 10MB limit. Please upload a smaller image.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setScreenshotData(reader.result as string);
      setScreenshotFileName(file.name);
    };
    reader.onerror = () => {
      setScreenshotError("Failed to read image file. Please try again.");
    };
    reader.readAsDataURL(file);
  };

  const [isDragging, setIsDragging] = useState(false);
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };
  const handleDragLeave = () => {
    setIsDragging(false);
  };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    processSelectedFile(file);
  };

  const originalPrice = plan ? plan.price : 0;
  const discountAmount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const finalPayable = Math.max(0, originalPrice - discountAmount);

  const handleSubmitOrder = async () => {
    if (!isAuthenticated) {
      navigate(`/login?redirect=${encodeURIComponent(`/checkout/${planId}`)}`);
      return;
    }

    if (!plan) return;

    if (!screenshotData) {
      setScreenshotError("Payment proof screenshot is required to complete this order.");
      const proofEl = document.getElementById("proof-upload-section");
      if (proofEl) proofEl.scrollIntoView({ behavior: "smooth" });
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const newOrder = await createOrder({
        planId: plan.id,
        planName: plan.name,
        price: originalPrice,
        couponCode: appliedCoupon?.coupon?.code,
        paymentScreenshot: screenshotData,
        userNote: userNote.trim() || undefined,
      });

      setSubmitSuccess(`Order #${newOrder.id} submitted successfully with status Pending.`);
      redirectTimerRef.current = setTimeout(() => {
        navigate("/user/orders");
      }, 1400);
    } catch (err: any) {
      setSubmitError(err.message || "Failed to place order. Please check all fields.");
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070A11] text-slate-100 flex flex-col">
        <PublicHeader />
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <Loader2 className="w-8 h-8 text-indigo-400 animate-spin mb-3" />
          <p className="text-slate-400 text-sm">Preparing checkout session...</p>
        </div>
      </div>
    );
  }

  if (pageError || !plan) {
    return (
      <div className="min-h-screen bg-[#070A11] text-slate-100 flex flex-col">
        <PublicHeader />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-14 h-14 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-400 flex items-center justify-center mb-4">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-display font-bold mb-2">Plan Not Available</h2>
          <p className="text-sm text-slate-400 max-w-md mb-6">
            {pageError || "The selected plan could not be found."}
          </p>
          <Link
            to="/#plans"
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-lg transition-colors inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" /> Browse Available Plans
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070A11] text-slate-100 pb-20">
      <PublicHeader />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-8">
        {/* Breadcrumb & Page Title */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Link to="/" className="hover:text-slate-200 transition-colors">
                Home
              </Link>
              <span>/</span>
              {category && (
                <>
                  <Link to={`/plans/${category.id}`} className="hover:text-slate-200 transition-colors">
                    {category.name}
                  </Link>
                  <span>/</span>
                </>
              )}
              <span className="text-slate-200">{plan.name}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-slate-100 tracking-tight">
              Checkout &amp; Deployment
            </h1>
            <p className="text-sm text-slate-400">
              Review instance specs, apply any discount code, complete UPI payment, and attach your receipt.
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-400 shrink-0">
            <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
              <Shield className="w-4 h-4" />
              Direct Settlement
            </span>
            <span className="text-slate-700" aria-hidden="true">·</span>
            {isAuthenticated ? (
              <span>
                Signed in as <strong className="text-slate-200">{user?.username}</strong>
              </span>
            ) : (
              <Link
                to={`/login?redirect=${encodeURIComponent(`/checkout/${planId}`)}`}
                className="text-indigo-400 hover:text-indigo-300 font-semibold"
              >
                Sign in to place order
              </Link>
            )}
          </div>
        </div>

        {/* Notifications */}
        <AnimatePresence>
          {submitSuccess && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm font-medium flex items-center gap-3"
            >
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>{submitSuccess}</span>
            </motion.div>
          )}
          {submitError && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm font-medium flex items-center gap-3"
            >
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
              <span>{submitError}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Two-Column Checkout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT COLUMN: Configuration, Coupon, Notes */}
          <div className="lg:col-span-7 space-y-6">
            {/* Step 1: Plan Summary */}
            <section className="bg-[#0F1624] border border-slate-800 rounded-xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-800/80">
                <div>
                  <div className="text-xs font-medium text-indigo-400 mb-1">
                    01. Instance Configuration · {category?.name || "Compute"}
                  </div>
                  <h2 className="text-xl font-display font-bold text-slate-100">{plan.name}</h2>
                  <p className="text-xs text-slate-400 mt-1">Monthly billing cycle</p>
                </div>
                <div className="sm:text-right">
                  <div className="text-xs text-slate-400">Base Price</div>
                  <div className="text-2xl font-display font-bold text-slate-100 font-mono tabular-nums">
                    ₹{originalPrice.toLocaleString("en-IN")}
                    <span className="text-xs font-sans font-normal text-slate-400"> /mo</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-[#0B101B] border border-slate-800/80 rounded-lg p-3">
                  <div className="text-xs text-slate-400 flex items-center gap-1.5 mb-1">
                    <Cpu className="w-3.5 h-3.5 text-indigo-400" /> vCPU
                  </div>
                  <div className="text-sm font-mono tabular-nums font-semibold text-slate-100">{plan.cpu}</div>
                </div>
                <div className="bg-[#0B101B] border border-slate-800/80 rounded-lg p-3">
                  <div className="text-xs text-slate-400 flex items-center gap-1.5 mb-1">
                    <MemoryStick className="w-3.5 h-3.5 text-indigo-400" /> Memory
                  </div>
                  <div className="text-sm font-mono tabular-nums font-semibold text-slate-100">{plan.ram}</div>
                </div>
                <div className="bg-[#0B101B] border border-slate-800/80 rounded-lg p-3">
                  <div className="text-xs text-slate-400 flex items-center gap-1.5 mb-1">
                    <Database className="w-3.5 h-3.5 text-indigo-400" /> Storage
                  </div>
                  <div className="text-sm font-mono tabular-nums font-semibold text-slate-100">{plan.storage}</div>
                </div>
                <div className="bg-[#0B101B] border border-slate-800/80 rounded-lg p-3">
                  <div className="text-xs text-slate-400 flex items-center gap-1.5 mb-1">
                    <Activity className="w-3.5 h-3.5 text-indigo-400" /> Bandwidth
                  </div>
                  <div className="text-sm font-mono tabular-nums font-semibold text-slate-100">{plan.bandwidth}</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400 pt-1">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Pure NVMe SSD
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> 99.99% Uptime SLA
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> L3/4/7 DDoS Mitigation
                </span>
              </div>
            </section>

            {/* Step 2: Coupon Code */}
            <section className="bg-[#0F1624] border border-slate-800 rounded-xl p-6 space-y-4">
              <div>
                <div className="text-xs font-medium text-indigo-400 mb-1">02. Promotional Code</div>
                <h2 className="text-lg font-display font-bold text-slate-100 flex items-center gap-2">
                  <Tag className="w-4 h-4 text-slate-400" /> Apply Discount Coupon
                </h2>
              </div>

              {appliedCoupon ? (
                <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-mono font-bold text-emerald-300 text-sm">
                      {appliedCoupon.coupon.code} · Applied
                    </div>
                    <div className="text-xs text-emerald-400/90 mt-0.5 tabular-nums">
                      Saved ₹{appliedCoupon.discountAmount.toLocaleString("en-IN")}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="space-y-2.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value.toUpperCase());
                        if (couponError) setCouponError(null);
                      }}
                      placeholder="Enter coupon code (e.g. ASTRO20)"
                      className="flex-1 uppercase font-mono tracking-wider bg-[#070A11] border border-slate-700/80 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    />
                    <button
                      type="submit"
                      disabled={validatingCoupon || !couponInput.trim()}
                      className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {validatingCoupon ? "Checking..." : "Apply"}
                    </button>
                  </div>
                  {couponError && (
                    <p className="text-rose-400 text-xs flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {couponError}
                    </p>
                  )}
                  {couponSuccess && (
                    <p className="text-emerald-400 text-xs flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      {couponSuccess}
                    </p>
                  )}
                </form>
              )}
            </section>

            {/* Step 3: Deployment Notes */}
            <section className="bg-[#0F1624] border border-slate-800 rounded-xl p-6 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium text-indigo-400 mb-1">03. Provisioning Preferences</div>
                  <h2 className="text-lg font-display font-bold text-slate-100 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-slate-400" /> Order Notes
                  </h2>
                </div>
                <span className="text-xs text-slate-500">Optional</span>
              </div>
              <p className="text-xs text-slate-400">
                Specify preferred OS image (Ubuntu 24.04, Debian 12, Rocky Linux), hostname, or setup notes.
              </p>
              <textarea
                value={userNote}
                onChange={(e) => setUserNote(e.target.value)}
                rows={3}
                placeholder="Example: Install Ubuntu 24.04 LTS and enable standard SSH access."
                className="w-full bg-[#070A11] border border-slate-700/80 rounded-lg p-3 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
            </section>
          </div>

          {/* RIGHT COLUMN (Sticky): Summary, QR/UPI & Proof Upload */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
            {/* Payable Summary */}
            <section className="bg-[#0F1624] border border-slate-800 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-display font-bold text-slate-100">Order Summary</h2>
                <span className="text-xs font-mono text-slate-400">INR (₹)</span>
              </div>

              <div className="space-y-2.5 text-sm pb-4 border-b border-slate-800">
                <div className="flex justify-between text-slate-400">
                  <span>Plan Subtotal</span>
                  <span className="font-mono tabular-nums text-slate-200">
                    ₹{originalPrice.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>
                    Coupon Discount
                    {appliedCoupon ? ` (${appliedCoupon.coupon.code})` : ""}
                  </span>
                  <span
                    className={`font-mono tabular-nums ${
                      discountAmount > 0 ? "text-emerald-400" : "text-slate-500"
                    }`}
                  >
                    -{discountAmount > 0 ? `₹${discountAmount.toLocaleString("en-IN")}` : "₹0"}
                  </span>
                </div>
              </div>

              <div className="flex items-baseline justify-between pt-1">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Total Payable
                  </div>
                  <div className="text-xs text-slate-500">All taxes included</div>
                </div>
                <div className="text-3xl font-display font-bold font-mono tabular-nums text-emerald-400">
                  ₹{finalPayable.toLocaleString("en-IN")}
                </div>
              </div>
            </section>

            {/* Step 4: Payment & Proof Upload */}
            <section id="proof-upload-section" className="bg-[#0F1624] border border-slate-800 rounded-xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium text-indigo-400 mb-1">04. Payment &amp; Verification</div>
                  <h2 className="text-lg font-display font-bold text-slate-100 flex items-center gap-2">
                    <QrCode className="w-4 h-4 text-slate-400" /> Scan &amp; Upload Receipt
                  </h2>
                </div>
                <span className="text-xs font-mono tabular-nums font-semibold text-emerald-400">
                  ₹{finalPayable.toLocaleString("en-IN")}
                </span>
              </div>

              <div className="p-5 rounded-xl bg-[#070A11] border border-slate-800 flex flex-col items-center text-center space-y-3">
                <div className="p-2.5 bg-white rounded-xl">
                  {paymentSettings?.qrImageUrl && !qrImgError ? (
                    <img
                      src={paymentSettings.qrImageUrl}
                      alt="Payment QR Code"
                      referrerPolicy="no-referrer"
                      onError={() => setQrImgError(true)}
                      className="w-44 h-44 object-contain"
                    />
                  ) : (
                    <div className="w-44 h-44 flex items-center justify-center bg-slate-100 text-slate-500">
                      <QrCode className="w-12 h-12" />
                    </div>
                  )}
                </div>

                <div className="text-xs font-medium text-slate-300">
                  {paymentSettings?.accountName || "Astro Cloud Infrastructure"}
                </div>

                {paymentSettings?.upiId && (
                  <div className="inline-flex items-center gap-2 bg-[#0F1624] px-3 py-1.5 rounded-lg border border-slate-800">
                    <span className="font-mono text-xs text-indigo-300">{paymentSettings.upiId}</span>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      title="Copy UPI ID"
                      className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                    >
                      {copiedUpi ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                )}
              </div>

              <div className="p-3.5 rounded-lg bg-[#0B101B] border border-slate-800/80 text-xs text-slate-400 space-y-1.5">
                <div className="font-semibold text-slate-200 flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-indigo-400" /> Payment Instructions
                </div>
                <div className="whitespace-pre-line leading-relaxed">
                  {paymentSettings?.instructions ||
                    "1. Scan the QR code using any UPI app.\n2. Pay the exact Total Payable amount.\n3. Upload the screenshot showing Transaction/UTR ID below."}
                </div>
              </div>

              {/* Screenshot Dropzone */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200">Payment Screenshot Proof</span>
                  <span className="text-rose-400 font-medium">Required</span>
                </div>

                {!screenshotData ? (
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`cursor-pointer rounded-xl border border-dashed p-5 text-center transition-colors ${
                      isDragging
                        ? "border-indigo-500 bg-indigo-500/10"
                        : "border-slate-700 bg-[#070A11] hover:border-slate-600"
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/jpg,image/webp"
                      className="hidden"
                      onChange={handleFileChange}
                    />
                    <Upload className="w-6 h-6 text-indigo-400 mx-auto mb-2" />
                    <div className="text-sm font-medium text-slate-200">
                      Click or drag &amp; drop payment screenshot
                    </div>
                    <p className="text-xs text-slate-500 mt-1">JPG, PNG, WEBP up to 10MB</p>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-[#070A11] border border-slate-800 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={screenshotData}
                        alt="Uploaded Proof Preview"
                        onClick={() => setPreviewModalOpen(true)}
                        className="w-12 h-12 object-cover rounded-lg border border-slate-700 cursor-pointer shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-100 truncate">
                          {screenshotFileName || "payment_proof.jpg"}
                        </div>
                        <div className="text-xs text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Ready for submission
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewModalOpen(true)}
                        title="Preview image"
                        className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-[#151F32] cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setScreenshotData(null);
                          setScreenshotFileName(null);
                          if (fileInputRef.current) fileInputRef.current.value = "";
                        }}
                        title="Remove file"
                        className="p-2 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-rose-500/10 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {screenshotError && (
                  <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                    <span>{screenshotError}</span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleSubmitOrder}
                disabled={submitting || !screenshotData}
                className={`w-full py-3.5 px-4 rounded-lg font-semibold text-sm transition-colors flex items-center justify-center gap-2 ${
                  screenshotData
                    ? "bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
                    : "bg-[#151F32] text-slate-500 cursor-not-allowed border border-slate-800"
                }`}
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Submitting Order...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Submit Order (₹{finalPayable.toLocaleString("en-IN")})
                  </>
                )}
              </button>
              {!screenshotData && (
                <p className="text-center text-xs text-slate-400">
                  Upload your payment screenshot above to enable submission.
                </p>
              )}
            </section>
          </div>
        </div>
      </main>

      {/* Fullscreen Preview Modal */}
      <AnimatePresence>
        {previewModalOpen && screenshotData && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreviewModalOpen(false)}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.96 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#0F1624] border border-slate-800 rounded-xl max-w-2xl max-h-[90vh] overflow-hidden flex flex-col"
            >
              <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                <span className="font-semibold text-sm text-slate-100">Payment Screenshot Preview</span>
                <button
                  type="button"
                  onClick={() => setPreviewModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#151F32]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 overflow-auto flex items-center justify-center bg-[#070A11]">
                <img
                  src={screenshotData}
                  alt="Full preview"
                  className="max-h-[75vh] w-auto object-contain rounded-lg"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
