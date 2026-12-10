"use client";  // 
import React, { useState, useEffect, useRef } from 'react'
import { Check, MapPin, ChevronDown, Home, DollarSign, Coins } from "lucide-react";
import Link from "next/link";
import { FaBuilding, FaHome, FaWarehouse } from "react-icons/fa";
import { MdHolidayVillage } from "react-icons/md"; // Material icon
import { useRouter } from 'next/navigation';
import Select from 'react-select';
import LocationSearch, { onSelectAddressFullDetails } from '../Purchase/LocationSearch';
import AddressFields from './AddressFields';
import { getData, postData, API_ENDPOINTS } from "../../auth/API/api";
import Signinmodal from "../../components/utility/Singingmodal";
// src/components/Sales.js

export default function Sales() {
  const stageOptions = [
    { value: "Just researching / budgeting", label: "Just researching / budgeting" },
    { value: "Have received an offer", label: "Have received an offer" },
    { value: "Sale agreed", label: "Sale agreed" }
  ];
  const sharedOwnershipOptions = [
    { value: "No", label: "Not Applicable" },
    { value: "Yes (housing association)", label: "Yes (housing association)" },
    { value: "Yes (Help To Buy)", label: "Yes (Help To Buy)" },
    { value: "No", label: "No" },
  ];
  const addition_applicable = [
    { label: "Not Applicable", value: "" },
    { label: "Islamic Mortgage", value: "Islamic Mortgage" },
    { label: "Equity Transfer", value: "Equity Transfer" },
    { label: "Expats / Overseas Client", value: "Expats / Overseas Client" },
    { label: "Right to Buy", value: "Right to Buy" }
  ];

  const partnerloginshow = false;

  const sharedOwnershipStyles = {
    control: (base, state) => ({
      ...base,
      minHeight: "44px",
      borderRadius: "12px",
      borderColor: state.isFocused ? "#1E5C3B" : "#D1D5DB",
      boxShadow: state.isFocused ? "0 0 0 1px #1E5C3B" : "none",
      "&:hover": {
        borderColor: "#1E5C3B",
      },
      fontSize: "14px",
      fontWeight: 500,
    }),
    option: (base, state) => ({
      ...base,
      backgroundColor: state.isFocused
        ? "#F6CE53"
        : "white",
      color: "#111",
      cursor: "pointer",
    }),
    singleValue: (base) => ({
      ...base,
      color: "#111827",
    }),
  };
  const selectStyles = {
    control: (base, state) => ({
      ...base,
      minHeight: "44px",
      borderRadius: "12px",
      borderColor: state.isFocused ? "#1E5C3B" : "#D1D5DB",
      boxShadow: state.isFocused ? "0 0 0 1px #1E5C3B" : "none",
      "&:hover": {
        borderColor: "#1E5C3B",
      },
      fontSize: "14px",
      fontWeight: 500,
    }),
    option: (base, state) => ({
      ...base,
      backgroundColor: state.isFocused
        ? "#F6CE53"
        : "white",
      color: "#111",
      cursor: "pointer",
    }),
  };
  const lender_languagestyles = {
    option: (base, state) => ({
      ...base,
      backgroundColor: state.isSelected
        ? "#F6CE53"
        : state.isFocused
          ? "#F6CE53"
          : "white",
      color: "#111",
      cursor: "pointer",
      ":active": {
        backgroundColor: "#F6CE53",
      },
    }),

    singleValue: (base) => ({
      ...base,
      color: "#111827",
    }),
  };
  const formFieldRefs = useRef({});
  const [addresskey, setaddresskey] = useState("");
  const [showAddressLines, setShowAddressLines] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState([]);
  const [lender, setLender] = useState([
    { value: "Not Known", label: "Not Known", id: 0 },
  ]);

  const [languagepreference, setlanguagepreference] = useState(" ");

  const options = ["1", "2", "3", "4", "5", "5+"];

  const [formData, setFormData] = useState({
    "sales_stages": "",
    "sales_address": "",
    "sales_address_line1": "",
    "sales_address_line2": "",
    "sales_country": "",
    "sales_city": "",
    sales_price: "",
    //sales_no_of_bedrooms: "",
    sales_no_of_bedrooms: options[0],
    //sales_leasehold_or_free: "", 
    sales_leasehold_or_free: "Leasehold",
    //sales_property_type: "",
    sales_property_type: "Flat",
    //shared_ownership: "",
    //existing_mortgage:"yes",
    existing_mortgage: 0,
    languages: "",
    specal_instruction: "",
    lenders: "",
    user_id: null,
    service_type: null,
    "addition_applicable": "",
    // sales_mode can be 'personal' or 'company'
    sales_mode: "personal",
  });
  console.log("formdata:", formData)

  const [rawValue, setRawValue] = useState("");
  const handleUnknownPostcode = () => {
    // 1️⃣ Condition: user clicked "I don’t know the postcode yet"
    setShowAddressLines(true); // show address fields

    // 2️⃣ Reset address-related fields
    setFormData(prev => ({
      ...prev,
      [`sales_address`]: "",          // ← THIS is the missing one
      [`selectedId`]: "",
      [`sales_address_line1`]: "",
      [`sales_address_line2`]: "",
      [`sales_city`]: "",
      [`sales_country`]: "",
    }));
  };
  const closeModal = () => {
    console.log("closing...");
    setModalopen(false);
  };
  const handleChangeLang = (selectedOptions) => {
    //    const hasNotRequired = selectedOptions.some(
    //   (option) => option.value === "Not Required"
    // );
    const hasNotRequired = false
    console.log(selectedOptions)
    if (selectedOptions == "Not Required") {
      const hasNotRequired = true
    }


    if (hasNotRequired) {
      // Keep only "Not Required" selected
      const notRequiredOption = lang.find(opt => opt.value === "Not Required");
      setSelectedLanguage([notRequiredOption]);
      console.log("Selected language: [0]");
      handleChange("languages", [0]);
    } else {
      // Normal behavior for other lenders
      setSelectedLanguage(selectedOptions);
      console.log(selectedOptions)
      handleChange("languages", [selectedOptions.id]);
    }

  }

  const [errors, setErrors] = useState({});
  const purchaseRef = useRef(null);
  useEffect(() => {
    console.log(purchaseRef.current); // now defined
  }, []);

  useEffect(() => {
    if (rawValue === "") return;

    const timer = setTimeout(() => {
      const num = Number(rawValue.replace(/,/g, ""));

      if (!isNaN(num)) {
        // Format as UK number WITHOUT pound symbol
        const formatted = new Intl.NumberFormat("en-GB", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        }).format(num);

        // setValue(formatted);
        setFormData((prev) => ({ ...prev, sales_price: formatted }))
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [rawValue]);
  const handleChange = (name, value) => {
    // Handle phone separately
    if (name === "sales_price") {
      const cleaned = value.replace(/[^0-9.]/g, "");

      const numericValue = Number(value);
      setRawValue(cleaned);
      setFormData((prev) => ({ ...prev, [name]: cleaned }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }

    // ✅ Clear error for this specific field
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };


  const handleSubmit = (e) => {
    e.preventDefault();

    // simple validation
    let newErrors = {};



    if (!formData.sales_stages) {
      newErrors.sales_stages = "Please select a stage";
    }

    // Address validation - check based on whether manual address is being used
    if (showAddressLines) {
      // Manual address entry validation
      if (!formData.sales_address_line1 || !formData.sales_address_line1.trim()) {
        newErrors.sales_address_line1 = "Address line 1 is required";
      }
    }

    if (!formData.sales_country) {
      newErrors.sales_country = "Please select a country";
    }

    if (!selectedLanguage || selectedLanguage.length === 0) {
      newErrors.preferLanguage = "Please select a language";
    }

    if (!selectedLenders || selectedLenders.length === 0 && formData.existing_mortgage == 1) {
      newErrors.lenders = "Please select at least one lender";
    }
    // if(!formData.addition_applicable){
    //       newErrors.addition_applicable="please select addition_applicable"
    //     }


    /*if (!formData.sales_address.trim()) {
      newErrors.address = "Property address is required";
    } else if (formData.sales_address.trim().length < 5) {
      newErrors.address = "Address must be at least 5 characters";
    }*/


    if (!formData.sales_price) {
      newErrors.sales_price = "Agreed sales price is required";
    } else if (Number(formData.sales_price) <= 0) {
      newErrors.sales_price = "Price must be a positive number";
    }




    if (!formData.sales_leasehold_or_free) {
      newErrors.sales_leasehold_or_free = "Please select leasehold or freehold";
    }


    //   if (!formData.shared_ownership) {
    //   newErrors.shared_ownership = "Please select a ownership";
    // }
    const errorOrder = [
      "sales_stages",
      "sales_country",
      "address",
      "sales_price",
      "sales_no_of_bedrooms",
      "sales_leasehold_or_free",
      "sales_property_type",
      // "shared_ownership",
      "existing_mortgage",
      "preferLanguage",
      "lenders",
      "addition_applicable"
    ];
    for (const field of errorOrder) {
      if (newErrors[field] || (field === "sales_country" && newErrors.sales_country) || (field === "address" && newErrors.address)) {
        const refKey = (field === "sales_country" || field === "address") ? "sales_address" : field;
        const element = formFieldRefs.current[refKey];
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "center" });
          break;
        }
      }
    }


    setErrors(newErrors);

    setFormData((prev) => ({ ...prev, ['service_type']: localStorage.getItem("service") }));
    // if no errors, submit
    if (Object.keys(newErrors).length === 0) {
      // localStorage.removeItem("getquote");
      formData.service_type = localStorage.getItem("service");
      console.log(formData)
      localStorage.setItem("getquote", JSON.stringify(formData));
      console.log("✅ Form submitted:", formData);
      localStorage.setItem("service", JSON.stringify(1));

      //alert("Form submitted successfully!");

      if (localStorage.getItem("user")) {
        formData.user_id = localStorage.getItem("user");
        localStorage.setItem("getquote", JSON.stringify(formData));
        router.push("/components/comparequotes");
      }
      else {
        setModalopen(true)
      }



    }

  };


  const handleContinue = (e) => {
    e.preventDefault();
    console.log(formData)
    if (validate()) {
      console.log("✅ Valid form data:", formData);

    } else {
      console.log("❌ Validation failed:", errors);
    }
  };

  const [selectedLenders, setSelectedLenders] = useState([]);//imp
  const options_l = [


  ];

  // ✅ Handle change
  const handleChange_l = (selectedOptions) => {
    if (!selectedOptions) {
      setSelectedLenders(null);
      handleChange("lenders", null);
      return;
    }
    const hasNotRequired = selectedOptions.value === "Not Known";


    if (hasNotRequired) {
      const notRequiredOption = lender.find(
        (opt) => opt.value === "Not Known"
      );

      setSelectedLenders(notRequiredOption);
      console.log("Selected lender: Not Known");

      handleChange("lenders", [0]);
    } else {
      setSelectedLenders(selectedOptions);

      console.log("Selected lender:", selectedOptions.id);
      handleChange("lenders", [selectedOptions.id]);
    }
  }

  // Convert to react-select options

  // Optional: hydration-safe render
  const [isClient, setIsClient] = useState(false);
  useEffect(() => setIsClient(true), []);





  // Convert lenders into react-select format

  const [modalopen, setModalopen] = useState(false);
  const [loginOnLoad, setLoginOnLoad] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("login") === "true") {
      setLoginOnLoad(true);
      setModalopen(true);
    }
  }, []);
  const [languages, setlanguages] = useState(" ");
  const [language, setLanguage] = useState([]);
  const [lang, setLang] = useState([
    { value: "Not Required", label: "Not Required", id: 0 },
  ]);
  const [loginformshow, setloginformshow] = useState(false)
  const [loginformdata, setloginformdata] = useState({
    email: "",
    password: "",
  });

  function handleloginformchange(name, value) {
    setloginformdata((prev) => ({
      ...prev,
      [name]: value,
    }));
  }



  async function fetchdata() {
    try {
      const addresskey = await getData(API_ENDPOINTS.api_key).then((value) => value.data.postal_code);
      console.log(addresskey);
      setaddresskey(addresskey)
      const languages = await getData(API_ENDPOINTS.languages);
      const lenderData = await getData(API_ENDPOINTS.lenders);

      if (Array.isArray(languages.users)) {
        const languageOptions = languages.users.map((l) => ({
          value: l.language_name,
          label: l.language_name,
          id: l.id,
        }));
        setLang([{ value: "Not Required", id: 0, label: "Not Required" }, ...languageOptions]);
      }
      if (Array.isArray(lenderData.users)) {
        const lenderOptions = lenderData.users.map((l) => ({
          value: l.lenders_name,
          label: l.lenders_name,
          id: l.id,
        }));
        console.log(lenderOptions)

        setLender([{ value: "Not Known", id: 0, label: "Not Known" }, ...lenderOptions]);
        console.log(lender)
      }
    }
    catch (e) {
      console.log(e);
    }

  }

  useEffect(() => {
    fetchdata()


  }, []);

  const [sales_leasehold_or_free, setsales_leasehold_or_free] = useState("");

  const sales_leasehold_or_freeOptions = ["Leasehold", "Freehold"];

  const [no_of_bedrooms, setno_of_bedrooms] = useState("");

  //  const options = ["1", "2", "3", "4", "5" , "5+"];

  const [property_type, setproperty_type] = useState("");
  const property_typeOptions = [
    { label: "Flat", icon: <FaBuilding size={22} color="#007BFF" /> },
    { label: "Terraced", icon: <FaHome size={22} color="#28A745" /> },
    { label: "Semi-detached", icon: <MdHolidayVillage size={22} color="#FFC107" /> },
    { label: "Detached", icon: <FaWarehouse size={22} color="#DC3545" /> },
  ];

  //     const [formData, setFormData] = useState({
  //     shared_ownership: "",
  //     existingMortgage: "",
  // });


  const router = useRouter();




  // Initial state for the toggle buttons
  const [scheme, setScheme] = useState("yes");
  const [existing_mortgage, setexisting_mortgage] = useState("yes");
  const [newBuild, setNewBuild] = useState("yes");
  const [shared_ownership, setshared_ownership] = useState("yes");

  return (
    <div className="flex flex-col lg:flex-row gap-8 mt-7">
      {/* Left stepper */}
      <aside className="hidden lg:block z-49 fixed top-[20] bg-[linear-gradient(122.88deg,rgba(74,124,89,0.1)_35.25%,rgba(246,206,83,0.1)_87.6%)] h-1/2 lg:h-[80vh] lg:w-[300px] w-full rounded-[20px] overflow-hidden bg-white lg:top-22" style={{ height: "88.5%" }}>
        <div className="p-6 h-full flex flex-col justify-around">
          {/* Step 1 */}
          <div className="flex items-start">
            <div className="relative mr-4">
              <div className="w-10 h-10 rounded-full border-2 border-[#1E5C3B] bg-[#1E5C3B] text-white flex items-center justify-center">
                <Check size={18} />
              </div>
              <div className="absolute left-[19px] top-[40px] w-[2px] h-[520%] bg-[#CFE3CF]" />
            </div>
            <div>
              <div className="text-xs font-semibold text-[#1E1E1E]">STEP 1</div>
              <div className="text-lg font-extrabold text-[#1E1E1E]">Property Details</div>
              <div className="text-xs text-[#2D7C57] mt-1">In Progress</div>
            </div>
          </div>

          {/* Step 2 (Current) */}
          <div className="flex items-start mt-6">
            <div className="relative mr-4">
              <div className="w-10 h-10 rounded-full border-2 border-[#1E5C3B] bg-white text-[#1E5C3B] flex items-center justify-center">
                <div className="w-4 h-4 rounded-full bg-[#1E5C3B]" />
              </div>
              <div className="absolute left-[19px] top-[40px] w-[2px] h-[480%] bg-gray-200" />
            </div>
            <div>
              <div className="text-xs font-semibold text-[#1E1E1E]">STEP 2</div>
              <div className="text-lg font-extrabold text-[#1E1E1E]">Personal Details</div>
              <div className="text-xs text-[#A38320] mt-1"></div>
            </div>
          </div>

          {/* Step 3 */}
          <div className="flex items-start mt-6">
            <div className="mr-4">
              <div className="w-10 h-10 rounded-full border-2 border-[#1E5C3B] bg-white text-[#1E5C3B] flex items-center justify-center">
                <div className="w-4 h-4 rounded-full bg-[#1E5C3B]" />
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold text-[#1E1E1E]">STEP 3</div>
              <div className="text-lg font-extrabold text-[#1E1E1E]">Compare Quotes</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Form */}
      <section className="flex-1 bg-white border border-gray-200 shadow-xl rounded-2xl p-4 sm:p-8 lg:p-10 lg:ml-83">
        <nav
          className="text-sm text-gray-500 mb-6 flex flex-wrap items-center gap-2"
          aria-label="Breadcrumb"
        >
          <Link href="/" className="hover:text-[#1E5C3B]">Home</Link>
          <span>/</span>
          <span>Personal Details</span>
          <span>/</span>
          <span className="text-[#1E5C3B] font-medium">Property Details</span>
        </nav>

        <h1 className="text-3xl font-bold text-gray-900">
          Share your Property Details
        </h1>
        <p className="mt-2 text-sm text-gray-600">
          We need a few details about the property to get you the most accurate quotes.
        </p>

        <form className="mt-8 space-y-10">
          {/* 🏡 SALES DETAILS */}
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-gray-900 border-b-2 border-[#1E5C3B] pb-2 flex items-center gap-2">
              < Home className="w-7 h-7 text-[#1E5C3B]" /> SALES DETAILS
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">

              {/* whay stages are you at? */}
              <div className="" ref={(el) => { formFieldRefs.current['sales_stages'] = el; }}>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  What stages are you at? <span className="text-red-500">*</span>
                </label>
                <Select
                  options={stageOptions}
                  styles={selectStyles}
                  value={stageOptions.find(
                    (opt) => opt.value === formData.sales_stages
                  )}
                  onChange={(selected) =>
                    handleChange("sales_stages", selected?.value || "")
                  }
                  isSearchable={false}
                  placeholder="Not Applicable"
                />


                <p className={`text-[12px] mt-1 min-h-[16px] transition-all duration-200 ${errors.sales_stages ? "text-red-500 opacity-100" : "opacity-0"
                  }`}>
                  {errors.sales_stages || "placeholder"}
                </p>

                <ChevronDown
                  size={18}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
                />
              </div>
              {/* 1. Property Address */}
              <div className="flex flex-col h-full" ref={(el) => { formFieldRefs.current['sales_address'] = el; }}>
                <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-1">
                  Property Address
                </label>
                <LocationSearch
                  ref={purchaseRef}
                  readOnly={showAddressLines}
                  onSelectAddress={async (selected) => {
                    if (!selected) return;
                    // Clear address error immediately when selecting
                    //  if (errors.address) {
                    //   setErrors((prev) => ({ ...prev, address: "" }));
                    //   }
                    // Update formData with selected suggestion
                    setFormData((prev) => ({
                      ...prev,
                      selectedId: selected.id,
                      sales_address: selected.suggestion,
                    }));
                    // Fetch full address details
                    const details = purchaseRef.current?.onSelectAddressFullDetails?.();
                    if (details) {
                      setFormData((prev) => ({
                        ...prev,
                        sales_city: details.post_town || details.admin_district || "",
                        sales_country: details.country || "",
                      }));
                    } else {
                      setErrors((prev) => ({
                        ...prev,
                        address: "Failed to fetch full address details.",
                      }));
                    }
                  }}
                  onInputChange={() => {
                    // Clear the error immediately when user types
                    if (errors.address) {
                      setErrors((prev) => ({ ...prev, address: "" }));
                    }
                  }}
                />

                <div className="flex justify-between items-center mt-1">
                  {/* Left: Error message */}
                  <p className={`text-[12px] mt-1 min-h-[16px] transition-all duration-200 ${errors.address ? "text-red-500 opacity-100" : "opacity-0"
                    }`}>
                    {errors.address || "placeholder"} {/* placeholder keeps same height */}
                  </p>

                  {/* “I don’t know postcode” button */}
                  {!showAddressLines && (
                    <button
                      type="button"
                      onClick={handleUnknownPostcode}
                      className="text-blue-600 underline text-xs"
                    >
                      I don’t know the postcode yet
                    </button>
                  )}
                </div>
              </div>
              {/* Always render AddressFields */}
              <AddressFields
                formData={formData}
                errors={errors}
                showAddressLines={showAddressLines} // only used inside AddressFields
                onChange={(field, value) =>

                  setFormData((prev) => ({ ...prev, [field]: value }))
                }
                prefix='sales_'
              />




              {/* 2. Agreed SALES Price (Inline Input with Prefix) */}
              <div className="flex flex-col h-full" ref={(el) => { formFieldRefs.current['sales_price'] = el; }}>
                <label htmlFor="sales_price" className="block text-sm font-medium text-gray-700 mb-1">
                  Agreed Sales price:<span className="text-red-500">*</span>
                </label>
                <div className="relative mt-auto">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-semibold text-lg">
                    £
                  </span>
                  <input
                    id="sales_price"
                    name="sales_price"
                    type="text"
                    onFocus={(e) => e.target.select()}
                    value={formData.sales_price}
                    onChange={(e) => { handleChange("sales_price", e.target.value) }}
                    className=" hover:border-[#1E5C3B]  outline-none block w-full h-[44px] rounded-xl border border-gray-300 pl-10 pr-3 text-[14px] text-gray-900 font-medium focus:border-[#1E5C3B] focus:ring-[#1E5C3B] focus:ring-1 transition-colors"
                  />



                </div>
                <p
                  className={`text-[12px] mt-1 min-h-[16px] transition-all duration-200 ${errors.sales_price ? "text-red-500 opacity-100" : "opacity-0"
                    }`}
                >
                  {errors.sales_price || "placeholder"} {/* placeholder keeps same height */}
                </p>
              </div>

              {/* 3. Number of no_of_bedrooms (Inline Select) */}
              <div className="flex flex-col h-full" ref={(el) => { formFieldRefs.current['sales_no_of_bedrooms'] = el; }}>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Number of Bedrooms:<span className="text-red-500">*</span>
                </label>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 mt-auto">
                  {options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        // ✅ update formData
                        setFormData((prev) => ({ ...prev, sales_no_of_bedrooms: opt }));
                        // ✅ clear error for this field
                        setErrors((prev) => ({ ...prev, no_of_bedrooms: "" }));
                      }}
                      className={`h-[44px] rounded-xl border-2 text-base font-semibold transition-all duration-200 flex items-center justify-center relative shadow-sm
          ${formData.sales_no_of_bedrooms === opt
                          ? "border-[#1E5C3B] bg-[#1E5C3B] text-white"
                          : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                        }`}
                    >
                      <span>{opt}</span>
                    </button>
                  ))}
                </div>

                <p
                  className={`text-[12px] mt-1 min-h-[16px] transition-all duration-200 ${errors.no_of_bedrooms ? "text-red-500 opacity-100" : "opacity-0"
                    }`}>
                  {errors.no_of_bedrooms || "placeholder"} {/* placeholder keeps same height */}
                </p>
              </div>


              {/* 4. Leasehold or Freehold (Inline Select) */}
              <div className="flex flex-col h-full">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Leasehold or Freehold?<span className="text-red-500">*</span>
                </label>

                <div className="grid grid-cols-2 gap-3 mt-auto" ref={(el) => { formFieldRefs.current['sales_leasehold_or_free'] = el; }}>
                  {sales_leasehold_or_freeOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        // ✅ update formData
                        setFormData((prev) => ({ ...prev, sales_leasehold_or_free: opt }));
                        // ✅ clear error for this field
                        setErrors((prev) => ({ ...prev, sales_leasehold_or_free: "" }));
                      }}
                      className={`h-[44px] rounded-xl border-2 text-base font-semibold transition-all duration-200 flex items-center justify-center relative shadow-sm ${formData.sales_leasehold_or_free === opt
                          ? "border-[#1E5C3B] bg-[#1E5C3B] text-white"
                          : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                        }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>

                <p
                  className={`text-[12px] mt-1 min-h-[16px] transition-all duration-200 ${errors.sales_leasehold_or_free ? "text-red-500 opacity-100" : "opacity-0"
                    }`}>
                  {errors.sales_leasehold_or_free || "placeholder"} {/* placeholder keeps same height */}
                </p>
              </div>

            </div>
            <div className="flex flex-col h-full">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Property Type:<span className="text-red-500">*</span>
              </label>

              <div className="grid grid-cols-2 md:flex md:flex-wrap gap-4 md:gap-9" ref={(el) => { formFieldRefs.current['sales_property_type'] = el; }}>
                {property_typeOptions.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => {
                      setFormData((prev) => ({ ...prev, sales_property_type: opt.label }));
                      setErrors((prev) => ({ ...prev, sales_property_type: "" }));
                    }}
                    className={`flex items-center gap-2 px-4 md:px-5 py-2.5 rounded-xl border-2 transition-all duration-200 shadow-sm
        w-full md:w-[170.76px]
        ${formData.sales_property_type === opt.label
                        ? "border-[#1E5C3B] bg-[#1E5C3B] text-white"
                        : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                      }`}
                  >
                    <span
                      className={`${formData.sales_property_type === opt.label ? "text-white" : "text-gray-700"
                        } text-[16px] md:text-[18px]`}
                    >
                      {opt.icon}
                    </span>
                    <span className="text-xs md:text-sm font-semibold text-left">{opt.label}</span>
                  </button>
                ))}
              </div>

              <p
                className={`text-[12px] mt-1 min-h-[16px] transition-all duration-200 ${errors.property_type ? "text-red-500 opacity-100" : "opacity-0"
                  }`}>
                {errors.property_type || "placeholder"} {/* placeholder keeps same height */}
              </p>
            </div>
          </div>

          {/* 💰 SALES FINANCE */}
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-gray-900 border-b-2 border-[#1E5C3B] pb-2 flex items-center gap-2">
              < Coins className="w-7 h-7 text-yellow-400" /> SALES FINANCE
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6" >
              <div ref={(el) => { formFieldRefs.current['shared_ownership'] = el; }}>
                <label
                  htmlFor="shared_ownership"
                  className="block text-[14px] text-[#6A7682] font-medium mb-2"
                >
                  Shared Ownership<span className="text-red-500">*</span>
                </label>
                <Select
                  inputId="shared_ownership"
                  options={sharedOwnershipOptions}
                  styles={sharedOwnershipStyles}
                  value={sharedOwnershipOptions.find(
                    (opt) => opt.value === formData.shared_ownership
                  )}
                  onChange={(selected) =>
                    handleChange("shared_ownership", selected?.value || "")
                  }
                  placeholder="Not Applicable"
                  isSearchable={false}
                />

              </div>





              {/* Existing Mortgage */}
              <div className="flex flex-col h-full" ref={(el) => { formFieldRefs.current['existing_mortgage'] = el; }} >
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Existing mortgage to redeem?
                </label>

                <div className="grid grid-cols-2 gap-3 mt-auto">
                  <button
                    type="button"
                    name="existing_mortgage"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        existing_mortgage: 1,
                      }))
                    }
                    className={`h-[44px] rounded-xl border-2 text-base font-semibold transition-all duration-200 flex items-center justify-center relative shadow-sm ${formData.existing_mortgage === 1
                        ? "border-[#1E5C3B] bg-[#1E5C3B] text-white"
                        : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                      }`}
                  >
                    <span>Yes</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFormData((prev) => ({
                        ...prev,
                        existing_mortgage: 0,
                        lenders: "",

                      }))
                      setSelectedLenders([]);
                    }}
                    className={`h-[44px] rounded-xl border-2 text-base font-semibold transition-all duration-200 flex items-center justify-center relative shadow-sm ${formData.existing_mortgage === 0
                        ? "border-[#1E5C3B] bg-[#1E5C3B] text-white"
                        : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                      }`}
                  >
                    <span>No</span>
                  </button>
                </div>
                <p
                  className={`text-[12px] mt-1 min-h-[16px] transition-all duration-200`}
                ></p>
              </div>

            </div>
          </div>


          {/* 🌐 SPECIAL INSTRUCTIONS */}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Prefer solicitor in your first language */}
            <div className="space-y-4">
              <div ref={(el) => { formFieldRefs.current['preferLanguage'] = el; }}>
                <label className="mb-1 block text-sm font-semibold text-gray-800">
                  Prefer solicitor in your first language? <span className="text-red-500">*</span>
                  <span className="mt-0.5 block text-sm font-medium leading-5 text-[#1E5C3B] md:hidden">
                    Select if you prefer a solicitor who can communicate in your first language in addition to English.
                  </span>
                </label>
                <div className="mt-2">
                  <Select
                    options={lang}
                    instanceId="language-select"
                    value={selectedLanguage || formData.languages}
                    styles={selectStyles}
                    onChange={(selectedOption) => {
                      handleChangeLang(selectedOption);
                      if (errors.preferLanguage) {
                        setErrors((prev) => ({ ...prev, preferLanguage: "" }));
                      }
                    }}
                    placeholder="Choose languages..."
                    className="text-black"
                  />
                </div>
                <p className="mt-1 hidden text-xs leading-5 text-[#1E5C3B] md:block">
                  Select if you prefer a solicitor who can communicate in your first language in addition to English.
                </p>
                <p className="text-[12px] mt-1 min-h-[16px] text-red-500">
                  {errors.preferLanguage}
                </p>
              </div>
            </div>

            {/* Select Lenders */}
            <div className="flex flex-col h-full" ref={(el) => { formFieldRefs.current['lenders'] = el; }}>
              <label className="block text-sm font-semibold text-gray-800 mb-1 rounded-lg focus:ring-2 focus:ring-[#1E5C3B]">
                Select Lenders <span className="text-red-500">*</span>
              </label>
              <div className="mt-1">
                {isClient ? (
                  <Select
                    options={lender}
                    instanceId="lenders-select"
                    isDisabled={formData.existing_mortgage == 0}
                    styles={selectStyles}
                    value={selectedLenders}
                    onChange={handleChange_l}
                    placeholder="Choose lenders..."
                    className="text-black"
                  />
                ) : (
                  <div className="h-[44px] bg-gray-100 rounded-lg animate-pulse" />
                )}
              </div>
              {formData.existing_mortgage == 1 && (
                <p className={`text-[12px] mt-1 min-h-[16px] transition-all duration-200 ${errors.lenders ? "text-red-500 opacity-100" : "opacity-0"
                  }`}>
                  {errors.lenders || "placeholder"}
                </p>
              )}
              <p className={`text-[12px] mt-1 min-h-[16px] transition-all duration-200`}></p>
            </div>

            {/* Sales Mode: Personal or Company (Dropdown) */}
            <div className="flex flex-col h-full" ref={(el) => { formFieldRefs.current['sales_mode'] = el; }}>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Sale Mode
              </label>

              <div className="relative mt-auto">
                <Select
                  inputId="sales_mode"
                  options={[{ value: 'personal', label: 'Personal Name' }, { value: 'company', label: 'Company Name' }]}
                  styles={selectStyles}
                  value={[{ value: 'personal', label: 'Personal Name' }, { value: 'company', label: 'Company Name' }].find(opt => opt.value === formData.sales_mode)}
                  onChange={(selected) => handleChange('sales_mode', selected?.value || 'personal')}
                  placeholder="Select sale mode"
                  isSearchable={false}
                />
              </div>

              <p className={`text-[12px] mt-1 min-h-[16px] transition-all duration-200`}>
              </p>
            </div>

            {/* Select the addition if applicable */}
            <div className="flex flex-col h-full" ref={(el) => { formFieldRefs.current['addition_applicable'] = el; }}>
              <label htmlFor="addition_applicable" className="block text-sm font-medium text-gray-700 mb-1">
                Select the addition if applicable to your sales
              </label>
              <div className="relative mt-auto">
                <Select
                  inputId="addition_applicable"
                  name="addition_applicable"
                  options={addition_applicable}
                  styles={selectStyles}
                  value={addition_applicable.find(
                    (opt) => opt.value === formData.addition_applicable
                  )}
                  onChange={(selected) =>
                    handleChange("addition_applicable", selected?.value || "")
                  }
                  placeholder="Not Applicable"
                  isSearchable={false}
                />

              </div>
              <p className={`text-[12px] mt-1 min-h-[16px] transition-all duration-200 ${errors.addition_applicable ? "text-red-500 opacity-100" : "opacity-0"
                }`}>
                {errors.addition_applicable || "placeholder"}
              </p>
            </div>
          </div>


          {/* Special instructions */}

          <div>

            <label className="block text-sm font-semibold text-gray-800 mb-1">
              Special instructions (Optional)
            </label>
            <textarea
              name="specal_instruction"
              value={formData.specal_instruction} // ✅ controlled value
              onChange={(e) => { handleChange("specal_instruction", e.target.value) }}
              className="placeholder-gray-700 w-full border text-black border-gray-300 rounded-lg px-3 py-2 h-28 resize-none focus:outline-none focus:ring-2 focus:ring-[#1E5C3B]"
              placeholder="Enter any special instructions..."
            ></textarea>
          </div>



        </form>
        {modalopen && (
          <Signinmodal closeModal={closeModal} partnerloginshow={partnerloginshow} initialLogin={loginOnLoad}></Signinmodal>
        )}
        <div className="mt-12 flex justify-end gap-4">
          <button
            onClick={() => router.back()}
            className="font-semibold text-base h-[48px] px-8 rounded-full border border-gray-300 bg-white text-gray-800 shadow-md hover:bg-gray-50 transition duration-150"
          >
            Back
          </button>
          <button
            onClick={handleSubmit}
            className="font-semibold text-base h-[48px] px-8 rounded-full bg-[#1E5C3B] text-white shadow-lg hover:bg-[#16472F] flex items-center justify-center transition duration-150"
          >
            Continue &rarr;
          </button>
        </div>
      </section>
    </div>
  );
}
