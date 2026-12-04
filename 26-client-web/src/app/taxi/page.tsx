"use client";

import { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ArrowRight, CheckCircle2, Loader2, MapPin, Navigation } from "lucide-react";
import { estimateTaxiRide, requestTaxiRide } from "@/services/taxiService";

type Coordinates = { lat: number; lng: number };
type StatusMessage = { type: "success" | "error"; text: string; requiresLogin?: boolean };
type FareQuote = { quoteId: string; estimatedFare: number; currency: string; distance: number | null; expiresAt: string | null };
type LocationTarget = "pickup" | "dropoff";

const InteractiveMap = dynamic(() => import("@/components/map/InteractiveMap"), { ssr: false, loading: () => <div className="flex h-72 items-center justify-center rounded-xl bg-gray-100 text-gray-400">در حال بارگذاری نقشه...</div> });

export default function TaxiPage() {
  const [pickup, setPickup] = useState("");
  const [dropoff, setDropoff] = useState("");
  const [pickupCoords, setPickupCoords] = useState<Coordinates | null>(null);
  const [dropoffCoords, setDropoffCoords] = useState<Coordinates | null>(null);
  const [locationTarget, setLocationTarget] = useState<LocationTarget>("pickup");
  const [fareQuote, setFareQuote] = useState<FareQuote | null>(null);
  const [loadingAction, setLoadingAction] = useState<"estimate" | "booking" | null>(null);
  const [statusMessage, setStatusMessage] = useState<StatusMessage | null>(null);

  const handleLocationSelect = (lat: number, lng: number) => {
    const coords = { lat, lng };
    if (locationTarget === "pickup") { setPickupCoords(coords); setPickup(`موقعیت انتخابی (${lat.toFixed(4)}, ${lng.toFixed(4)})`); }
    else { setDropoffCoords(coords); setDropoff(`موقعیت انتخابی (${lat.toFixed(4)}, ${lng.toFixed(4)})`); }
    setFareQuote(null); setStatusMessage(null);
  };
  const validateRoute = () => {
    if (!pickupCoords || !dropoffCoords) { setStatusMessage({ type: "error", text: "لطفاً مبدأ و مقصد را روی نقشه انتخاب کنید." }); return false; }
    return true;
  };
  const handleEstimateFare = async () => {
    if (!validateRoute()) return; setLoadingAction("estimate"); setStatusMessage(null);
    try { const quote = await estimateTaxiRide({ pickupCoords, dropoffCoords }); setFareQuote(quote); setStatusMessage({ type: "success", text: "پیش‌فاکتور آماده است. مبلغ را بررسی و سپس سفر را تأیید کنید." }); }
    catch (error) { setStatusMessage({ type: "error", text: error instanceof Error ? error.message : "محاسبه کرایه ناموفق بود." }); }
    finally { setLoadingAction(null); }
  };
  const handleConfirmRide = async () => {
    if (!validateRoute() || !fareQuote) { if (!fareQuote) setStatusMessage({ type: "error", text: "ابتدا کرایه را محاسبه کنید." }); return; }
    setLoadingAction("booking"); setStatusMessage(null);
    try { const result = await requestTaxiRide({ pickup, dropoff, pickupCoords, dropoffCoords, quoteId: fareQuote.quoteId, estimatedFare: fareQuote.estimatedFare, currency: fareQuote.currency }); setStatusMessage({ type: "success", text: `${result.message} (کد پیگیری: ${result.rideId})` }); }
    catch (error) { const status = error && typeof error === "object" && "statusCode" in error ? Number((error as { statusCode?: number }).statusCode) : 0; setStatusMessage({ type: "error", text: status === 401 ? "برای ثبت سفر ابتدا وارد حساب کاربری شوید." : error instanceof Error ? error.message : "ثبت درخواست ناموفق بود.", requiresLogin: status === 401 }); }
    finally { setLoadingAction(null); }
  };
  return <div className="min-h-screen bg-gray-50 p-6" dir="rtl"><div className="mx-auto max-w-2xl space-y-6">
    <div className="flex items-center gap-4"><Link href="/" className="rounded-full bg-white p-2 shadow-sm"><ArrowRight className="h-6 w-6 text-gray-700" /></Link><h1 className="text-2xl font-bold text-gray-800">سامانه تاکسی اینترنتی</h1></div>
    <div className="space-y-4 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"><h2 className="text-lg font-semibold text-gray-700">انتخاب مبدأ و مقصد روی نقشه</h2><p className="text-sm text-gray-500">ابتدا مبدأ یا مقصد را انتخاب کنید، سپس نقطهٔ آن را روی نقشه بزنید.</p>
      <div className="flex flex-wrap gap-3"><button type="button" onClick={() => setLocationTarget("pickup")} className={`rounded-xl border px-4 py-2 font-medium ${locationTarget === "pickup" ? "border-teal-700 bg-teal-700 text-white" : "border-gray-300 bg-white text-gray-700"}`}>انتخاب مبدأ</button><button type="button" onClick={() => setLocationTarget("dropoff")} className={`rounded-xl border px-4 py-2 font-medium ${locationTarget === "dropoff" ? "border-teal-700 bg-teal-700 text-white" : "border-gray-300 bg-white text-gray-700"}`}>انتخاب مقصد</button><span className="self-center text-sm text-gray-500">در حال انتخاب: {locationTarget === "pickup" ? "مبدأ" : "مقصد"}</span></div>
      <InteractiveMap onLocationSelect={handleLocationSelect} />
      <div className="space-y-3"><div className="relative"><MapPin className="absolute right-3 top-3.5 h-5 w-5 text-blue-500" /><input value={pickup} readOnly placeholder="مبدأ را از روی نقشه انتخاب کنید..." className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-4 pr-10" /></div><div className="relative"><Navigation className="absolute right-3 top-3.5 h-5 w-5 text-red-500" /><input value={dropoff} readOnly placeholder="مقصد را از روی نقشه انتخاب کنید..." className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-4 pr-10" /></div></div>
      {statusMessage && <div className={`rounded-xl p-4 text-sm ${statusMessage.type === "success" ? "border border-emerald-200 bg-emerald-50 text-emerald-700" : "border border-red-200 bg-red-50 text-red-700"}`}>{statusMessage.text}{statusMessage.requiresLogin && <Link href="/auth/login" className="mr-2 font-bold underline">ورود / ثبت‌نام</Link>}</div>}
      {fareQuote && <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4"><p className="text-sm font-medium text-amber-900">کرایه برآوردی</p><p className="text-2xl font-extrabold text-slate-900">{new Intl.NumberFormat("fa-IR").format(fareQuote.estimatedFare)} {fareQuote.currency === "IRT" ? "تومان" : fareQuote.currency}</p>{fareQuote.distance !== null && <p className="text-sm text-slate-600">فاصلهٔ تقریبی: {fareQuote.distance} کیلومتر</p>}</div>}
      <button onClick={fareQuote ? handleConfirmRide : handleEstimateFare} disabled={loadingAction !== null} className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 py-3 font-medium text-white disabled:bg-teal-400">{loadingAction && <Loader2 className="h-5 w-5 animate-spin" />}{loadingAction === "estimate" ? "در حال محاسبه کرایه..." : loadingAction === "booking" ? "در حال ثبت درخواست..." : fareQuote ? "تأیید کرایه و ثبت درخواست سفر" : <><CheckCircle2 className="h-5 w-5" />محاسبه کرایه</>}</button>
    </div></div></div>;
}
