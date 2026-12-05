"use client";
import React, { useEffect, useState, useRef, Suspense } from "react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import DOMPurify from "dompurify";
import Navbar from "../../parts/navbar/page";
import { RiArrowDropDownLine } from "react-icons/ri";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { getData, postData, API_ENDPOINTS } from "../../auth/API/api";
import Swal from "sweetalert2";
import { formatGBP } from "../utility/poundconverter";

import { Check, Rows, X } from "lucide-react";
import { Rating } from "react-simple-star-rating";
import Footer from "../../parts/Footer/footer";
import Select from 'react-select';
import { useSearchParams } from "next/navigation";
import { toPng } from "html-to-image";
import Surveyorsigninmodal from "../../surveyor/surveyorsigninmodal";

const getTaxTotal = (taxInfo = {}, fallback = {}) => {
  return (
    Number(taxInfo.vat ?? fallback.vat ?? 0) +
    Number(taxInfo.supplementsvat ?? fallback.supplementsvat ?? 0) +
    Number(taxInfo.disbursementsvat ?? fallback.disbursementsvat ?? 0)
  );
};

const isValuationRequested = (value) =>
  value === true ||
  value === 1 ||
  (typeof value === "string" &&
    ["1", "yes"].includes(value.trim().toLowerCase()));

const getTaxDetailsRows = (quote) => {
  const rows = [];
  const taxDetails = quote?.conveying_details?.taxDetails;

  if (taxDetails && typeof taxDetails === "object") {
    Object.values(taxDetails).forEach((group) => {
      if (Array.isArray(group)) {
        group.forEach((item) => {
          rows.push({
            label: item.fees_type || item.fees_type_name || "Fee",
            amount: Number(item.fees_amount ?? item.amount ?? 0),
            vat: Number(item.vat ?? 0),
          });
        });
      }
    });
  }

  return rows;
};

// Reusable component for fees table
const FeesTable = ({ quote, label = "Survey" }) => {
  const taxRows = getTaxDetailsRows(quote);
  const hasTaxRows = taxRows.length > 0;
  const displayedTaxRows = taxRows.filter((row) => row.amount !== 0 || row.vat !== 0);
  const hasDisplayedTaxRows = displayedTaxRows.length > 0;
  const valuationRequested = quote?.service_details?.some((serviceData) =>
    isValuationRequested(serviceData.valuation)
  );
  const showTaxCategories = hasDisplayedTaxRows || valuationRequested;

  const computed = !hasTaxRows && quote?.service_details && Array.isArray(quote.service_details) && quote.service_details.length > 0
    ? quote.service_details.reduce((acc, sd) => {
      const t = sd.taxInfo || {};
      acc.legal_fees += Number(t.legal_fees || 0);
      acc.vat += Number(t.vat || 0);
      acc.supplements += Number(t.supplements || 0);
      acc.supplementsvat += Number(t.supplementsvat || 0);
      acc.disbursements += Number(t.disbursements || 0);
      acc.disbursementsvat += Number(t.disbursementsvat || 0);
      return acc;
    }, { legal_fees: 0, vat: 0, supplements: 0, supplementsvat: 0, disbursements: 0, disbursementsvat: 0 })
    : null;

  const legalFees = hasTaxRows
    ? taxRows.reduce((sum, row) => sum + row.amount, 0)
    : computed ? computed.legal_fees : Number(quote.fees_amount || 0);
  const vatValue = hasTaxRows
    ? taxRows.reduce((sum, row) => sum + row.vat, 0)
    : computed ? computed.vat : Number(quote.vat || 0);
  const supplements = computed ? computed.supplements : Number(quote.supplements || 0);
  const supplementsvat = computed ? computed.supplementsvat : Number(quote.supplementsvat || 0);
  const disbursements = computed ? computed.disbursements : Number(quote.disbursements || 0);
  const disbursementsvat = computed ? computed.disbursementsvat : Number(quote.disbursementsvat || 0);
  const surveyFeeAmount = Number(quote?.fees_amount || 0);
  const surveyFeeExcludingVat = surveyFeeAmount / 1.2;
  const surveyFeeVat = surveyFeeAmount - surveyFeeExcludingVat;

  const totalVatComputed = hasTaxRows
    ? taxRows.reduce((sum, row) => sum + row.vat, 0)
    : computed
      ? Number(computed.vat || 0) + Number(computed.supplementsvat || 0) + Number(computed.disbursementsvat || 0)
      : Number(vatValue || 0);

  const subTotalFees = taxRows.reduce(
    (sum, row) => sum + row.amount,
    0
  );

  const subTotalVat = taxRows.reduce(
    (sum, row) => sum + row.vat,
    0
  );
  const totalFeeAmount = surveyFeeExcludingVat + subTotalFees;
  const totalFeeVat = surveyFeeVat + subTotalVat;

  const [instructpayload, setinstructpayload] = useState({
    "ref_no": "",
    "servicetype": "",
    "quoteid": "",
  })


  return (
    <div className="border-t border-gray-200 pt-6">

      <table
        className="pdf-fee-table w-full table-fixed border-collapse text-black"
      >
        <thead>
          <tr className="border-b border-gray-300 text-left">
            <th className="w-[44%] px-1 py-3 text-xs font-semibold sm:px-4 sm:text-sm">
              Type
            </th>

            <th className="w-[31%] px-1 py-3 text-right text-xs font-semibold sm:px-4 sm:text-sm">
              Fee Amount
            </th>

            <th className="w-[25%] px-1 py-3 text-right text-xs font-semibold sm:px-4 sm:text-sm">
              VAT
            </th>
          </tr>
        </thead>

        <tbody>

          {/* SUB TOTAL ROW */}
          <tr className="border-b border-gray-200">
            <td className="px-1 py-3 text-xs font-semibold text-emerald-700 sm:px-4 sm:text-sm">
             Survey Fees
            </td>

            <td className="px-1 py-3 text-right text-xs font-semibold text-emerald-700 sm:px-4 sm:text-sm">
              {formatGBP(surveyFeeExcludingVat)}
            </td>

            <td className="px-1 py-3 text-right text-xs font-semibold text-emerald-700 sm:px-4 sm:text-sm">
              {formatGBP(surveyFeeVat)}
            </td>
          </tr>

          {showTaxCategories && (
            <>
              <tr className="border-t border-gray-300 bg-gray-100">
                <td colSpan={3} className="px-1 py-3 text-xs font-semibold sm:px-4 sm:text-sm">
                  Fee Categories
                </td>
              </tr>

              {taxRows.map((row, index) => (
                <tr
                  key={`${row.label}-${index}`}
                  className="border-b border-gray-200"
                >
                  <td className="px-1 py-3 text-xs sm:px-4 sm:text-sm">
                    {row.label}
                  </td>

                  <td className="px-1 py-3 text-right text-xs sm:px-4 sm:text-sm">
                    {formatGBP(row.amount)}
                  </td>

                  <td className="px-1 py-3 text-right text-xs sm:px-4 sm:text-sm">
                    {formatGBP(row.vat)}
                  </td>
                </tr>
              ))}
              <tr className="px-8 py-3 font-bold ">
                <td className="px-1 py-3 text-xs font-semibold sm:px-4 sm:text-sm">
                  Sub Total
                </td>

                <td className="px-1 py-4 text-right text-xs font-semibold sm:px-4 sm:text-sm">
                  {formatGBP(subTotalFees)}
                </td>

                <td className="px-1 py-4 text-right text-xs font-semibold sm:px-4 sm:text-sm">
                  {formatGBP(subTotalVat)}
                </td>
              </tr>
            </>
          )}

          {/* TOTAL ROW */}
          <tr className="border-t-2 border-gray-300 bg-gray-50">
            <td className="px-1 py-4 text-xs font-semibold text-emerald-700 sm:px-4 sm:text-sm">
              Total
            </td>

            <td className="px-1 py-4 text-right text-xs font-semibold text-emerald-700 sm:px-4 sm:text-sm">
              {formatGBP(totalFeeAmount)}
            </td>

            <td className="px-1 py-4 text-right text-xs font-semibold text-emerald-700 sm:px-4 sm:text-sm">
              {formatGBP(totalFeeVat)}
            </td>
          </tr>

        </tbody>

      </table>

    </div>
  );
};

const formatYesNo = (value) => {
  if (value === true || value === 1 || value === "1") return "Yes";
  if (value === false || value === 0 || value === "0") return "No";
  return value ?? "—";
};

const getServiceTypeLabel = (serviceType) => {
  switch (Number(serviceType)) {
    case 1:
      return "Sales";
    case 2:
      return "Purchase";
    case 4:
      return "Remortgage";
    case 5:
      return "Equity";
    default:
      return "Property";
  }
};

const getServiceDetailRows = (serviceData = {}) => {
  const rows = [];

  if (serviceData.address) rows.push(["Address", serviceData.address]);
  if (serviceData.town_city || serviceData.sales_town_city) rows.push(["Town / City", serviceData.town_city || serviceData.sales_town_city]);
  if (serviceData.country || serviceData.sales_country) rows.push(["Country", serviceData.country || serviceData.sales_country]);
  if (serviceData.survey_type || serviceData.survey_type) rows.push(["Survey Type", serviceData.survey_type || serviceData.survey_type]);

  if (serviceData.purchase_price || serviceData.sales_price || serviceData.property_values || serviceData.price) {
    const priceValue = serviceData.purchase_price || serviceData.sales_price || serviceData.property_values || serviceData.price;
    rows.push(["Property Value", typeof priceValue === "number" ? formatGBP(priceValue) : priceValue]);
  }
  if (isValuationRequested(serviceData.valuation)) rows.push(["Valuation", "yes"]);
  // if (serviceData.stages || serviceData.sales_stages) rows.push(["Stages", serviceData.stages || serviceData.sales_stages]);
  // if (serviceData.no_of_bedrooms || serviceData.sales_no_of_bedrooms) rows.push(["Number of Bedrooms", serviceData.no_of_bedrooms || serviceData.sales_no_of_bedrooms]);
  // if (serviceData.leasehold_or_free || serviceData.sales_leasehold_or_free) rows.push(["Leasehold or Freehold", serviceData.leasehold_or_free || serviceData.sales_leasehold_or_free]);
  // if (serviceData.property_type || serviceData.sales_property_type) rows.push(["Property Type", serviceData.property_type || serviceData.sales_property_type]);
  // if (serviceData.shared_ownership !== undefined && serviceData.shared_ownership !== null) rows.push(["Shared Ownership", formatYesNo(serviceData.shared_ownership)]);
  // if (serviceData.existing_mortgage !== undefined || serviceData.obtaining_mortgage !== undefined) {
  //   rows.push(["Existing Mortgage", formatYesNo(serviceData.existing_mortgage ?? serviceData.obtaining_mortgage)]);
  // }
  // if (serviceData.languages) {
  //   const languages = Array.isArray(serviceData.languages) ? serviceData.languages.join(", ") : serviceData.languages;
  //   rows.push(["Language", languages]);
  // }

  return rows;
};

const CircularProgress = ({ progress }) => {
  const radius = 16;
  const stroke = 4;
  const size = radius * 2 + stroke;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-10 h-10">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#e6e6e6"
            strokeWidth={stroke}
            fill="transparent"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            className="stroke-green-700"
            strokeWidth={stroke}
            fill="transparent"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 0.35s" }}
          />
        </svg>

        <div
          className="absolute inset-0 flex items-center justify-center select-none"
          style={{ fontSize: "9px", fontWeight: "700", lineHeight: 1 }}
        >
          {progress}%
        </div>
      </div>
    </div>
  );
};

function SurveyorQuoteModal({
  quote,
  onClose,
  modalPdfRef,
  downloadPdf,
  onInstructQuote
}) {
  const router = useRouter();

  const [modalInstructLoader, setModalInstructLoader] = useState(false);
  async function modalInstructQuote() {
    console.log("MODAL BUTTON CLICKED");

    try {

      setModalInstructLoader(true);

      const payload = {
        quoteid: quote.quote_id,
        servicetype: "surveyor",
        ref_no: quote.quote_ref_number,
        html: modalPdfRef.current ? modalPdfRef.current.outerHTML : ""
      };

      console.log("MODAL PAYLOAD", payload);

      await onInstructQuote(payload);

    } catch (error) {
      console.error(error);
    } finally {
      setModalInstructLoader(false);
    }
  }

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  return (


    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-2 py-3 sm:px-4 sm:py-6"
      onClick={onClose}
    >
      <div
        className="flex h-[calc(100dvh-1.5rem)] max-h-[calc(100dvh-1.5rem)] w-full max-w-[1700px] flex-col overflow-hidden border border-gray-200 bg-white shadow-xl sm:h-auto sm:max-h-[calc(100dvh-3rem)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b px-3 py-3 sm:px-6 sm:py-4">
          <button
            onClick={onClose}
            className="shrink-0 rounded border border-emerald-600 px-2 py-2 text-xs text-emerald-600 sm:px-4 sm:text-sm"
          >
            Back
          </button>

          <h1 className="whitespace-nowrap text-xl font-bold text-emerald-700 sm:text-3xl">
            MovWise
          </h1>

          {/* <button >
        Instruct
      </button> */}
          <button
            disabled={modalInstructLoader}
            onClick={modalInstructQuote}
            className="shrink-0 rounded border border-emerald-600 px-2 py-2 text-xs text-emerald-600 sm:px-4 sm:text-sm"
          >
            {modalInstructLoader ? "Processing..." : "Instruct"}
          </button>

        </div>

        <div
          id="price-breakdown-pdf"
          ref={modalPdfRef}
          className="min-h-0 flex-1 touch-pan-y overscroll-y-contain overflow-y-auto p-3 sm:p-6">

          {/* Logo */}
          <div className="pdf-logo-cell mb-5 sm:mb-8">
           <img width="140" height="100" alt="company logo" className="mx-auto md:mx-0" src="https://admin.movwise.com/images/1772018008574-762246097.jpeg"/>
          </div>

          {/* Top Details */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-6 pdf-grid">

            <div className="min-w-0 bg-gray-50 p-4 sm:p-5 pdf-card">
              <h3 className="text-center text-emerald-700 font-semibold mb-4">
            Survey Details
              </h3>

              <div className="space-y-2 break-words text-sm">
                <p className="break-words">
                  <strong>Name:</strong>{" "}
                  {quote?.conveying_details?.company_name || "N/A"}
                </p>

                <p className="break-words">
                  <strong>Phone:</strong>{" "}
                  {quote?.conveying_details?.phone_number || "N/A"}
                </p>

                <p className="break-words">
                  <strong>Email:</strong>{" "}
                  {quote?.conveying_details?.email || "N/A"}
                </p>

                <p className="break-words">
                  <strong>Quote Ref:</strong>{" "}
                  {quote?.quote_ref_id || "—"}
                </p>
              </div>
            </div>

            <div className="min-w-0 bg-gray-50 p-4 sm:p-5 pdf-card">
              <h3 className="text-center text-emerald-700 font-semibold mb-4">
                Client Details
              </h3>

              <div className="space-y-2 break-words text-sm">
                <p className="break-words">
                  <strong>Name:</strong>{" "}
                  {quote?.customer_details?.first_name}{" "}
                  {quote?.customer_details?.last_name}
                </p>

                <p className="break-words">
                  <strong>Email:</strong>{" "}
                  {quote?.customer_details?.email || "--"}
                </p>

                <p className="break-words">
                  <strong>Phone:</strong>{" "}
                  {quote?.customer_details?.phone_number || "--"}
                </p>

                <p className="break-words">
                  <strong>Address:</strong>{" "}
                  {quote?.service_details?.[0]?.address || "--"}
                </p>
              </div>
            </div>
          </div>

          {/* Sales Quote Title */}
          {/* OUTER BOX */}
          <div className="mt-6 border border-gray-300 bg-white p-3 sm:mt-10 sm:p-6 pdf-modal-card">
            {/* Sales Quote Title */}
            <div className="text-center mb-8">
              <h2 className="text-xl font-bold text-emerald-700 pdf-quote-heading">
                Survey Quote
              </h2>
            </div>

            {/* INNER GRID */}
            <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-12">

              {/* Left Side */}
              <div>
                <h3 className="font-bold text-emerald-700 mb-4 text-lg pdf-property-heading">
                  Survey Property Details
                </h3>

                <div className="space-y-3 text-sm">
                  {getServiceDetailRows(
                    quote?.service_details?.[0] || {}
                  ).map(([label, value]) => (
                    <div
                      key={label}
                      className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] border-b border-gray-100 pb-2 sm:grid-cols-[150px_minmax(0,1fr)] pdf-property-detail-row"
                    >
                      <span className="break-words font-medium text-gray-700">
                        {label}
                      </span>

                      <span className="break-words text-gray-900">
                        {value || "--"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Side */}
              <div>
                <h3 className="font-bold text-emerald-700 mb-5 text-lg pdf-fee-heading">
                  Fee Breakdown
                </h3>

                <div className="min-w-0 overflow-x-auto border border-gray-200">
                  <FeesTable
                    quote={quote}
                    label="Survey"
                  />
                </div>
              </div>

            </div>
          </div>



          {/* Notes */}
          <div className="pdf-notes-section mt-10 border-t pt-6">
            <h3 className="font-bold mb-3">
              Notes
            </h3>

            {quote?.conveying_details?.notes ? (
              <div
                className="prose max-w-none"
                dangerouslySetInnerHTML={{
                  __html: DOMPurify.sanitize(
                    quote.conveying_details.notes
                  ),
                }}
              />
            ) : quote?.conveying_details?.short_notes ? (
              <p>
                {quote.conveying_details.short_notes}
              </p>
            ) : (
              <p className="text-gray-500">
                No notes available.
              </p>
            )}
          </div>

        </div>
      </div>
    </div>


  );
}


function SurveyorquotesContent() {
  const searchParams = useSearchParams();
  const query_ref_no = searchParams.get("ref_no");
  const router = useRouter();
  const [pendingInstructQuote, setPendingInstructQuote] = useState(null);
  const [instructloader, setinstructloader] = useState(false);
  const [companydata, setcompanydata] = useState([]);
  const [quoteData, setquoteData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [ref, setref] = useState("");
  const [quotefound, setquotefound] = useState(false);
  const [userlogin, setuserlogin] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);

  const [selectedQuote, setSelectedQuote] = useState(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pendingDownload, setPendingDownload] = useState(false);
  const [dropdownOpenId, setDropdownOpenId] = useState(null);

  const modalPdfRef = useRef(null);


  const hasCalledService = useRef(false);

  const [filteroption] = useState([
    { value: "Rating", label: "Rating" },
    { value: "Language", label: "Language" },
    { value: "Price", label: "Price" },
  ]);
  const [filterselected, setfilterselected] = useState([]);

  useEffect(() => {
    const handoffPrefix = "movwise-survey-handoff:";
    let handoff = null;
    if (window.name.startsWith(handoffPrefix)) {
      const handoffValue = window.name.slice(handoffPrefix.length);
      window.name = "";

      try {
        handoff = JSON.parse(handoffValue);
        if (!handoff || typeof handoff !== "object" || !handoff.getquote || !handoff.ref_no) {
          throw new Error("Survey quote handoff data is incomplete.");
        }
      } catch (error) {
        console.error("Survey quote handoff failed:", error);
        handoff = null;
      }
    }

    const refNumber = handoff?.ref_no || query_ref_no;
    if (!refNumber) return;

    try {
      if (handoff?.getquote) {
        localStorage.setItem("getquote", JSON.stringify(handoff.getquote));
      }
      localStorage.setItem("ref_no", String(refNumber));
      localStorage.setItem("quote_ref_number", String(handoff?.quote_ref_number || refNumber));
      localStorage.setItem("service", String(handoff?.service || "6"));
      if (handoff?.guest_uuid) {
        localStorage.setItem("guest_uuid", String(handoff.guest_uuid));
        localStorage.setItem("logintype", String(handoff.logintype || "guest"));
      }
    } catch (error) {
      console.error("Survey quote handoff failed:", error);
    }
  }, [query_ref_no]);

  async function instructquote(instructpayload) {

    console.log("PAYLOAD", instructpayload);
    try {

      setinstructloader(true);

      console.log("API CALL PAYLOAD", instructpayload);

      const instruct = await postData(
        API_ENDPOINTS.surveyorquote_mail,
        instructpayload
      );

      console.log("FIRST API RESPONSE", instruct);


      router.push(`/Instruct?id=${instructpayload.quoteid}`);
      await postData(
        API_ENDPOINTS.surveyorinstructmail,
        instructpayload
      );




    } catch (e) {

      console.error("API error:", e);

    } finally {

      setinstructloader(false);

    }
  }

  useEffect(() => {

    if (!pendingInstructQuote) return;


    const sendInstruct = async () => {

      if (!modalPdfRef.current) {
        setTimeout(sendInstruct, 200);
        return;
      }


      try {

        const payload = {
          ...pendingInstructQuote,
          html: modalPdfRef.current.outerHTML
        };


        await instructquote(payload);


      } finally {

        setinstructloader(false);
        setPendingInstructQuote(null);

      }

    };


    sendInstruct();


  }, [pendingInstructQuote]);
  useEffect(() => {
    const logintype = localStorage.getItem("logintype");
    const hasUserSession = Boolean(localStorage.getItem("user") && logintype);
    const hasGuestSession =
      logintype === "guest" && Boolean(localStorage.getItem("guest_uuid"));

    if (hasUserSession || hasGuestSession || query_ref_no) {
      setuserlogin(true);
    } else {
      setShowLoginModal(true);
    }
  }, [query_ref_no]);

  useEffect(() => {
    if (hasCalledService.current) return;
    hasCalledService.current = true;

    async function quotesdata() {
      try {
        let refNumberExist =
          query_ref_no ||
          localStorage.getItem("ref_no") ||
          localStorage.getItem("quote_ref_number");

        if (!refNumberExist) {
          try {
            const storedQuote = JSON.parse(localStorage.getItem("getquote") || "{}");
            refNumberExist =
              storedQuote?.quote_ref_number ||
              storedQuote?.quote_ref_id ||
              storedQuote?.ref_no ||
              "";
          } catch (error) {
            refNumberExist = "";
          }
        }

        if (refNumberExist) {
          setref(refNumberExist);
          setquotefound(true);
        }

        setLoading(true);

        const quoteResponse = await getData(
          refNumberExist
            ? `${API_ENDPOINTS.surveyorquotes}/${refNumberExist}`
            : API_ENDPOINTS.surveyorquotes
        );

        if (quoteResponse?.status === false) {
          setcompanydata([]);
          setLoading(false);
          return;
        }

        const quotes = Array.isArray(quoteResponse?.data)
          ? quoteResponse.data
          : Array.isArray(quoteResponse)
            ? quoteResponse
            : [];

        const formatted = quotes.map((item) => ({
          ...item,
          conveying_details: {
            ...item.conveying_details,
            logo: item.conveying_details.logo
              ? `${item.conveying_details.logo}`
              : null,
          },
        }));

        setquoteData(quotes);
        setcompanydata(formatted);
        setLoading(false);
      } catch (error) {
        console.error("❌ API Error:", error);
        setLoading(false);
      }
    }

    setLoading(true);
    quotesdata();
  }, [query_ref_no]);

  const generatePDF = async () => {
    try {
      if (!modalPdfRef.current) {
        Swal.fire('Error', 'PDF element not found', 'error');
        return;
      }

      const margin = 10;
      const imgWidth = 210 - margin * 2;
      const pageHeight = 297 - margin * 2;

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true,
      });

      // Helper: clone pdfRef, apply PDF-mode swaps, strip Tailwind classes
      const buildClone = (hideNotes) => {
        const cloned = modalPdfRef.current.cloneNode(true);
        const propertyFeeGrid = Array.from(
          cloned.querySelectorAll(".grid")
        ).find(el =>
          el.textContent.includes("Surveyor Property Details") &&
          el.textContent.includes("Fee Breakdown")
        );

        if (propertyFeeGrid) {
          propertyFeeGrid.classList.add("pdf-property-fee-grid");
        }
        const injectedPdfStyles = document.createElement('style');
        injectedPdfStyles.textContent = `

/* top cards spacing */
.pdf-grid {
  display:grid !important;
  grid-template-columns:1fr 1fr !important;
  gap:28px !important;
  margin-bottom:30px !important;
  margin-top:10px !important;
}


/* cards */
.pdf-card {
  background:#f9fafb !important;
  border:1px solid #e5e7eb !important;
  border-radius:14px !important;
  padding:18px !important;
  min-height:90px !important;
}


/* main quote container */
.pdf-modal-card {
  border:1px solid #e5e7eb !important;
  border-radius:16px !important;
  padding:24px !important;
  margin-top:25px !important;
  background:white !important;
}


/* property + fee area */
.pdf-property-fee-grid {
  display:block !important;
  margin-top:20px !important;
}


/* ============================
        FEE TABLE PDF
   ============================ */


/* table */
[data-pdf-fee-table="1"] {

 width:100% !important;
 border-collapse:collapse !important;
 table-layout:fixed !important;

 border:1px solid #d1d5db !important;

 margin-top:15px !important;

 font-family:Arial, sans-serif !important;

}


/* cells */

[data-pdf-fee-table="1"] th,
[data-pdf-fee-table="1"] td {

 border:1px solid #d1d5db !important;

 padding:10px !important;

 font-size:14px !important;

 vertical-align:middle !important;

}



/* header */

[data-pdf-fee-table="1"] thead th {

 background:#f3f4f6 !important;

 font-weight:700 !important;

 color:#111 !important;

}



/* first column */

[data-pdf-fee-table="1"] th:first-child,
[data-pdf-fee-table="1"] td:first-child {

 width:55% !important;

 text-align:left !important;

}


/* amount columns */

[data-pdf-fee-table="1"] th:nth-child(2),
[data-pdf-fee-table="1"] td:nth-child(2),
[data-pdf-fee-table="1"] th:nth-child(3),
[data-pdf-fee-table="1"] td:nth-child(3) {

 width:22.5% !important;

 text-align:right !important;

}


/* Fee Amount Value */

[data-pdf-fee-table="1"] tbody tr:nth-child(1) td {

 color:#059669 !important;

 font-weight:700 !important;

 background:#ffffff !important;

}


/* Fee Categories */

[data-pdf-fee-table="1"] td[colspan="3"] {

 background:#f3f4f6 !important;

 font-weight:700 !important;

 text-align:left !important;

}



/* normal fee rows */

[data-pdf-fee-table="1"] tbody tr td {

 background:#ffffff !important;

}



/* subtotal */

[data-pdf-fee-table="1"] tbody tr:nth-last-child(2) td {

 font-weight:700 !important;

 background:#ffffff !important;

}



/* total */

[data-pdf-fee-table="1"] tbody tr:last-child td {

 background:#f8fafc !important;

 color:#059669 !important;

 font-weight:700 !important;

}


/* remove weird PDF spacing */

[data-pdf-fee-table="1"] tr {

 height:auto !important;

}



`;
        cloned.prepend(injectedPdfStyles);
        cloned.querySelectorAll('.pdf-fee-table').forEach(table => table.setAttribute('data-pdf-fee-table', '1'));

        injectedPdfStyles.textContent += `

.pdf-modal-card {
  border:1px solid #e5e7eb !important;
  border-radius:16px !important;
  padding:20px !important;
  background:#ffffff !important;
}

.pdf-grid {
  display:grid !important;
  grid-template-columns: 1fr 1fr !important;
  gap:24px !important;
}

.pdf-card {
  background:#f9fafb !important;
  border:1px solid #e5e7eb !important;
  border-radius:14px !important;
  padding:18px !important;
}

.pdf-title {
 color:#059669 !important;
 font-weight:700 !important;
 text-align:center !important;
}

.pdf-quote-heading {
  font-size:14px !important;
  text-align:center !important;
}

.pdf-property-heading {
  text-align:left !important;
}

.pdf-fee-heading {
  text-align:left !important;
}

/* ===========================
   PDF ONLY - PROPERTY DETAILS
   =========================== */

.pdf-modal-card .grid-cols-\[150px_1fr\] {

    display:flex !important;
    grid-template-columns:none !important;

    gap:4px !important;

    border:none !important;
    padding-bottom:4px !important;

}


/* key */
.pdf-modal-card .grid-cols-\[150px_1fr\] span:first-child {

    font-weight:700 !important;

    color:#111 !important;

    display:inline !important;

}


/* value */
.pdf-modal-card .grid-cols-\[150px_1fr\] span:last-child {

    color:#333 !important;

    display:inline !important;

}


/* remove underline only in PDF */

.pdf-modal-card .grid-cols-\[150px_1fr\] {

    border-bottom:none !important;

}

`;
        // Handle notes section
        const notesEl = cloned.querySelector('.pdf-notes-section');

        if (notesEl && hideNotes) {
          notesEl.remove();
        }

        const feeCells = cloned.querySelectorAll('[data-pdf-fee-table="1"] th, [data-pdf-fee-table="1"] td');
        const feeRows = cloned.querySelectorAll('[data-pdf-fee-table="1"] tr');
        feeRows.forEach(row => row.setAttribute('data-pdf-fee-row', '1'));
        cloned.querySelectorAll('.pdf-logo-cell').forEach(el => el.setAttribute('data-pdf-logo-cell', '1'));

        const headingTags = new Set(['H1', 'H2', 'H3', 'H4', 'H5', 'H6']);
        const cellTags = new Set(['TD', 'TH']);
        cloned.querySelectorAll('*').forEach(el => {
          const originalClasses =
            typeof el.className === "string"
              ? el.className.split(" ")
              : [];
          const isPdfInfoCardItem = !!el.closest('.pdf-info-card');
          const isPdfOuterCard = !!el.closest('.pdf-outer-card');
          const currentRow = el.closest('tr');
          const row = currentRow?.closest('[data-pdf-fee-table="1"]') ? currentRow : null;
          const rowLabel = row?.querySelector('td, th')?.textContent?.trim();
          const isLegalFeesRow = rowLabel === 'Survey Fee';
          const isFinalTotalRow = rowLabel === 'Total';
          const highlightPatterns = [
            /^(Transaction Supplement Fees)$/i,
            /^(Standard Disbursements)$/i,
            /^(Leasehold Specific Fees & Disbursements)$/i,
          ];
          const isCategoryHeadingRow = rowLabel && highlightPatterns.some((pattern) => pattern.test(rowLabel));
          const isHighlightedFeeRow = isCategoryHeadingRow || isFinalTotalRow;

          if (isHighlightedFeeRow && currentRow) {
            currentRow.dataset.pdfFeeHighlight = '1';
          }

          // Keep Tailwind classes for PDF layout
          if (el instanceof SVGElement) {
            el.removeAttribute("class");
          } else if (el.classList) {

            const keepClasses = [
              "pdf-grid",
              "pdf-card",
              "pdf-modal-card",
              "pdf-quote-heading",
              "pdf-property-heading",
              "pdf-property-detail-row",
              "pdf-fee-heading"
            ];

            [...el.classList].forEach(cls => {
              if (!keepClasses.includes(cls)) {
                el.classList.remove(cls);
              }
            });
          }
          el.style.fontFamily = 'Arial, sans-serif';
          el.style.color = headingTags.has(el.tagName) ? '#059669' : '#000';
          el.style.fontSize = '14px';
          el.style.margin = '0';
          if (!isPdfInfoCardItem && !el.closest('.pdf-fee-card') && !isPdfOuterCard) {
            el.style.background = 'transparent';
            el.style.backgroundColor = 'transparent';
          }

          // Skip border reset for pdf-fee-table cells, pdf info cards, fee card wrappers, and outer PDF cards
          if (!el.closest('[data-pdf-fee-table="1"]') && !isPdfInfoCardItem && !el.closest('.pdf-fee-card') && !isPdfOuterCard) {
            el.style.border = 'none';
          }

          if (!isPdfOuterCard) {
            el.style.boxShadow = 'none';
          }
          if (!isPdfInfoCardItem && !el.closest('.pdf-fee-card') && !isPdfOuterCard) {
            el.style.borderRadius = '0';
          }
          el.style.overflow = 'visible';
          el.style.maxHeight = 'none';
          const isPropertyDetailRow =
            el.classList.contains("pdf-property-detail-row") &&
            el.querySelectorAll("span").length === 2;
          el.style.textAlign = el.closest(".pdf-property-detail-row") ? 'left' : 'center';
          if (isPropertyDetailRow) {

            const spans = el.querySelectorAll("span");

            if (spans.length === 2) {

              el.style.display = "block";
              el.style.borderBottom = "none";
              el.style.paddingBottom = "2px";

              spans[0].style.fontWeight = "700";
              spans[0].style.color = "#111";
              spans[0].style.display = "inline";

              spans[1].style.color = "#333";
              spans[1].style.display = "inline";

              spans[0].innerHTML =
                spans[0].innerHTML + ":";

              spans[1].style.marginLeft = "5px";
            }
          }
          if (originalClasses.includes('text-emerald-600') || isLegalFeesRow || isFinalTotalRow) {
            el.style.color = '#059669';
            if (cellTags.has(el.tagName)) {
              el.style.fontWeight = '700';
            }
          }

          if (originalClasses.includes('font-semibold') || originalClasses.includes('font-bold')) {
            el.style.fontWeight = '700';
          }

          if (originalClasses.includes('bg-gray-50')) {
            el.style.backgroundColor = '#f9fafb';
          }
          if (originalClasses.includes('bg-gray-100')) {
            el.style.backgroundColor = '#f3f4f6';
          }

          // Flexible table cell styling
          if (cellTags.has(el.tagName)) {
            el.style.padding = '5px 8px';
            el.style.whiteSpace = 'normal';
            el.style.wordWrap = 'break-word';
            el.style.overflowWrap = 'break-word';
            el.style.textAlign = 'left';

            // Add a full border for pdf-fee-table cells so exported PDF shows lines
            if (el.closest('[data-pdf-fee-table="1"]')) {
              el.style.border = '0.05px solid rgba(0,0,0,0.06)';
            }
          }
          if (el.tagName === 'TABLE') {
            el.style.width = '100%';
            el.style.borderCollapse = 'collapse';
            el.style.tableLayout = 'auto';
            if (el.closest('[data-pdf-fee-table="1"]')) {
              el.style.border = '0.05px solid rgba(0,0,0,0.06)';
            }
          }
          if (el.tagName === 'IMG') {
            el.style.display = 'block';
            el.style.visibility = 'visible';
            el.style.opacity = '1';
            el.style.objectFit = 'contain';
          }
        });

        // Ensure all fee tables have collapsed borders and strong cell borders
        cloned.querySelectorAll('[data-pdf-fee-table="1"]').forEach(table => {
          table.style.borderCollapse = 'collapse';
          table.style.borderSpacing = '0';
          table.style.border = '0.05px solid rgba(0,0,0,0.06)';
          table.style.boxSizing = 'border-box';
          table.style.backgroundColor = '#ffffff';
          table.style.marginTop = '14px';
          table.style.marginBottom = '14px';
        });

        cloned.querySelectorAll('[data-pdf-fee-table="1"] tr').forEach(row => {
          const cells = row.querySelectorAll('th, td');
          const rowLabel = row.querySelector('td, th')?.textContent?.trim();
          const isFinalTotalRow = rowLabel === 'Total';
          const isHighlightedFeeRow = row.dataset.pdfFeeHighlight === '1';
          cells.forEach((cell, index) => {
            if (index === 1 || index === 2) {
              cell.style.textAlign = 'right';
            } else {
              cell.style.textAlign = 'left';
            }
            cell.style.border = '0.05px solid rgba(0,0,0,0.06)';
            if (isHighlightedFeeRow) {
              cell.style.backgroundColor = isFinalTotalRow ? '#f3f4f6' : '#f9fafb';
            } else {
              cell.style.backgroundColor = '#ffffff';
            }
          });
        });

        // Thinner bottom border for the header row
        cloned.querySelectorAll('[data-pdf-fee-table="1"] thead th').forEach(th => {
          th.style.borderBottom = '0.1px solid #e5e7eb';
        });
        cloned.querySelectorAll('[data-pdf-logo-cell="1"]').forEach(cell => {
          cell.style.textAlign = 'center';
        });
        cloned.querySelectorAll('[data-pdf-logo-cell="1"] img').forEach(img => {
          img.style.margin = '0 auto';
          img.style.display = 'block';
        });

        // Increase fee breakdown row height in PDF output
        feeRows.forEach(row => {
          row.style.lineHeight = '1.45';
          row.style.verticalAlign = 'middle';
        });
        feeCells.forEach(cell => {
          cell.style.fontSize = '14px';
          cell.style.padding = '5px 8px';
          cell.style.lineHeight = '1.45';
          cell.style.verticalAlign = 'middle';
          cell.style.whiteSpace = 'normal';
          cell.style.wordWrap = 'break-word';
        });

        cloned.querySelectorAll('.pdf-info-card, .pdf-fee-card').forEach(card => {
          card.style.backgroundColor = '#f8fafc';
          card.style.border = '1px solid #e5e7eb';
          card.style.borderRadius = '20px';
          card.style.padding = '16px';
          card.style.marginBottom = '18px';
        });
        cloned.querySelectorAll('.pdf-info-card > div, .pdf-fee-card > div').forEach(inner => {
          inner.style.backgroundColor = '#ffffff';
          inner.style.border = '1px solid #e5e7eb';
          inner.style.borderRadius = '18px';
          inner.style.padding = '16px';
        });
        // FORCE FEE TABLE PDF STYLE (add before return cloned)
        cloned.querySelectorAll('[data-pdf-fee-table="1"]').forEach(table => {

          table.style.width = "100%";
          table.style.borderCollapse = "collapse";
          table.style.border = "1px solid #d1d5db";
          table.style.tableLayout = "fixed";

          table.querySelectorAll("th, td").forEach(cell => {
            cell.style.border = "1px solid #d1d5db";
            cell.style.padding = "10px";
            cell.style.fontSize = "11px";
          });


          // header row
          table.querySelectorAll("thead th").forEach(th => {
            th.style.background = "#f3f4f6";
            th.style.fontWeight = "700";
          });


          // columns
          table.querySelectorAll("th:first-child, td:first-child")
            .forEach(cell => {
              cell.style.width = "55%";
              cell.style.textAlign = "left";
            });


          table.querySelectorAll("th:nth-child(2), td:nth-child(2), th:nth-child(3), td:nth-child(3)")
            .forEach(cell => {
              cell.style.width = "22.5%";
              cell.style.textAlign = "right";
            });


          // Fee amount row
          const rows = table.querySelectorAll("tr");

          if (rows.length > 1) {
            rows[1].querySelectorAll("td").forEach(cell => {
              cell.style.fontWeight = "700";
              cell.style.color = "#059669";
            });
          }


          // category row
          rows.forEach(row => {
            if (row.innerText.includes("Fee Categories")) {
              row.querySelectorAll("td").forEach(cell => {
                cell.style.background = "#f3f4f6";
                cell.style.fontWeight = "700";
              });
            }
          });


          // total row
          if (rows.length) {
            rows[rows.length - 1].querySelectorAll("td").forEach(cell => {
              cell.style.background = "#f8fafc";
              cell.style.fontWeight = "700";
              cell.style.color = "#059669";
            });
          }

        });
        return cloned;
      };


      const canvasOptions = {
        scale: 1.5,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false,
        imageTimeout: 10000,
        windowWidth: 800,
      };

      const waitForImages = async (container) => {
        const images = Array.from(container.querySelectorAll('img'));
        await Promise.all(
          images.map((img) =>
            new Promise((resolve) => {
              img.crossOrigin = 'anonymous';
              img.loading = 'eager';
              img.decoding = 'sync';

              if (img.complete && img.naturalWidth > 0) {
                resolve();
                return;
              }

              const done = () => resolve();
              img.addEventListener('load', done, { once: true });
              img.addEventListener('error', done, { once: true });
              setTimeout(done, 2500);
            })
          )
        );
      };

      // --- Capture main content (notes hidden) ---
      const mainWrapper = document.createElement('div');
      mainWrapper.style.cssText = 'position:absolute;left:-9999px;top:0;width:800px;background:white;padding:15px;font-family:Arial,sans-serif;line-height:1.4;';
      const mainClone = buildClone(true);  // keep notes
      mainClone.style.overflow = 'visible';
      mainClone.style.maxHeight = 'none';

      mainWrapper.appendChild(mainClone);
      document.body.appendChild(mainWrapper);
      await waitForImages(mainWrapper);

      // Collect safe page break points at the end of fee table rows.
      const canvasScale = Number(canvasOptions.scale || 1);
      const cloneTop = mainClone.getBoundingClientRect().top;
      const rowBreakPointsPx = Array.from(mainClone.querySelectorAll('[data-pdf-fee-row="1"]'))
        .map((row) => {
          const rowRect = row.getBoundingClientRect();
          return Math.round((rowRect.bottom - cloneTop) * canvasScale);
        })
        .filter((point, idx, arr) => point > 0 && arr.indexOf(point) === idx)
        .sort((a, b) => a - b);

      const mainCanvas = await html2canvas(mainWrapper, { ...canvasOptions, windowHeight: mainWrapper.scrollHeight });
      document.body.removeChild(mainWrapper);

      if (!mainCanvas || mainCanvas.width === 0) throw new Error('Canvas rendering failed');

      // Slice the canvas into real page chunks to avoid duplicate rows between pages.
      const pageHeightPx = Math.floor((pageHeight * mainCanvas.width) / imgWidth);
      let renderedHeightPx = 0;
      let firstPage = true;

      while (renderedHeightPx < mainCanvas.height) {
        const remainingPx = mainCanvas.height - renderedHeightPx;
        let sliceHeightPx = Math.min(pageHeightPx, remainingPx);

        // Prefer cutting at row boundaries so text does not split across pages.
        const targetCutPx = renderedHeightPx + sliceHeightPx;
        const minCutPx = renderedHeightPx + 20;
        const candidateBreaks = rowBreakPointsPx.filter(
          (point) => point <= targetCutPx && point > minCutPx
        );
        const maxBacktrackPx = 120 * canvasScale;
        if (
          candidateBreaks.length > 0 &&
          remainingPx > pageHeightPx &&
          targetCutPx - candidateBreaks[candidateBreaks.length - 1] <= maxBacktrackPx
        ) {
          const bestCutPx = candidateBreaks[candidateBreaks.length - 1];
          sliceHeightPx = bestCutPx - renderedHeightPx;
        }

        const pageCanvas = document.createElement('canvas');
        pageCanvas.width = mainCanvas.width;
        pageCanvas.height = sliceHeightPx;

        const pageCtx = pageCanvas.getContext('2d');
        if (!pageCtx) {
          throw new Error('Failed to create canvas context for PDF page slicing');
        }

        pageCtx.drawImage(
          mainCanvas,
          0,
          renderedHeightPx,
          mainCanvas.width,
          sliceHeightPx,
          0,
          0,
          mainCanvas.width,
          sliceHeightPx
        );

        const pageImgData = pageCanvas.toDataURL('image/png');
        const renderedHeightMm = (sliceHeightPx * imgWidth) / mainCanvas.width;

        if (!firstPage) {
          pdf.addPage();
        }
        pdf.addImage(pageImgData, 'PNG', margin, margin, imgWidth, renderedHeightMm);

        firstPage = false;
        renderedHeightPx += sliceHeightPx;
      }

      // --- Capture notes on a separate page ---
      const notesWrapper = document.createElement('div');
      notesWrapper.style.cssText = 'position:absolute;left:-9999px;top:0;width:800px;background:white;padding:15px;font-family:Arial,sans-serif;line-height:1.4;';
      const notesOnlyClone = modalPdfRef.current.cloneNode(true);
      // Keep only the notes element
      const notesEl = notesOnlyClone.querySelector('.pdf-notes-section');
      notesWrapper.innerHTML = '';
      if (notesEl) {
        // Preserve fee table markers before resetting element classes
        notesEl.querySelectorAll('.pdf-fee-table').forEach(table => table.setAttribute('data-pdf-fee-table', '1'));
        const headingTags = new Set(['H1', 'H2', 'H3', 'H4', 'H5', 'H6']);
        notesEl.querySelectorAll('*').forEach(el => {
          el.className = '';
          el.style.fontFamily = 'Arial, sans-serif';
          el.style.color = headingTags.has(el.tagName) ? '#059669' : '#000';
          el.style.fontSize = '14px';
          el.style.margin = '0';
          el.style.background = 'transparent';
          el.style.backgroundColor = 'transparent';
          el.style.border = 'none';
          el.style.boxShadow = 'none';
          el.style.borderRadius = '0';
        });

        // Right-align Fee Amount and VAT columns in notes fee tables
        notesEl.querySelectorAll('[data-pdf-fee-table="1"] tr').forEach(row => {
          const cells = row.querySelectorAll('th, td');
          cells.forEach((cell, index) => {
            if (index === 1 || index === 2) {
              cell.style.textAlign = 'right';
            } else {
              cell.style.textAlign = 'left';
            }
          });
        });

        notesEl.style.display = 'block';
        notesEl.style.pageBreakBefore = 'unset';
        notesWrapper.appendChild(notesEl);
      }
      document.body.appendChild(notesWrapper);
      await waitForImages(notesWrapper);
      const notesCanvas = await html2canvas(notesWrapper, { ...canvasOptions, windowHeight: notesWrapper.scrollHeight });
      document.body.removeChild(notesWrapper);

      if (notesCanvas && notesCanvas.width > 0 && notesCanvas.height > 0) {

        const notesImgData = notesCanvas.toDataURL('image/png');
        const notesImgHeight = (notesCanvas.height * imgWidth) / notesCanvas.width;

        // get current pdf page height position
        let currentY = margin + ((renderedHeightPx * imgWidth) / mainCanvas.width);

        // add gap before notes
        currentY += 10;

        // if notes don't fit, create new page
        if (currentY + notesImgHeight > pageHeight) {
          pdf.addPage();
          currentY = margin;
        }

        pdf.addImage(
          notesImgData,
          'PNG',
          margin,
          currentY,
          imgWidth,
          notesImgHeight
        );
      }

      const currentRef = ref || 'surveyor-quote';
      pdf.save(`${currentRef}.pdf`);
      Swal.fire('Success', 'PDF downloaded successfully!', 'success');
    } catch (error) {
      console.error('PDF generation error:', error);
      Swal.fire('Error', `Failed to generate PDF: ${error.message}`, 'error');
    } finally {
      setPdfLoading(false);
    }
  };

  const handleDownloadFromCard = (quote) => {
    setSelectedQuote(quote);
    setPdfLoading(true);
    setPendingDownload(true);
  };

  useEffect(() => {
    if (!pendingDownload) return;

    let attempts = 0;
    const maxAttempts = 20;

    const tryGenerate = async () => {

      if (modalPdfRef?.current) {
        await generatePDF();
        setPendingDownload(false);
        return;
      }

      attempts += 1;

      if (attempts >= maxAttempts) {
        setPendingDownload(false);
        setPdfLoading(false);

        Swal.fire(
          'Error',
          'Price breakdown modal not ready',
          'error'
        );

        return;
      }

      setTimeout(tryGenerate, 100);
    };

    tryGenerate();

  }, [pendingDownload]);

  const handlefilterchange = (selectedoption = []) => {
    setfilterselected(selectedoption);

    if (!companydata || !Array.isArray(companydata)) return;

    let sorted = [...companydata];

    if (selectedoption.length > 1) {
      const first = selectedoption[0]?.value;
      const second = selectedoption[1]?.value;
      sorted.sort((a, b) => {
        let result = 0;
        if (first === "Rating") {
          result = (b.conveying_details?.rating ?? 0) - (a.conveying_details?.rating ?? 0);
        } else if (first === "Price") {
          const aPrice = Number(a.legal_fees || 0);
          const bPrice = Number(b.legal_fees || 0);
          result = aPrice - bPrice;
        }
        if (result === 0 && second) {
          if (second === "Rating") {
            result = (b.conveying_details?.rating ?? 0) - (a.conveying_details?.rating ?? 0);
          } else if (second === "Price") {
            const aPrice = Number(a.legal_fees || 0);
            const bPrice = Number(b.legal_fees || 0);
            result = aPrice - bPrice;
          }
        }
        return result;
      });
    } else if (selectedoption.length === 1) {
      const first = selectedoption[0]?.value;
      if (first === "Rating") {
        sorted.sort((a, b) => (b.conveying_details?.rating ?? 0) - (a.conveying_details?.rating ?? 0));
      } else if (first === "Price") {
        sorted.sort((a, b) => {
          const aPrice = Number(a.legal_fees || 0);
          const bPrice = Number(b.legal_fees || 0);
          return aPrice - bPrice;
        });
      }
    }

    setcompanydata(sorted);
  };

  const openDetailsModal = (quote) => {
    setSelectedQuote(quote);
  };

  const closeDetailsModal = () => {
    setSelectedQuote(null);
  };

  const toggleDropdowncards = (quote) => {
    const quoteId =
      quote?.conveying_details?.conveying_id ||
      quote?.quote_id ||
      quote?.quote_ref_number ||
      null;

    setDropdownOpenId((currentId) => currentId === quoteId ? null : quoteId);
  };

  return (
    <div className="bg-white antialiased font">
      {pdfLoading && (
        <div className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-black/10 backdrop-blur-sm">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#4A7C59] border-t-transparent"></div>
          <p className="mt-3 text-sm font-medium text-gray-700">Preparing your PDF...</p>
        </div>
      )}

      <div className='bg-white shadow-md sticky top-0 p-4 z-50'>
        <Navbar hide={userlogin} />
      </div>

      <main className="mx-auto max-w-[1200px] pt-2 px-4 lg:px-0 mb-5 mt-6">
        <div className="flex flex-col lg:flex-row gap-8">
          <aside className="hidden lg:block z-49 fixed top-[20] bg-[linear-gradient(122.88deg,rgba(74,124,89,0.1)_35.25%,rgba(246,206,83,0.1)_87.6%)] h-1/2 lg:h-[80vh] lg:w-[300px] w-full rounded-[20px] overflow-hidden bg-white lg:top-22" style={{ height: "88.5%" }}>
            <div className="p-6 h-full flex flex-col justify-around ">
              {/* Step 1 */}
              <div className="flex items-start">
                <div className="relative mr-4">
                  <div className="w-10 h-10 rounded-full border-2 border-[#1E5C3B] bg-[#1E5C3B] text-white flex items-center justify-center">
                    <Check size={18} />
                  </div>
                  <div className="absolute left-[19px] top-[40px] w-[2px] h-[510%] bg-[#CFE3CF]" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#1E1E1E]">STEP 1</div>
                  <div className="text-lg font-extrabold text-[#1E1E1E]">Property Details</div>
                  <div className="text-xs text-[#2D7C57] mt-1">Completed</div>
                </div>
              </div>

              {/* Step 2 (Current) */}
              <div className="flex items-start mt-6">
                <div className="relative mr-4">
                  <div className="w-10 h-10 rounded-full border-2 border-[#1E5C3B] bg-[#1E5C3B] text-white flex items-center justify-center">
                    <Check size={18} />
                  </div>
                  <div className="absolute left-[19px] top-[40px] w-[2px] h-[510%] bg-[#CFE3CF]" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#1E1E1E]">STEP 2</div>
                  <div className="text-lg font-extrabold text-[#1E1E1E]">Personal Details</div>
                  <div className="text-xs text-[#2D7C57] mt-1">Completed</div>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex items-start mt-6">
                <div className="relative mr-4">
                  <div className="w-10 h-10 rounded-full border-2 border-[#1E5C3B] bg-[#1E5C3B] text-white flex items-center justify-center">
                    <Check size={18} />
                  </div>

                </div>
                <div>
                  <div className="text-xs font-semibold text-[#1E1E1E]">STEP 3</div>
                  <div className="text-lg font-extrabold text-[#1E1E1E]">Compare Quotes</div>
                  <div className="text-xs text-[#2D7C57] mt-1">Completed</div>
                </div>
              </div>
            </div>
          </aside>
          <section className="">
            <div className="overflow-auto space-y-6 pr-2 rounded-[18px] border border-[#f2eded] shadow-[0_6px_24px_rgba(16,24,40,0.04)] bg-white lg:h-[690px] flex-1 p-4 sm:p-8 lg:p-10 lg:ml-83" style={{ marginTop: "5%" }}>
              <div className="p-4 sm:p-8">
                <nav
                  className="text-[13px] text-[#6B7280] mb-1 flex items-center gap-4"
                  aria-label="Breadcrumb"
                >
                  <Link href="/" className="other-page whitespace-nowrap">
                    Home
                  </Link>
                  <span className="hidden sm:inline">/</span>
                  <span className="other-page hidden sm:inline">
                    Personal Details
                  </span>
                  <span className="hidden sm:inline">/</span>
                  <span className="other-page hidden sm:inline">
                    Property Details
                  </span>
                  <span>/</span>
                  <span className="live-page whitespace-nowrap">
                    Compare Quotes
                  </span>
                </nav>
                <p className="mt-1 text-[14px] leading-5 text-[#6B7280] font-outfit">
                  By completing this form your details are shared with up to 5
                  firms providing the quotes but absolutely no one else.
                </p>
                <div className="">

                  <Select
                    options={filteroption}
                    instanceId="filter-select"
                    isMulti
                    value={filterselected}
                    onChange={handlefilterchange}
                    placeholder="Sort by..."
                    className="text-black w-85 ml-auto"
                    styles={{
                      control: (base, state) => ({
                        ...base,
                        minHeight: 44,
                        height: 44,
                        fontSize: 16,
                        fontFamily: 'Outfit, Arial, sans-serif',
                        borderColor: state.isFocused ? '#1E5C3B' : base.borderColor,
                        boxShadow: state.isFocused ? '0 0 0 1.5px #1E5C3B' : base.boxShadow,
                        '&:hover': {
                          borderColor: '#1E5C3B',
                        },
                      }),
                      valueContainer: (base) => ({
                        ...base,
                        height: 44,
                        padding: '0 8px',
                        fontSize: 16,
                        fontFamily: 'Outfit, Arial, sans-serif',
                      }),
                      input: (base) => ({
                        ...base,
                        margin: 0,
                        fontSize: 16,
                        fontFamily: 'Outfit, Arial, sans-serif',
                      }),
                      option: (base, state) => ({
                        ...base,
                        fontSize: 16,
                        fontFamily: 'Outfit, Arial, sans-serif',
                        backgroundColor: state.isSelected || state.isFocused ? '#F6CE53' : base.backgroundColor,
                        color: state.isSelected || state.isFocused ? '#111' : base.color,
                        '&:hover': {
                          backgroundColor: '#F6CE53',
                          color: '#111',
                        },
                      }),
                      multiValue: (base) => ({
                        ...base,
                        fontSize: 16,
                        fontFamily: 'Outfit, Arial, sans-serif',
                        backgroundColor: '#1E5C3B',
                        color: '#fff',
                      }),
                      multiValueLabel: (base) => ({
                        ...base,
                        color: '#fff',
                        fontFamily: 'Outfit, Arial, sans-serif',
                        fontWeight: 700,
                      }),
                      multiValueRemove: (base) => ({
                        ...base,
                        color: '#fff',
                        ':hover': {
                          backgroundColor: '#16472F',
                          color: '#fff',
                        },
                      }),
                    }}
                  />
                </div>
                <div className="mt-8 space-y-6" >
                  {loading && (
                    <div className="flex flex-col justify-center items-center py-6">
                      <div className="h-8 w-8 border-2 border-[#4A7C59] border-t-transparent rounded-full animate-spin"></div>
                      <div className="mt-2.5 text-gray-500">
                        Your quotes are loading...
                      </div>
                    </div>
                  )}

                  {companydata?.length === 0 && !loading && (
                    <div className="text-center py-10">
                      <p className="text-[14px] text-[#6B7280]">
                        No surveyor quotes found
                      </p>
                    </div>
                  )}

                  {companydata?.map((quote, index) => (
                    <div
                      key={index}
                      className="font border border-gray-200 rounded-2xl overflow-hidden bg-white w-full sm:min-h-[250px]"
                    >
                      <div
                        className={`flex flex-col sm:flex-row items-center justify-between ${index % 2 === 0 ? "bg-green-50" : "bg-red-50"} mx-2 mt-2 rounded-2xl p-4 sm:min-h-[96px] sm:px-8 sm:py-5`}
                      >
                        <div className="flex items-center gap-5 mb-3 sm:mb-0">
                          {quote.conveying_details.logo ? (
                            <img
                              width={40}
                              height={40}
                              src={quote.conveying_details.logo}
                              alt={quote.company_name || "company logo"}
                            />
                          ) : (
                            <Image
                              width={35}
                              height={35}
                              src="https://cdn-icons-png.flaticon.com/512/295/295128.png"
                              alt={quote.company_name || "company logo"}
                              className="object-contain"
                            />
                          )}
                          <h3 className="font-semibold text-base sm:text-lg text-gray-800">
                            {quote.conveying_details.company_name}
                          </h3>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="text-xl font-bold text-gray-900">
                              {formatGBP(Number(quote.total || 0))}
                            </p>
                            <button
                              className="text-green-700 text-sm font-medium hover:underline cursor-pointer"
                              onClick={() => openDetailsModal(quote)}
                            >
                              <u>Price Breakdown</u>
                            </button>
                          </div>

                          <div
                            className="w-7 h-7 flex items-center justify-center bg-white border border-gray-300 rounded-md shadow-sm cursor-pointer"
                            onClick={() => toggleDropdowncards(quote)}
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                              strokeWidth="1.5"
                              stroke="currentColor"
                              className={`w-4 h-4 text-gray-600 transform transition-transform duration-200 ${
                                dropdownOpenId === (
                                  quote?.conveying_details?.conveying_id ||
                                  quote?.quote_id ||
                                  quote?.quote_ref_number ||
                                  null
                                ) ? "rotate-180" : ""
                              }`}
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M6 9l6 6 6-6"
                              />
                            </svg>
                          </div>
                        </div>
                      </div>

                      <div className="p-4 sm:min-h-[154px] sm:p-6 flex flex-col gap-6 font">
                        <div className="grid grid-cols-1 lg:grid-cols-3 items-start gap-6 lg:gap-10">
                          <div className="flex flex-col">
                            <div className="flex items-center">
                              <Rating
                                initialValue={quote.conveying_details.ratings || 4}
                                readonly
                                size={20}
                                allowFraction
                              />
                              <span className="pl-2 font-bold text-green-700">
                                {quote.conveying_details.ratings || 1} out of 5
                              </span>
                            </div>
                            <div className="flex gap-4 mt-3 text-green-700">
                              <div className="flex flex-col items-center text-green-700">
                                <CircularProgress progress={quote.conveying_details.recomended || 80} />
                                <span className="mt-1 bg-green-700 text-white text-[10px] px-2 py-0.5 rounded-md">
                                  Rated
                                </span>
                              </div>

                              <div className="flex flex-col items-center text-green-700">
                                <CircularProgress progress={quote.conveying_details.sra || 90} />
                                <span className="mt-1 bg-green-700 text-white text-[10px] px-2 py-0.5 rounded-md">
                                  Regulated
                                </span>
                              </div>

                              <div className="flex flex-col items-center text-green-700">
                                <CircularProgress progress={quote.conveying_details.reliable || 85} />
                                <span className="mt-1 bg-green-700 text-white text-[10px] px-2 py-0.5 rounded-md">
                                  Reliable
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-row px-15 justify-start lg:col-start-3 lg:justify-end">
                            <button
                              disabled={pdfLoading || pendingDownload}
                              className={`px-3 py-1.5 rounded-full text-sm cursor-pointer ${pdfLoading || pendingDownload
                                  ? "bg-[#4A7C59]/70 cursor-not-allowed"
                                  : "bg-[#4A7C59] hover:bg-[#3b6248] text-white"
                                } mx-auto block md:inline-block`}
                              onClick={() => handleDownloadFromCard(quote)}
                            >
                              {pdfLoading || pendingDownload ? "Downloading..." : "Download"}
                            </button>
                            <button
                              disabled={instructloader}
                              className={`px-3 py-1.5 rounded-full text-sm ml-2 cursor-pointer
    ${instructloader
                                  ? "bg-[#4A7C59]/70 cursor-not-allowed"
                                  : "bg-[#4A7C59] hover:bg-[#3b6248] text-white"
                                }`}
                              onClick={() => {

                                setinstructloader(true);

                                setSelectedQuote(quote);

                                setPendingInstructQuote({
                                  quoteid: quote.quote_id,
                                  servicetype: "surveyor",
                                  ref_no: quote.quote_ref_number,
                                });

                              }}
                            >
                              {instructloader ? "Processing..." : "Instruct"}
                            </button>
                          </div>
                        </div>

                      </div>
                      {dropdownOpenId === (
                        quote?.conveying_details?.conveying_id ||
                        quote?.quote_id ||
                        quote?.quote_ref_number ||
                        null
                      ) && (
                        <div className="mx-4 mb-4 sm:mx-6 sm:mb-6 overflow-hidden rounded-xl border border-gray-200 bg-white">
                          <div className="border-b border-gray-200 px-6 py-3">
                            <h4 className="text-right text-sm font-semibold text-[#1E5C3B]">
                              Survey
                            </h4>
                          </div>
                          <FeesTable quote={quote} label="Survey" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      {selectedQuote && <SurveyorQuoteModal quote={selectedQuote} onClose={closeDetailsModal} modalPdfRef={modalPdfRef} onInstructQuote={instructquote}
      />}

      {showLoginModal && (
        <Surveyorsigninmodal
          closeModal={() => setShowLoginModal(false)}
          partnerloginshow={false}
          isSurveyorFlow={true}
          onLoginSuccess={() => {
            setShowLoginModal(false);
            setuserlogin(true);
          }}
        />
      )}

      {/* <Footer /> */}
    </div>
  );
}

export default function SurveyorQuotesWrapper() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <SurveyorquotesContent />
    </Suspense>
  );
}
