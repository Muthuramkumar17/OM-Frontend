/**
 * @file OrderBooking.jsx
 * @description Modern, minimalist 3-step order booking wizard:
 *   - Clean web form with sleek line text fields (bottom border only, no bulky card boxes)
 *   - Error messages rendered via non-intrusive floating tooltips
 *   - Strict grid alignment across all rows
 *   - Theme-based brand color for icons
 *   - Zero outer/inner card wrappers for a modern, airy layout
 *   - Returning customer live detection and autofill
 *   - 3-step flow (Customer & Address -> Service & Schedule -> Payment & Confirmation)
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import { alpha, useTheme } from "@mui/material/styles";

// Icons use the theme's primary color.
import PersonOutline from "@mui/icons-material/PersonOutline";
import LocationOnOutlined from "@mui/icons-material/LocationOnOutlined";
import LocalMallOutlined from "@mui/icons-material/LocalMallOutlined";
import PaymentOutlined from "@mui/icons-material/PaymentOutlined";
import CheckCircle from "@mui/icons-material/CheckCircle";
import RestartAlt from "@mui/icons-material/RestartAlt";

import { FEATURE_FLAGS } from "../../constants/Content.js";
import { Loader } from "../common/Loader.jsx";
import { ROUTES } from "../../constants/routes.js";
import {
  createOrderCheckout,
  createOrderDraftPayment,
  getAvailableSlots,
  getCatalogOptions,
  listAddresses,
  listCustomers,
  listSkills,
  listTechnicians,
  updateOrder,
} from "../../services/api.js";
import { useNotifier } from "../../context/NotifierContext.jsx";
import { useUnsavedChanges } from "../../context/UnsavedChangesContext.jsx";
import { formatCurrency, idOf, todayIstDate } from "../../utils/format.js";
import BookingShell from "./BookingShell.jsx";
import ProductCatalog from "./ProductCatalog.jsx";
import ProductConfigDialog from "./ProductConfigDialog.jsx";
import ProductConfigurator from "./ProductConfigurator.jsx";
import CartPanel from "./CartPanel.jsx";
import SchedulePicker from "./SchedulePicker.jsx";
import ReviewStep from "./ReviewStep.jsx";
import { ORDER_DURATION_MINUTES } from "./orderTrackingConfig.js";
import {
  CustomerEntryForm,
  LineTextField,
  validateCustomerEntry,
} from "../customers/CustomerFormDialog.jsx";

const ORDER_STEPS = [
  { label: "Customer & address", icon: PersonOutline },
  { label: "Select products", icon: LocalMallOutlined },
  { label: "Schedule & payment", icon: PaymentOutlined },
];
const isServiceProduct = (product) =>
  product?.bookingCategory === "SERVICE" ||
  product?.productType === "SUBSCRIPTION";
const emptySchedule = () => ({
  date: todayIstDate(),
  timeSlotId: "",
  slotKey: "",
  startTime: "",
  endTime: "",
  preferredStartTime: "",
});

export const OrderBooking = ({ onOrderCompleted, onCancel, initialSchedule = null }) => {
  const theme = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const { notify } = useNotifier();
  const { setUnsavedChanges } = useUnsavedChanges();

  // Wizard active step (0: Customer & Address, 1: Service & Schedule, 2: Review & Payment)
  const [activeStep, setActiveStep] = useState(0);

  // Raw dependency lists
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [optionsByProduct, setOptionsByProduct] = useState({});
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);

  // Step 1: Customer Details
  const [customerDetails, setCustomerDetails] = useState({
    fullName: "",
    mobile: "",
    alternateMobile: "",
    email: "",
    notes: "",
    customerId: null,
  });

  // Step 1: Address Details
  const [addressDetails, setAddressDetails] = useState({
    doorNo: "",
    apartmentName: "",
    street: "",
    area: "",
    landmark: "",
    city: "",
    district: "",
    state: "",
    pincode: "",
    label: "",
    addressId: null,
  });

  const [customerSavedAddresses, setCustomerSavedAddresses] = useState([]);
  const [step1Errors, setStep1Errors] = useState({});

  // Step 2: Product Popup & Cart State
  const [bookingType, setBookingType] = useState("PRODUCT");
  const [productId, setProductId] = useState("");
  const [variantId, setVariantId] = useState("");
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [productConfigured, setProductConfigured] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [cartItems, setCartItems] = useState([]);
  const [scheduleDetails, setScheduleDetails] = useState({
    DELIVERY: { date: todayIstDate(), timeSlotId: "", slotKey: "", startTime: "", endTime: "", preferredStartTime: "" },
    SITE_VISIT: { date: todayIstDate(), timeSlotId: "", slotKey: "", startTime: "", endTime: "", preferredStartTime: "" },
  });
  const [availableSlotsByType, setAvailableSlotsByType] = useState({});
  const [scheduleLoadingByType, setScheduleLoadingByType] = useState({});
  const [scheduleErrorsByType, setScheduleErrorsByType] = useState({});
  const [technicians, setTechnicians] = useState([]);
  const [skills, setSkills] = useState([]);
  const [techniciansLoading, setTechniciansLoading] = useState(false);
  const [technicianLoadError, setTechnicianLoadError] = useState("");
  const [technicianSkillsError, setTechnicianSkillsError] = useState("");
  const [selectedTechniciansByType, setSelectedTechniciansByType] = useState({});

  // Step 3: Payment State
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [paymentStatus, setPaymentStatus] = useState("UNPAID");
  const [amountReceived, setAmountReceived] = useState("");
  const [transactionRef, setTransactionRef] = useState("");
  const [discountAmount, setDiscountAmount] = useState("0");
  const [discountDraft, setDiscountDraft] = useState("0");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmittingPartialPayment, setIsSubmittingPartialPayment] = useState(false);
  const [draftPaymentOrder, setDraftPaymentOrder] = useState(null);
  const [partialPaymentError, setPartialPaymentError] = useState("");
  const submissionLockRef = useRef(false);
  const checkoutSubmissionIdRef = useRef("");
  const [siteVisitNoticeCount, setSiteVisitNoticeCount] = useState(0);
  const [showSiteVisitNotice, setShowSiteVisitNotice] = useState(false);
  const [cartDecisionOpen, setCartDecisionOpen] = useState(false);

  // Success Confirmation Popup
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);
  const [createdOrderData, setCreatedOrderData] = useState(null);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const createdOrders = createdOrderData?.orders ||
    (createdOrderData?._id ? [createdOrderData] : []);
  const hasSiteVisitOrder =
    cartItems.some((item) => item.product?.requiresSiteVisit) ||
    createdOrders.some((order) =>
      order.requiresSiteVisit ||
      order.fulfillmentGroups?.some((group) => group.type === "SITE_VISIT"),
    );

  useEffect(() => {
    if (activeStep === 2 && cartItems.length === 0) {
      setActiveStep(1);
    }
  }, [activeStep, cartItems.length]);

  const selectedProduct = products.find((row) => idOf(row) === productId);
  const needsSiteVisit = Boolean(selectedProduct?.requiresSiteVisit);
  const selectableProducts = products.filter(
    (product) =>
      !isServiceProduct(product) ||
      FEATURE_FLAGS.oneTimeServices ||
      FEATURE_FLAGS.subscriptions,
  );
  const scheduleGroupTypes = useMemo(
    () => [...new Set(cartItems.map((item) => item.scheduleGroupKey))],
    [cartItems],
  );
  const requiredSkillIdsByType = useMemo(
    () => Object.fromEntries(scheduleGroupTypes.map((key) => [
      key,
      [...new Set(
        [
          ...cartItems
            .filter((item) => item.scheduleGroupKey === key)
            .flatMap((item) => Array.isArray(item.variant?.skillIds) ? item.variant.skillIds.map(idOf) : []),
        ].filter(Boolean),
      )],
    ])),
    [cartItems, scheduleGroupTypes],
  );
  const skillsById = useMemo(
    () => new Map(skills.map((skill) => [idOf(skill), skill.skillName]).filter(([skillId]) => skillId)),
    [skills],
  );
  const eligibleTechniciansByType = useMemo(
    () => Object.fromEntries(scheduleGroupTypes.map((key) => {
      const requiredSkillIds = requiredSkillIdsByType[key] || [];
      return [
        key,
        technicians.filter((technician) => {
          if (technician.isActive === false || technician.isAvailable === false) return false;
          const technicianSkillIds = new Set((technician.skillIds || []).map(idOf));
          return requiredSkillIds.length
            ? requiredSkillIds.every((skillId) => technicianSkillIds.has(skillId))
            : technicianSkillIds.size > 0;
        }),
      ];
    })),
    [technicians, requiredSkillIdsByType, scheduleGroupTypes],
  );

  useEffect(() => {
    setSelectedTechniciansByType((current) => {
      let changed = false;
      const next = {};
      Object.entries(current).forEach(([key, technicianId]) => {
        if (!scheduleGroupTypes.includes(key)) {
          changed = true;
          return;
        }
        const eligibleTechnicians = eligibleTechniciansByType[key] || [];
        if (technicianId && !eligibleTechnicians.some((technician) => idOf(technician) === technicianId)) {
          changed = true;
          return;
        }
        next[key] = technicianId;
      });
      return changed ? next : current;
    });
  }, [eligibleTechniciansByType, scheduleGroupTypes]);
  const scheduleRequestKey = useMemo(
    () =>
      scheduleGroupTypes
        .map((key) => {
          const item = cartItems.find((line) => line.scheduleGroupKey === key);
          return `${key}:${item?.productId}:${item?.variantId}:${scheduleDetails[key]?.date}`;
        })
        .join("|"),
    [cartItems, scheduleDetails, scheduleGroupTypes],
  );

  // Load catalog options & customers independently so neither blocks the other
  useEffect(() => {
    let active = true;
    setIsLoadingProducts(true);

    getCatalogOptions()
      .then((res) => {
        if (!active) return;
        const catalog = res.data || {};
        setProducts(
          (catalog.products || []).filter((row) =>
            ["RETAIL", "BOTH"].includes(row.productType || "RETAIL"),
          ),
        );
        setOptionsByProduct(catalog.optionsByProduct || {});
      })
      .catch(() => {
        if (active) {
          notify({ severity: "error", message: "Failed to load product catalog." });
        }
      })
      .finally(() => {
        if (active) setIsLoadingProducts(false);
      });

    listCustomers({ limit: 200 })
      .then((customerRes) => {
        if (!active) return;
        setCustomers(customerRes.data || customerRes.items || []);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // Pre-populate if state passed
  useEffect(() => {
    if (location.state?.customerId) {
      const found = customers.find(
        (c) => idOf(c) === location.state.customerId,
      );
      if (found) selectExistingCustomer(found);
    }
    if (location.state?.startStep === 1) setActiveStep(1);
    const prefillSchedule = location.state?.prefillSchedule || initialSchedule;
    const serviceDate = prefillSchedule?.serviceDate || location.state?.serviceDate;
    const serviceTime = prefillSchedule?.serviceTime || location.state?.startTime;
    if (serviceDate || serviceTime) {
      setScheduleDetails((current) => Object.fromEntries(
        Object.entries(current).map(([key, schedule]) => ({
          [key]: {
            ...(schedule || emptySchedule()),
            date: serviceDate || (schedule || emptySchedule()).date,
            preferredStartTime: serviceTime || (schedule || emptySchedule()).preferredStartTime,
            timeSlotId: "",
            slotKey: "",
            startTime: "",
            endTime: "",
          },
        })),
      ));
    }
    if (location.state?.productId && products.length) {
      const requestedProduct = products.find(
        (product) => idOf(product) === location.state.productId,
      );
      if (requestedProduct && (serviceDate || serviceTime)) {
        const scheduleKey = requestedProduct?.requiresSiteVisit ? "SITE_VISIT" : "DELIVERY";
        setScheduleDetails((current) => ({
          ...current,
          [scheduleKey]: {
            ...(current[scheduleKey] || emptySchedule()),
            date: serviceDate || (current[scheduleKey] || emptySchedule()).date,
            preferredStartTime: serviceTime || "",
          },
        }));
      }
    }
  }, [location.state, customers, products, initialSchedule]);

  const customerSuggestionAnchor =
    customerDetails.mobile.trim().length >= 3 ? "mobile" : "fullName";

  // Match suggestions only against the field currently being edited.
  const matchedCustomers = useMemo(() => {
    if (customerDetails.customerId) return [];

    if (customerSuggestionAnchor === "mobile") {
      const phoneQuery = customerDetails.mobile.trim();
      return customers
        .filter((customer) =>
          customer.mobile?.includes(phoneQuery) ||
          customer.alternateMobile?.includes(phoneQuery),
        )
        .slice(0, 3);
    }

    const nameQuery = customerDetails.fullName.trim().toLowerCase();
    if (nameQuery.length < 2) return [];
    return customers
      .filter((customer) => customer.fullName?.toLowerCase().includes(nameQuery))
      .slice(0, 3);
  }, [
    customerDetails.fullName,
    customerDetails.mobile,
    customerDetails.customerId,
    customers,
    customerSuggestionAnchor,
  ]);

  // Select existing customer
  const selectExistingCustomer = async (cust) => {
    setStep1Errors({});
    setCustomerDetails({
      fullName: cust.fullName || "",
      mobile: cust.mobile || "",
      alternateMobile: cust.alternateMobile || "",
      email: cust.email || "",
      notes: cust.notes || "",
      customerId: cust._id,
    });

    try {
      const addressRes = await listAddresses(cust._id);
      const addrList = addressRes.data || [];
      setCustomerSavedAddresses(addrList);
      if (addrList.length > 0) {
        const defaultAddr = addrList.find((a) => a.isDefault) || addrList[0];
        setStep1Errors({});
        setAddressDetails({
          doorNo: defaultAddr.doorNo || "",
          apartmentName: defaultAddr.apartmentName || "",
          street: defaultAddr.street || "",
          area: defaultAddr.area || "",
          city: defaultAddr.city || "",
          district: defaultAddr.district || "",
          state: defaultAddr.state || "",
          pincode: defaultAddr.pincode || "",
          label: defaultAddr.label || "",
          addressId: defaultAddr._id,
        });
      }
    } catch {
      // Keep manual if not loaded
    }
    notify({
      severity: "success",
      message: `Autofilled saved profile for ${cust.fullName}`,
    });
  };

  const handleClearCustomer = () => {
    setStep1Errors({});
    setCustomerDetails({
      fullName: "",
      mobile: "",
      alternateMobile: "",
      email: "",
      notes: "",
      customerId: null,
    });
    setAddressDetails({
      doorNo: "",
      apartmentName: "",
      street: "",
      area: "",
      city: "",
      district: "",
      state: "",
      pincode: "",
      label: "",
      addressId: null,
    });
    setCustomerSavedAddresses([]);
  };

  const resetCheckoutForNewCustomer = () => {
    setCartItems([]);
    setSelectedTechniciansByType({});
    setScheduleDetails({
      DELIVERY: emptySchedule(),
      SITE_VISIT: emptySchedule(),
    });
    setPaymentStatus("UNPAID");
    setPaymentMethod("CASH");
    setAmountReceived("");
    setTransactionRef("");
    setDiscountAmount("0");
    setDiscountDraft("0");
    setDraftPaymentOrder(null);
    setPartialPaymentError("");
    setSiteVisitNoticeCount(0);
    setShowSiteVisitNotice(false);
    checkoutSubmissionIdRef.current = "";
    submissionLockRef.current = false;
  };

  const returnToCustomerStep = () => {
    if (cartItems.length > 0) {
      setCartDecisionOpen(true);
      return;
    }
    setActiveStep(0);
  };

  const keepCartAndReturnToCustomerStep = () => {
    setCartDecisionOpen(false);
    setActiveStep(0);
  };

  const discardCartAndReturnToCustomerStep = () => {
    setCartDecisionOpen(false);
    resetCheckoutForNewCustomer();
    setActiveStep(0);
  };

  const handleStepClick = (step) => {
    if (step === 0 && activeStep !== 0) {
      returnToCustomerStep();
      return;
    }
    setActiveStep(step);
  };

  // Step 1 Validation & Proceed
  const handleProceedToStep2 = () => {
    const validationCustomers = customers.filter(
      (customer) => idOf(customer) !== customerDetails.customerId,
    );
    const errors = validateCustomerEntry(
      customerDetails,
      addressDetails,
      validationCustomers,
    );

    if (Object.keys(errors).length > 0) {
      setStep1Errors(errors);
      notify({
        severity: "warning",
        message: "Please resolve the highlighted fields.",
      });
      return;
    }

    setStep1Errors({});
    setActiveStep(1);
  };

  // Load one schedule per fulfillment type; delivery lines share a slot.
  useEffect(() => {
    let active = true;
    if (!scheduleGroupTypes.length) {
      setAvailableSlotsByType({});
      setScheduleLoadingByType({});
      setScheduleErrorsByType({});
      return () => { active = false; };
    }

    scheduleGroupTypes.forEach((key) => {
      const itemsInGroup = cartItems.filter((line) => line.scheduleGroupKey === key);
      const item = itemsInGroup[0];
      // A cart group can render one tick before its schedule state is ready.
      const schedule = scheduleDetails[key] || emptySchedule();
      if (!item || !schedule?.date) return;

      setScheduleLoadingByType((current) => ({ ...current, [key]: true }));
      setScheduleErrorsByType((current) => ({ ...current, [key]: "" }));
      getAvailableSlots({
        date: schedule.date,
        productId: item.productId,
        variantId: item.variantId || undefined,
        duration: ORDER_DURATION_MINUTES,
        addressId: addressDetails.addressId || undefined,
        visitType: key,
      })
        .then((result) => {
          if (active) {
            const validSlots = (result.data || []).filter((slot) => slot.available);
            setAvailableSlotsByType((current) => ({
              ...current,
              [key]: validSlots,
            }));
            const initialSlot =
              validSlots.find((slot) => slot.startTime === schedule?.preferredStartTime) ||
              validSlots[0];
            if (initialSlot && !schedule.slotKey) {
              setScheduleDetails((current) => ({
                ...current,
                [key]: {
                  ...current[key],
                  timeSlotId: initialSlot.timeSlotId || initialSlot._id,
                  slotKey: initialSlot.slotKey,
                  startTime: initialSlot.startTime,
                  endTime: initialSlot.endTime,
                },
              }));
            }
          }
        })
        .catch((error) => {
          if (active) {
            setAvailableSlotsByType((current) => ({ ...current, [key]: [] }));
            setScheduleErrorsByType((current) => ({
              ...current,
              [key]: error.message || "Unable to load time slots.",
            }));
          }
        })
        .finally(() => {
          if (active) {
            setScheduleLoadingByType((current) => ({ ...current, [key]: false }));
          }
        });
    });

    return () => { active = false; };
  }, [scheduleRequestKey, addressDetails.addressId]);

  useEffect(() => {
    if (activeStep !== 2) return undefined;
    let active = true;
    setTechniciansLoading(true);
    setTechnicianLoadError("");
    setTechnicianSkillsError("");

    Promise.allSettled([listTechnicians({ limit: 200 }), listSkills()])
      .then(([technicianResult, skillResult]) => {
        if (!active) return;
        if (technicianResult.status === "fulfilled") {
          setTechnicians(technicianResult.value.data || technicianResult.value.items || []);
        } else {
          setTechnicians([]);
          setTechnicianLoadError(technicianResult.reason?.message || "Unable to load technicians.");
        }
        if (skillResult.status === "fulfilled") {
          setSkills((skillResult.value.data || skillResult.value.items || []).filter((skill) => skill.isActive !== false));
        } else {
          setSkills([]);
          setTechnicianSkillsError(skillResult.reason?.message || "Unable to load skill names.");
        }
      })
      .finally(() => {
        if (active) setTechniciansLoading(false);
      });

    return () => { active = false; };
  }, [activeStep]);

  const orderTotals = useMemo(
    () => cartItems.reduce(
      (totals, item) => ({
        subtotal: totals.subtotal + Number(item.unitPrice || 0) * item.quantity,
        taxAmount: totals.taxAmount + Number(item.taxAmount || 0),
        totalAmount: totals.totalAmount + Number(item.totalAmount || 0),
      }),
      { subtotal: 0, taxAmount: 0, totalAmount: 0 },
    ),
    [cartItems],
  );
  const payableTotal = Math.max(
    0,
    Math.round(
      (Number(orderTotals.totalAmount || 0) - Number(discountAmount || 0) + Number.EPSILON) * 100,
    ) / 100,
  );

  useEffect(() => {
    if (paymentStatus !== "PAID") return;
    const fullPaymentAmount = String(payableTotal);
    setAmountReceived((current) =>
      current === fullPaymentAmount ? current : fullPaymentAmount,
    );
  }, [paymentStatus, payableTotal]);

  // Instant local quote from preloaded catalog options (zero network latency)
  const quote = useMemo(() => {
    if (needsSiteVisit || !productId || !selectedVariant) return null;
    const roundMoney = (val) => Math.round((Number(val) + Number.EPSILON) * 100) / 100;
    const qty = Number(quantity) || 1;
    const unitPrice = Number(selectedVariant.unitPrice || 0);
    const cgstRate = Number(selectedVariant.cgstRate || 0);
    const sgstRate = Number(selectedVariant.sgstRate || 0);
    const subtotal = roundMoney(unitPrice * qty);
    const cgstAmount = roundMoney((subtotal * cgstRate) / 100);
    const sgstAmount = roundMoney((subtotal * sgstRate) / 100);
    const taxAmount = roundMoney(cgstAmount + sgstAmount);
    return {
      unitPrice,
      quantity: qty,
      subtotal,
      cgstRate,
      sgstRate,
      cgstAmount,
      sgstAmount,
      taxAmount,
      totalAmount: roundMoney(subtotal + taxAmount),
    };
  }, [needsSiteVisit, productId, selectedVariant, quantity]);

  const handleAddToCart = ({
    product: productToAdd = selectedProduct,
    variant: variantToAdd = undefined,
    configured = productConfigured,
  } = {}) => {
    if (draftPaymentOrder) return false;
    const variant = variantToAdd === undefined ? selectedVariant : variantToAdd;
    const variantToAddId = variantToAdd === undefined ? variantId : idOf(variant);
    const isSiteVisit = Boolean(productToAdd?.requiresSiteVisit);
    const optionlessSiteVisit = isSiteVisit && !variantToAddId && !variant;
    if (!productToAdd || (!variantToAddId && !optionlessSiteVisit) || !configured) return false;
    if (isSiteVisit && cartItems.some((item) => !item.product?.requiresSiteVisit)) {
      return false;
    }
    if (!isSiteVisit && cartItems.some((item) => item.product?.requiresSiteVisit)) {
      return false;
    }
    setUnsavedChanges(true);
    const scheduleGroupKey = isSiteVisit ? "SITE_VISIT" : "DELIVERY";
    const unitPrice = Number(variant?.unitPrice || 0);
    const cgstRate = Number(variant?.cgstRate || 0);
    const sgstRate = Number(variant?.sgstRate || 0);
    const lineQuantity = isSiteVisit ? 1 : Number(quantity) || 1;
    const subtotal = Math.round((unitPrice * lineQuantity + Number.EPSILON) * 100) / 100;
    const taxAmount = Math.round((subtotal * (cgstRate + sgstRate) / 100 + Number.EPSILON) * 100) / 100;
    const line = {
      id: `${idOf(productToAdd)}:${variantToAddId || "no-options"}:${scheduleGroupKey}`,
      productId: idOf(productToAdd),
      product: productToAdd,
      variantId: variantToAddId || null,
      variant,
      scheduleGroupKey,
      quantity: lineQuantity,
      unitPrice,
      taxRate: Number(variant?.taxRate ?? cgstRate + sgstRate),
      taxAmount: isSiteVisit ? 0 : taxAmount,
      totalAmount: isSiteVisit ? 0 : subtotal + taxAmount,
      pricePending: isSiteVisit,
    };

    setCartItems((current) => {
      if (isSiteVisit) return [line];
      const existing = current.find((item) => item.id === line.id);
      if (!existing) return [...current, line];
      const nextQuantity = Math.min(10, existing.quantity + line.quantity);
      const subtotal = existing.unitPrice * nextQuantity;
      const taxAmount = Math.round(subtotal * existing.taxRate) / 100;
      return current.map((item) =>
        item.id === line.id
          ? {
              ...item,
              quantity: nextQuantity,
              taxAmount,
              totalAmount: item.pricePending ? 0 : subtotal + taxAmount,
            }
          : item,
      );
    });

    setProductId("");
    setVariantId("");
    setSelectedVariant(null);
    setProductConfigured(true);
    setQuantity(1);
    setShowSiteVisitNotice(false);
    if (isSiteVisit) {
      setPaymentStatus("UNPAID");
      setPaymentMethod("CASH");
      setAmountReceived("");
      setTransactionRef("");
      setDiscountAmount("0");
      setDiscountDraft("0");
    }
    return true;
  };

  const hasSiteVisitCartItem = cartItems.some((item) => item.product?.requiresSiteVisit);
  const hasRegularCartItem = cartItems.some((item) => !item.product?.requiresSiteVisit);
  const hasStandaloneSiteVisitConflict = hasSiteVisitCartItem && cartItems.length > 1;
  const paymentReady =
    paymentStatus === "UNPAID" ||
    (paymentStatus === "PAID" &&
      Boolean(paymentMethod) &&
      Number(amountReceived) === payableTotal) ||
    (paymentStatus === "PARTIAL" && Boolean(draftPaymentOrder?._id));

  const canPlaceOrder =
    cartItems.length > 0 &&
    !hasStandaloneSiteVisitConflict &&
    scheduleGroupTypes.every((key) =>
      scheduleDetails[key]?.date &&
      scheduleDetails[key]?.timeSlotId &&
      scheduleDetails[key]?.slotKey &&
      scheduleDetails[key]?.startTime &&
      scheduleDetails[key]?.endTime &&
      availableSlotsByType[key]?.some((slot) => slot.slotKey === scheduleDetails[key]?.slotKey) &&
      !scheduleLoadingByType[key] &&
      !scheduleErrorsByType[key]
    ) &&
    scheduleGroupTypes.every((key) => {
      const technicianId = selectedTechniciansByType[key];
      return !technicianId ||
        (eligibleTechniciansByType[key] || []).some((technician) => idOf(technician) === technicianId);
    }) &&
    paymentReady;

  const applyDiscount = (value) => {
    if (draftPaymentOrder) return;
    const requestedDiscount = Number(value);
    if (!Number.isFinite(requestedDiscount) || requestedDiscount < 0) {
      setDiscountAmount("0");
      setDiscountDraft("0");
      return;
    }
    const cappedDiscount = Math.min(requestedDiscount, Number(orderTotals.totalAmount || 0));
    setDiscountAmount(String(cappedDiscount));
    setDiscountDraft(String(cappedDiscount));
    if (paymentStatus === "PAID") {
      setAmountReceived(String(Math.max(0, Number(orderTotals.totalAmount || 0) - cappedDiscount)));
    } else if (Number(amountReceived) > Math.max(0, Number(orderTotals.totalAmount || 0) - cappedDiscount)) {
      setAmountReceived("");
    }
  };

  const handlePartialPaymentSubmit = async () => {
    if (submissionLockRef.current || draftPaymentOrder) return;
    const received = Math.round((Number(amountReceived) + Number.EPSILON) * 100) / 100;
    if (
      paymentStatus !== "PARTIAL" ||
      hasSiteVisitCartItem ||
      !paymentMethod ||
      !Number.isFinite(received) ||
      received <= 0 ||
      received >= payableTotal
    ) {
      setPartialPaymentError(
        `Enter an amount greater than zero and less than ${formatCurrency(payableTotal)}.`,
      );
      return;
    }

    if (!checkoutSubmissionIdRef.current) {
      checkoutSubmissionIdRef.current =
        globalThis.crypto?.randomUUID?.() ||
        `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    }

    submissionLockRef.current = true;
    setIsSubmittingPartialPayment(true);
    setPartialPaymentError("");
    try {
      const customer = customerDetails.customerId
        ? { customerId: customerDetails.customerId }
        : {
            fullName: customerDetails.fullName.trim(),
            mobile: customerDetails.mobile.trim(),
            alternateMobile: customerDetails.alternateMobile?.trim() || undefined,
            email: customerDetails.email?.trim() || undefined,
            notes: customerDetails.notes?.trim() || undefined,
          };
      const address = addressDetails.addressId
        ? { addressId: addressDetails.addressId }
        : {
            label: addressDetails.label || undefined,
            doorNo: addressDetails.doorNo.trim(),
            apartmentName: addressDetails.apartmentName?.trim() || undefined,
            street: addressDetails.street.trim(),
            area: addressDetails.area?.trim() || undefined,
            landmark: addressDetails.landmark?.trim() || undefined,
            city: addressDetails.city.trim(),
            district: addressDetails.district?.trim() || undefined,
            state: addressDetails.state.trim(),
            pincode: addressDetails.pincode.trim(),
          };
      const result = await createOrderDraftPayment({
        checkoutSubmissionId: checkoutSubmissionIdRef.current,
        customer,
        address,
        items: cartItems.map((item) => ({
          productId: item.productId,
          ...(item.variantId ? { variantId: item.variantId } : {}),
          quantity: item.quantity,
          scheduleGroupKey: item.scheduleGroupKey,
        })),
        scheduleGroups: [],
        paymentMethod,
        paymentStatus: "PARTIAL",
        amountReceived: received,
        discountAmount: Number(discountAmount) || 0,
        transactionRef: transactionRef.trim() || undefined,
      });
      const savedOrder = (result.data?.orders || result.orders || [])[0];
      if (!savedOrder?._id) {
        throw new Error("The partial payment was not saved. Please try again.");
      }

      setDraftPaymentOrder(savedOrder);
      setPartialPaymentError("");
      setAmountReceived(String(savedOrder.amountReceived ?? savedOrder.paidAmount ?? received));
      setDiscountAmount(String(savedOrder.discountAmount ?? discountAmount));
      setDiscountDraft(String(savedOrder.discountAmount ?? discountAmount));
      if (savedOrder.paymentMethod) setPaymentMethod(savedOrder.paymentMethod);
      if (savedOrder.transactionRef) setTransactionRef(savedOrder.transactionRef);
      notify({
        severity: "success",
        message: "Partial payment saved. Select a delivery time to finish the order.",
      });
    } catch (err) {
      const message =
        err.response?.data?.message || err.message || "Unable to submit partial payment.";
      setPartialPaymentError(message);
      notify({ severity: "error", message });
    } finally {
      submissionLockRef.current = false;
      setIsSubmittingPartialPayment(false);
    }
  };

  // Step 3: Final Order Creation
  const handleFinalOrderSubmit = async () => {
    if (submissionLockRef.current || hasStandaloneSiteVisitConflict || !canPlaceOrder) return;
    submissionLockRef.current = true;
    setIsSubmitting(true);
    try {
      if (paymentStatus === "PARTIAL" && draftPaymentOrder?._id) {
        const schedule = scheduleDetails.DELIVERY || emptySchedule();
        const result = await updateOrder(draftPaymentOrder._id, {
          date: schedule.date,
          timeSlotId: schedule.timeSlotId,
          startTime: schedule.startTime,
          endTime: schedule.endTime,
          technicianId: selectedTechniciansByType.DELIVERY || undefined,
        });
        setCreatedOrderData(result.data || result);
        setSuccessDialogOpen(true);
        return;
      }

      const orderPayload = {
        customer: customerDetails.customerId
          ? { customerId: customerDetails.customerId }
          : {
              fullName: customerDetails.fullName.trim(),
              mobile: customerDetails.mobile.trim(),
              alternateMobile: customerDetails.alternateMobile?.trim() || undefined,
              email: customerDetails.email?.trim() || undefined,
              notes: customerDetails.notes?.trim() || undefined,
            },
        address: addressDetails.addressId
          ? { addressId: addressDetails.addressId }
          : {
              label: addressDetails.label || undefined,
              doorNo: addressDetails.doorNo.trim(),
              apartmentName: addressDetails.apartmentName?.trim() || undefined,
              street: addressDetails.street.trim(),
              area: addressDetails.area?.trim() || undefined,
              landmark: addressDetails.landmark?.trim() || undefined,
              city: addressDetails.city.trim(),
              district: addressDetails.district?.trim() || undefined,
              state: addressDetails.state.trim(),
              pincode: addressDetails.pincode.trim(),
            },
        items: cartItems.map((item) => ({
          productId: item.productId,
          ...(item.variantId ? { variantId: item.variantId } : {}),
          quantity: item.quantity,
          scheduleGroupKey: item.scheduleGroupKey,
        })),
        scheduleGroups: scheduleGroupTypes.map((key) => ({
          key,
          type: key,
          date: (scheduleDetails[key] || emptySchedule()).date,
          timeSlotId: (scheduleDetails[key] || emptySchedule()).timeSlotId,
          startTime: (scheduleDetails[key] || emptySchedule()).startTime,
          endTime: (scheduleDetails[key] || emptySchedule()).endTime,
          technicianId: selectedTechniciansByType[key] || undefined,
        })),
        paymentMethod: hasSiteVisitCartItem ? undefined : paymentMethod,
        paymentStatus: hasSiteVisitCartItem ? "UNPAID" : paymentStatus,
        amountReceived: !hasSiteVisitCartItem && (paymentStatus === "PAID" || paymentStatus === "PARTIAL") ? Number(amountReceived) || 0 : 0,
        discountAmount:
          !hasSiteVisitCartItem && (paymentStatus === "PAID" || paymentStatus === "PARTIAL")
            ? Number(discountAmount) || 0
            : 0,
        transactionRef:
          !hasSiteVisitCartItem && paymentStatus === "PAID" && transactionRef.trim()
            ? transactionRef.trim()
            : undefined,
      };

      const result = await createOrderCheckout(orderPayload);
      setCreatedOrderData(result.data || result);
      setSuccessDialogOpen(true);
      setUnsavedChanges(false);
    } catch (err) {
      notify({
        severity: "error",
        message: err.response?.data?.message || err.message || "Failed to create order.",
      });
    } finally {
      submissionLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleResetForNewOrder = () => {
    setUnsavedChanges(false);
    setSuccessDialogOpen(false);
    setCreatedOrderData(null);
    setDraftPaymentOrder(null);
    setPartialPaymentError("");
    checkoutSubmissionIdRef.current = "";
    submissionLockRef.current = false;
    setActiveStep(0);
    handleClearCustomer();
    setCartItems([]);
    setSiteVisitNoticeCount(0);
    setShowSiteVisitNotice(false);
    setSelectedTechniciansByType({});
    setPaymentStatus("UNPAID");
    setPaymentMethod("CASH");
    setAmountReceived("");
    setDraftPaymentOrder(null);
    setPartialPaymentError("");
    checkoutSubmissionIdRef.current = "";
    setTransactionRef("");
    setDiscountAmount("0");
    setDiscountDraft("0");
    setScheduleDetails({
      DELIVERY: { date: todayIstDate(), timeSlotId: "", slotKey: "", startTime: "", endTime: "", preferredStartTime: "" },
      SITE_VISIT: { date: todayIstDate(), timeSlotId: "", slotKey: "", startTime: "", endTime: "", preferredStartTime: "" },
    });
  };

  const requestClose = () => setLeaveConfirmOpen(true);
  const leaveBooking = () => {
    setLeaveConfirmOpen(false);
    setUnsavedChanges(false);
    if (onCancel) onCancel();
    else navigate(ROUTES.ORDERS);
  };

  // ---- Popup product configurator handlers -------------------------------
  const handleSelectProduct = (product) => {
    if (product.requiresSiteVisit && hasRegularCartItem) {
      return;
    }
    if (hasSiteVisitCartItem && !product.requiresSiteVisit) {
      return;
    }
    const productOptions = optionsByProduct[idOf(product)] || { attributes: [], variants: [] };
    if (!(productOptions.attributes || []).length) {
      const standardVariant = (productOptions.variants || []).find(
        (variant) => !(variant.variantCombination || []).length,
      );
      if (!product.requiresSiteVisit && !standardVariant) {
        notify({
          severity: "error",
          message: "This product has no active option or price configured yet.",
        });
        return;
      }
      if (handleAddToCart({
        product,
        variant: standardVariant || null,
        configured: true,
      })) {
        notify({
          severity: "success",
          message: product.requiresSiteVisit
            ? "Added to cart. Continue with the site visit schedule."
            : "Added to cart. Continue with checkout.",
        });
      }
      return;
    }
    const shouldShowSiteVisitNotice =
      Boolean(product.requiresSiteVisit) && siteVisitNoticeCount < 1;
    setShowSiteVisitNotice(shouldShowSiteVisitNotice);
    if (shouldShowSiteVisitNotice) setSiteVisitNoticeCount(1);
    setBookingType(isServiceProduct(product) ? "SERVICE" : "PRODUCT");
    setProductId(idOf(product));
    setVariantId("");
    setSelectedVariant(null);
    setProductConfigured(false);
    setQuantity(1);
  };

  const handleCloseConfig = () => {
    setShowSiteVisitNotice(false);
    setProductId("");
    setVariantId("");
    setSelectedVariant(null);
    setProductConfigured(true);
    setQuantity(1);
  };

  const canAddToCart = Boolean(
    selectedProduct &&
      productConfigured &&
      (variantId || (needsSiteVisit && !selectedVariant)) &&
      (needsSiteVisit || quote),
  );

  const handleCartQuantity = (lineId, nextQuantity) => {
    setCartItems((current) =>
      current.map((item) => {
        if (item.id !== lineId) return item;
        const qty = Math.min(10, Math.max(1, Number(nextQuantity) || 1));
        const subtotal = item.unitPrice * qty;
        const taxAmount = Math.round(subtotal * item.taxRate) / 100;
        return { ...item, quantity: qty, taxAmount, totalAmount: item.pricePending ? 0 : subtotal + taxAmount };
      }),
    );
  };

  const handleRemoveCartItem = (lineId) => {
    const removedItem = cartItems.find((line) => line.id === lineId);
    if (!removedItem) return;

    const remainingItems = cartItems.filter((line) => line.id !== lineId);
    setCartItems(remainingItems);
    if (!remainingItems.length && activeStep === 2) {
      setActiveStep(1);
    }
    const groupKey = removedItem.scheduleGroupKey;
    if (remainingItems.some((line) => line.scheduleGroupKey === groupKey)) return;

    setScheduleDetails((current) => ({
      ...current,
      [groupKey]: {
        date: todayIstDate(),
        timeSlotId: "",
        slotKey: "",
        startTime: "",
        endTime: "",
        preferredStartTime: "",
      },
    }));
    setAvailableSlotsByType((current) =>
      Object.fromEntries(Object.entries(current).filter(([key]) => key !== groupKey)),
    );
    setScheduleLoadingByType((current) =>
      Object.fromEntries(Object.entries(current).filter(([key]) => key !== groupKey)),
    );
    setScheduleErrorsByType((current) =>
      Object.fromEntries(Object.entries(current).filter(([key]) => key !== groupKey)),
    );
    setSelectedTechniciansByType((current) =>
      Object.fromEntries(Object.entries(current).filter(([key]) => key !== groupKey)),
    );
  };

  const cartQtyByProduct = cartItems.reduce(
    (map, item) => ({ ...map, [item.productId]: (map[item.productId] || 0) + item.quantity }),
    {},
  );
  const cartPanel = (
    <CartPanel
      items={cartItems}
      totals={orderTotals}
      onQtyChange={handleCartQuantity}
      onRemove={handleRemoveCartItem}
      hidePendingPrice
    />
  );

  return (
    <>
      <BookingShell
        steps={
          hasSiteVisitCartItem
            ? ORDER_STEPS.map((step, index) =>
                index === 2 ? { ...step, label: "Site visit schedule" } : step,
              )
            : ORDER_STEPS
        }
        activeStep={activeStep}
        onStepClick={draftPaymentOrder ? undefined : handleStepClick}
        disabledSteps={draftPaymentOrder ? [0, 1] : activeStep === 2 ? [0] : []}
        onClose={requestClose}
        onChangeCapture={(event) => {
          if (!event.target.closest?.('[role="dialog"]')) setUnsavedChanges(true);
        }}
        title="New order"
        subtitle="Enter customer and delivery details."
        aside={activeStep === 1 ? cartPanel : null}
        total={null}
        backLabel={activeStep === 0 ? "Cancel" : "Back"}
        backDisabled={Boolean(draftPaymentOrder)}
        onBack={activeStep === 0
          ? onCancel || (() => navigate(ROUTES.ORDERS))
          : activeStep === 1
            ? returnToCustomerStep
            : () => setActiveStep(activeStep - 1)}
        nextLabel={activeStep === 0
          ? "Continue to products"
          : activeStep === 1 ? "Schedule & review" : isSubmitting ? "Placing order…" : "Place order"}
        onNext={activeStep === 0 ? handleProceedToStep2 : activeStep === 1 ? () => setActiveStep(2) : handleFinalOrderSubmit}
        nextDisabled={activeStep === 1 ? !cartItems.length : activeStep === 2 ? !canPlaceOrder : false}
        nextLoading={isSubmitting}
        nextIcon={activeStep === 2 && !isSubmitting ? <CheckCircle /> : undefined}
        isFinal={activeStep === 2}
        overlay={
          <>
            <ProductConfigDialog
              open={Boolean(productId)}
              product={selectedProduct}
              quote={quote}
              quoteLoading={false}
              quantity={quantity}
              needsSiteVisit={needsSiteVisit}
              showSiteVisitNotice={showSiteVisitNotice}
              canAdd={canAddToCart}
              onClose={handleCloseConfig}
              onAdd={() => {
                const replacingOtherProducts =
                  needsSiteVisit && cartItems.some((item) => !item.product?.requiresSiteVisit);
                if (!handleAddToCart()) return;
                const showSeparateOrderMessage = replacingOtherProducts && showSiteVisitNotice;
                notify({
                  severity: showSeparateOrderMessage ? "info" : "success",
                  message: showSeparateOrderMessage
                    ? "This item needs a site visit and will be booked separately."
                    : "Added to cart",
                });
              }}
            >
              <ProductConfigurator
                display="chips"
                products={selectableProducts}
                productId={productId}
                variantId={variantId}
                bookingType={bookingType === "PRODUCT" ? "RETAIL" : "SUBSCRIPTION"}
                quantity={quantity}
                onQuantityChange={setQuantity}
                onChange={({ productId: nextId, variantId: nextVariantId, variant: nextVariant, variantLabel }) => {
                  setProductId(nextId);
                  setVariantId(nextVariantId);
                  setSelectedVariant(
                    nextVariant ? { ...nextVariant, displayName: variantLabel || "Standard variant" } : null,
                  );
                }}
                onValidityChange={setProductConfigured}
              />
            </ProductConfigDialog>
            <Dialog
              open={cartDecisionOpen}
              onClose={() => setCartDecisionOpen(false)}
              aria-labelledby="cart-decision-title"
              disablePortal
              sx={{ position: "absolute", inset: 0 }}
              slotProps={{
                backdrop: { sx: { position: "absolute" } },
              }}
            >
              <DialogTitle id="cart-decision-title">Keep this cart?</DialogTitle>
              <DialogContent>
                <Typography color="text.secondary">
                  Do you want to keep the selected products while returning to customer details?
                </Typography>
              </DialogContent>
              <DialogActions sx={{ px: 3, pb: 2 }}>
                <Button onClick={() => setCartDecisionOpen(false)}>
                  Stay on products
                </Button>
                <Button
                  color="error"
                  onClick={discardCartAndReturnToCustomerStep}
                >
                  Discard cart
                </Button>
                <Button
                  variant="contained"
                  onClick={keepCartAndReturnToCustomerStep}
                >
                  Yes, keep cart
                </Button>
              </DialogActions>
            </Dialog>
          </>
        }
      >
        {/* STEP 1: Customer & address */}
        {activeStep === 0 && (
          <CustomerEntryForm
            customerDetails={customerDetails}
            setCustomerDetails={setCustomerDetails}
            addressDetails={addressDetails}
            setAddressDetails={setAddressDetails}
            errors={step1Errors}
            setErrors={setStep1Errors}
            customerSavedAddresses={customerSavedAddresses}
            matchedCustomers={matchedCustomers}
            customerSuggestionAnchor={customerSuggestionAnchor}
            existingCustomers={customers.filter(
              (customer) => idOf(customer) !== customerDetails.customerId,
            )}
            onSelectCustomer={selectExistingCustomer}
            onClearCustomer={handleClearCustomer}
          />
        )}
        {/* STEP 2: Shop-style products & inline cart options */}
        {activeStep === 1 && (
          <Stack spacing={3}>
            <ProductCatalog
              products={selectableProducts}
              cartQtyByProduct={cartQtyByProduct}
              onSelect={handleSelectProduct}
              loading={isLoadingProducts}
              siteVisitProductsDisabled={hasRegularCartItem}
              regularProductsDisabled={hasSiteVisitCartItem}
            />
            <Box sx={{ display: { xs: "block", md: "none" }, p: 2, borderRadius: (t) => `${t.shape.borderRadiusLg}px`, border: 1, borderColor: "divider", bgcolor: "background.paper" }}>
              {cartPanel}
            </Box>
          </Stack>
        )}

        {/* STEP 3: Schedule, review & payment */}
        {activeStep === 2 && (
          <ReviewStep
            customer={customerDetails}
            address={addressDetails}
            items={cartItems}
            scheduleSection={
              <Stack spacing={2}>
                {scheduleGroupTypes.map((key) => {
                  const requiredSkillIds = requiredSkillIdsByType[key] || [];
                  const requiredSkillLabels = requiredSkillIds.map((skillId) => skillsById.get(skillId)).filter(Boolean);
                  const eligibleTechnicians = eligibleTechniciansByType[key] || [];
                  const selectedTechnicianId = selectedTechniciansByType[key] || "";
                  const typeLabel = key === "SITE_VISIT" ? "Site visit" : "Delivery";

                  return (
                    <SchedulePicker
                      key={key}
                      type={key}
                      itemNames={cartItems
                        .filter((item) => item.scheduleGroupKey === key)
                        .map((item) => item.product.productName || item.product.name)}
                      schedule={scheduleDetails[key] || emptySchedule()}
                      slots={availableSlotsByType[key] || []}
                      loading={Boolean(scheduleLoadingByType[key])}
                      error={scheduleErrorsByType[key]}
                      technicianSection={
                        <Box>
                          <LineTextField
                            label={`${typeLabel} technician (optional)`}
                            value={selectedTechnicianId || "__none__"}
                            select
                            renderValue={(value) =>
                              value === "__none__"
                                ? "Leave unassigned"
                                : eligibleTechnicians.find((technician) => idOf(technician) === value)?.name || ""
                            }
                            disabled={techniciansLoading || Boolean(technicianLoadError)}
                            onChange={(event) =>
                              setSelectedTechniciansByType((current) => ({
                                ...current,
                                [key]: event.target.value === "__none__" ? "" : event.target.value,
                              }))
                            }
                            sx={{ mt: 0.5 }}
                          >
                            <MenuItem value="__none__">Leave unassigned</MenuItem>
                            {eligibleTechnicians.map((technician) => {
                              const listedSkills = (technician.skillIds || [])
                                .map(idOf)
                                .map((skillId) => skillsById.get(skillId))
                                .filter(Boolean);
                              const skillSummary = requiredSkillIds.length
                                ? requiredSkillLabels.join(", ") || `${requiredSkillIds.length} required skills`
                                : listedSkills.join(", ");
                              return (
                                <MenuItem key={idOf(technician)} value={idOf(technician)}>
                                  <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between" sx={{ width: "100%" }}>
                                    <Box sx={{ minWidth: 0 }}>
                                      <Typography variant="body2" noWrap>{technician.name}</Typography>
                                      <Typography variant="caption" color="text.secondary" noWrap>{skillSummary}</Typography>
                                    </Box>
                                    <Chip
                                      size="small"
                                      variant="outlined"
                                      color="success"
                                      label={requiredSkillIds.length ? "Qualified" : "Skilled"}
                                    />
                                  </Stack>
                                </MenuItem>
                              );
                            })}
                            {!eligibleTechnicians.length && !techniciansLoading && !technicianLoadError ? (
                              <MenuItem value="__unavailable__" disabled>No eligible technicians available</MenuItem>
                            ) : null}
                          </LineTextField>

                          {techniciansLoading ? (
                            <Loader fullScreen={false} />
                          ) : null}
                          {technicianLoadError ? (
                            <Alert severity="error" variant="outlined" sx={{ mt: 1 }}>
                              {technicianLoadError} You can continue without assigning a technician.
                            </Alert>
                          ) : null}
                          {technicianSkillsError && !technicianLoadError ? (
                            <Alert severity="warning" variant="outlined" sx={{ mt: 1 }}>
                              Skill names could not be loaded; qualification is still checked using skill IDs.
                            </Alert>
                          ) : null}
                          {!techniciansLoading && !technicianLoadError && !eligibleTechnicians.length ? (
                            <Alert severity="warning" variant="outlined" sx={{ mt: 1 }}>
                              {requiredSkillIds.length
                                ? "No active technician matches all required skills."
                                : "No active, available skilled technicians were found."} You can continue without an assignment.
                            </Alert>
                          ) : null}
                        </Box>
                      }
                      onDateChange={(date) =>
                        setScheduleDetails((current) => ({
                          ...current,
                          [key]: { ...current[key], date, timeSlotId: "", slotKey: "", startTime: "", endTime: "", preferredStartTime: "" },
                        }))
                      }
                      onShiftChange={(shift) =>
                        setScheduleDetails((current) => ({
                          ...current,
                          [key]: { ...current[key], shift, timeSlotId: "", slotKey: "", startTime: "", endTime: "", preferredStartTime: "" },
                        }))
                      }
                      onSlotChange={(slot) =>
                        setScheduleDetails((current) => ({
                          ...current,
                          [key]: {
                            ...current[key],
                            timeSlotId: slot.timeSlotId || slot._id,
                            slotKey: slot.slotKey,
                            startTime: slot.startTime,
                            endTime: slot.endTime,
                          },
                        }))
                      }
                    />
                  );
                })}
              </Stack>
            }
            totals={orderTotals}
            paymentMethod={paymentMethod}
            paymentStatus={paymentStatus}
            amountReceived={amountReceived}
            transactionRef={transactionRef}
            partialPaymentSubmitted={Boolean(draftPaymentOrder?._id)}
            partialPaymentSubmitting={isSubmittingPartialPayment}
            partialPaymentError={partialPaymentError}
            discountAmount={discountAmount}
            discountDraft={discountDraft}
            onMethodChange={(method) => {
              if (draftPaymentOrder) return;
              setPaymentMethod(method);
              if (method === "CASH") setTransactionRef("");
            }}
            onStatusChange={(status) => {
              if (draftPaymentOrder) return;
              setPaymentStatus(status);
              if (status === "UNPAID") {
                setAmountReceived("");
                setTransactionRef("");
              } else if (status === "PAID") {
                setAmountReceived(String(payableTotal));
                setTransactionRef("");
              } else if (status === "PARTIAL") {
                setAmountReceived("");
              }
              setPartialPaymentError("");
            }}
            onAmountChange={(value) => {
              if (draftPaymentOrder) return;
              if (paymentStatus === "PARTIAL" && value !== "") {
                const enteredAmount = Number(value);
                const maximumPartialPayment = Math.max(0, (Math.round(payableTotal * 100) - 1) / 100);
                if (Number.isFinite(enteredAmount) && enteredAmount > maximumPartialPayment) {
                  setAmountReceived(maximumPartialPayment.toFixed(2));
                  setPartialPaymentError(
                    `Maximum partial payment is ${formatCurrency(maximumPartialPayment)}.`,
                  );
                  return;
                }
              }
              setAmountReceived(value);
              setPartialPaymentError("");
            }}
            onTransactionRefChange={(value) => {
              if (!draftPaymentOrder) setTransactionRef(value);
            }}
            onDiscountDraftChange={setDiscountDraft}
            onApplyDiscount={applyDiscount}
            onSubmitPartialPayment={handlePartialPaymentSubmit}
            onEditItems={draftPaymentOrder ? undefined : () => setActiveStep(1)}
            onRemoveItem={draftPaymentOrder ? undefined : handleRemoveCartItem}
          />
        )}
      </BookingShell>

      <Dialog
        open={leaveConfirmOpen}
        onClose={() => setLeaveConfirmOpen(false)}
        aria-labelledby="leave-order-booking-title"
      >
        <DialogTitle id="leave-order-booking-title">
          Leave order booking?
        </DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            {draftPaymentOrder
              ? "Your partial payment is saved. You can resume scheduling this draft from the Orders list."
              : "Your order details may be lost if you leave this page."}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setLeaveConfirmOpen(false)}>Stay</Button>
          <Button color="error" variant="contained" onClick={leaveBooking}>
            Leave
          </Button>
        </DialogActions>
      </Dialog>

      {/* PAYMENT & ORDER SUCCESS POPUP MODAL */}
      <Dialog
        open={successDialogOpen}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: "16px",
            p: 2,
            textAlign: "center",
          },
        }}
      >
        <DialogContent sx={{ pt: 3, pb: 2 }}>
          {/* Success Icon */}
          <Box
            sx={{
              width: 72,
              height: 72,
              marginInline: "auto",
              marginBottom: theme.spacing(2.5),
              borderRadius: "50%",
              bgcolor: alpha(theme.palette.primary.main, 0.1),
              display: "grid",
              placeItems: "center",
            }}
          >
            <CheckCircle
              sx={{ fontSize: 44, color: theme.palette.primary.main }}
            />
          </Box>

          <Typography
            variant="h5"
            fontWeight={800}
            color="text.primary"
            sx={{ marginBottom: theme.spacing(2.5) }}
          >
            Order Placed Successfully!
          </Typography>
          {/* Summary Box */}
          <Box
            sx={{
              p: 2.5,
              borderRadius: "10px",
              bgcolor: theme.palette.surface.lane,
              border: `1px solid ${theme.palette.divider}`,
              textAlign: "left",
              marginBottom: theme.spacing(2),
            }}
          >
            <Stack spacing={1.25}>
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography variant="body2" color="text.secondary">
                  Customer
                </Typography>
                <Typography variant="body2" fontWeight={700}>
                  {customerDetails.fullName}
                </Typography>
              </Box>
              <Divider sx={{ my: 1 }} />
              <Stack spacing={1.25}>
                {createdOrders.map((createdOrder) => {
                  const isSiteVisit =
                    createdOrder.requiresSiteVisit ||
                    createdOrder.fulfillmentGroups?.some((group) => group.type === "SITE_VISIT");
                  const schedule = createdOrder.fulfillmentGroups?.[0];
                  const quotePending = isSiteVisit && Number(createdOrder.totalAmount) === 0;
                  return (
                    <Box
                      key={createdOrder._id || createdOrder.orderNumber}
                      sx={{
                        p: 1.25,
                        border: `1px solid ${theme.palette.divider}`,
                        borderRadius: "8px",
                      }}
                    >
                      <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                        <Box>
                          <Typography variant="body2" fontWeight={750}>
                            {isSiteVisit ? "Mosquito Net · Site Visit" : "Product Installation"}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {schedule?.date
                              ? `${new Date(schedule.date).toLocaleDateString("en-IN")} · ${schedule.startTime || "Time pending"}`
                              : "Schedule saved"}
                          </Typography>
                        </Box>
                        <Chip
                          label={createdOrder.orderNumber || "ORD-PENDING"}
                          color="primary"
                          size="small"
                          sx={{ fontWeight: 800, borderRadius: "6px" }}
                        />
                      </Stack>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 0.75 }}>
                        <Chip
                          label={quotePending ? "QUOTE PENDING" : createdOrder.paymentStatus || "PENDING"}
                          color={quotePending ? "warning" : createdOrder.paymentStatus === "PAID" ? "success" : "default"}
                          size="small"
                          variant="outlined"
                          sx={{ fontWeight: 700 }}
                        />
                        <Typography variant="body2" fontWeight={700}>
                          {quotePending ? "Quote Pending" : formatCurrency(createdOrder.totalAmount)}
                        </Typography>
                      </Stack>
                    </Box>
                  );
                })}
              </Stack>
              {!hasSiteVisitOrder ? (
                <>
                  <Divider sx={{ margin: theme.spacing(0.5, 0) }} />
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <Typography variant="subtitle2" fontWeight={800}>
                      Total Amount
                    </Typography>
                    <Typography
                      variant="subtitle1"
                      fontWeight={800}
                      color={theme.palette.primary.main}
                    >
                      {formatCurrency(
                        createdOrders.length
                          ? createdOrders.reduce((sum, createdOrder) => sum + Number(createdOrder.totalAmount || 0), 0)
                          : orderTotals.totalAmount,
                      )}
                    </Typography>
                  </Box>
                </>
              ) : null}
              {!hasSiteVisitOrder && cartItems.some((item) => item.pricePending) ? (
                <Typography variant="caption" color="text.secondary">
                          Site-visit pricing will be set after measurement.
                </Typography>
              ) : null}
            </Stack>
          </Box>
        </DialogContent>

        <DialogActions
          sx={{ p: 2, justifyContent: "center", gap: 1.5, flexWrap: "wrap" }}
        >
          <Button
            variant="outlined"
            startIcon={<RestartAlt />}
            onClick={handleResetForNewOrder}
            sx={{
              borderRadius: "8px",
              fontWeight: 700,
              borderColor: theme.palette.divider,
            }}
          >
            Create Another Order
          </Button>
          <Button
            variant="contained"
            onClick={() => {
              setSuccessDialogOpen(false);
              if (onOrderCompleted) onOrderCompleted(createdOrderData);
              else navigate(ROUTES.ORDERS);
            }}
            sx={{
              borderRadius: "8px",
              px: 3,
              fontWeight: 750,
              bgcolor: theme.palette.primary.main,
              "&:hover": { bgcolor: theme.palette.primary.dark },
            }}
          >
            View Orders List
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default OrderBooking;
