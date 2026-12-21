import { useEffect, useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import GlobalStyles from "@mui/material/GlobalStyles";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";

import jollyLogo from "../../assets/logo/Jollydark.png";
import { getCatalogOptions, getInvoiceConfiguration, resolveApiAssetUrl } from "../../services/api.js";
import { formatCurrency } from "../../utils/format.js";

const getId = (value) => String(value?._id || value?.id || value || "");
const EMPTY_VALUE = "—";

const formatDate = (value) => {
  if (!value) return EMPTY_VALUE;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return EMPTY_VALUE;
  return new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(date);
};

const formatAddress = (address) => {
  if (typeof address === "string") return address;
  if (!address || typeof address !== "object") return "";
  return [address.line1, address.line2, address.doorNo, address.apartmentName, address.buildingName, address.street, address.area || address.locality, address.city, address.state, address.pincode].filter(Boolean).join(", ");
};

const buildLookups = (catalog) => {
  const products = new Map((catalog?.products || []).map((product) => [getId(product), product]));
  const variants = new Map();
  const attributes = new Map();
  const values = new Map();
  Object.values(catalog?.optionsByProduct || {}).forEach((options) => {
    (options.attributes || []).forEach((attribute) => {
      attributes.set(getId(attribute), attribute);
      (attribute.values || []).forEach((value) => values.set(getId(value), value));
    });
    (options.variants || []).forEach((variant) => variants.set(getId(variant), variant));
  });
  return { products, variants, attributes, values };
};

const getVariantLabel = (variant, lookups) => {
  if (!variant || typeof variant !== "object") return "";
  if (variant.variantName || variant.name) return variant.variantName || variant.name;
  return (variant.variantCombination || []).map((entry) => {
    const attribute = entry.attributeId && typeof entry.attributeId === "object" ? entry.attributeId : lookups.attributes.get(getId(entry.attributeId));
    const value = entry.valueId && typeof entry.valueId === "object" ? entry.valueId : lookups.values.get(getId(entry.valueId));
    const valueName = value?.value || value?.name || entry.value;
    if (attribute?.attributeName && valueName) return `${attribute.attributeName}: ${valueName}`;
    return valueName || attribute?.attributeName || "";
  }).filter(Boolean).join(", ");
};

const getInvoiceLines = (order, invoice, items, lookups) => {
  const sourceItems = invoice?.invoiceItems?.length ? invoice.invoiceItems : items?.length ? items : order?.items || [];
  return sourceItems.map((item, index) => {
    const productRef = item.productId || item.product;
    const product = productRef && typeof productRef === "object" ? productRef.productName || productRef.name ? productRef : lookups.products.get(getId(productRef)) || productRef : lookups.products.get(getId(productRef));
    const variantRef = item.variantId || item.variant;
    const variant = variantRef && typeof variantRef === "object" ? variantRef.variantCombination || variantRef.variantName || variantRef.name ? variantRef : lookups.variants.get(getId(variantRef)) || variantRef : lookups.variants.get(getId(variantRef));
    const quantity = Number(item.quantity || 1);
    const unitPrice = Number(item.unitPrice ?? item.price ?? 0);
    const lineTotal = Number(item.lineTotal ?? item.totalPrice ?? item.totalAmount ?? unitPrice * quantity);
    const taxAmount = Number(item.taxAmount ?? Math.max(0, lineTotal - unitPrice * quantity));
    const taxableAmount = Number(item.taxableAmount ?? Math.max(0, lineTotal - taxAmount));
    return {
      key: item._id || item.id || index,
      description: item.description || item.title || item.productName || product?.productName || product?.name || "Product / service",
      hsnSac: item.hsnSac || item.hsnCode || item.sacCode || product?.hsnSac || product?.hsnCode || product?.sacCode || "",
      variant: item.variantDescription || item.variantLabel || getVariantLabel(variant, lookups),
      quantity,
      unitPrice,
      taxableAmount,
      taxAmount,
      cgstRate: Number(item.cgstRate ?? variant?.cgstRate ?? product?.cgstRate ?? 0),
      sgstRate: Number(item.sgstRate ?? variant?.sgstRate ?? product?.sgstRate ?? 0),
      cgstAmount: item.cgstAmount,
      sgstAmount: item.sgstAmount,
      amount: taxableAmount,
    };
  });
};

const roundMoney = (value) => Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;

const getTaxSplit = (line) => {
  if (line.cgstAmount !== undefined && line.sgstAmount !== undefined) {
    return { cgst: roundMoney(line.cgstAmount), sgst: roundMoney(line.sgstAmount) };
  }
  const totalRate = line.cgstRate + line.sgstRate;
  if (!totalRate || !line.taxAmount) return { cgst: 0, sgst: 0 };
  const cgst = roundMoney(line.taxAmount * (line.cgstRate / totalRate));
  return { cgst, sgst: roundMoney(line.taxAmount - cgst) };
};

const numberWords = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const tensWords = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const underThousandToWords = (value) => {
  if (value < 20) return numberWords[value];
  if (value < 100) return `${tensWords[Math.floor(value / 10)]}${value % 10 ? ` ${numberWords[value % 10]}` : ""}`;
  return `${numberWords[Math.floor(value / 100)]} hundred${value % 100 ? ` ${underThousandToWords(value % 100)}` : ""}`;
};
const indianNumberToWords = (value) => {
  const number = Math.max(0, Math.floor(Number(value) || 0));
  if (number < 1000) return underThousandToWords(number);
  const parts = [];
  const crore = Math.floor(number / 10000000);
  const lakh = Math.floor((number % 10000000) / 100000);
  const thousand = Math.floor((number % 100000) / 1000);
  const remainder = number % 1000;
  if (crore) parts.push(`${indianNumberToWords(crore)} crore`);
  if (lakh) parts.push(`${underThousandToWords(lakh)} lakh`);
  if (thousand) parts.push(`${underThousandToWords(thousand)} thousand`);
  if (remainder) parts.push(underThousandToWords(remainder));
  return parts.join(" ");
};
const amountInWords = (value) => {
  const amount = Math.max(0, Number(value) || 0);
  const rupees = Math.floor(amount);
  const paise = Math.round((amount - rupees) * 100);
  return `Rupees ${indianNumberToWords(rupees)}${paise ? ` and ${underThousandToWords(paise)} paise` : ""} only`;
};

const InvoicePreview = ({ order = {}, invoice = null, items = [], customer = null, address = null, catalog = null }) => {
  const [configuration, setConfiguration] = useState(null);
  const [catalogData, setCatalogData] = useState(catalog);
  const lookups = useMemo(() => buildLookups(catalogData), [catalogData]);
  const lines = useMemo(() => getInvoiceLines(order, invoice, items, lookups), [order, invoice, items, lookups]);

  useEffect(() => {
    let active = true;
    const catalogRequest = catalog ? Promise.resolve(null) : getCatalogOptions();
    Promise.all([getInvoiceConfiguration(), catalogRequest]).then(([configurationResponse, catalogResponse]) => {
      if (!active) return;
      setConfiguration(configurationResponse?.data || configurationResponse || null);
      if (catalogResponse) setCatalogData(catalogResponse?.data || catalogResponse || null);
    }).catch(() => {
      if (active) setConfiguration(null);
    });
    return () => { active = false; };
  }, [catalog]);

  const subtotal = Number(invoice?.taxableAmount ?? invoice?.subtotal ?? order.subtotal ?? lines.reduce((sum, line) => sum + line.taxableAmount, 0));
  const discount = Number(
    invoice?.discountAmount ??
      invoice?.discount ??
      order.discountAmount ??
      order.discount ??
      0,
  );
  const roundOff = Number(invoice?.roundOff ?? order.roundOffAmount ?? 0);
  const taxSummary = lines.reduce((summary, line) => {
    const split = getTaxSplit(line);
    return { cgst: summary.cgst + split.cgst, sgst: summary.sgst + split.sgst };
  }, { cgst: 0, sgst: 0 });
  const lineTaxAmount = roundMoney(taxSummary.cgst + taxSummary.sgst);
  const storedTaxAmount = Number(invoice?.taxAmount ?? order.taxAmount ?? 0);
  const taxAmount = lineTaxAmount || storedTaxAmount;
  const rateAmount = roundMoney(Math.max(0, subtotal - discount));
  const calculatedTotal = roundMoney(rateAmount + taxAmount + roundOff);
  const total = lines.length ? calculatedTotal : Number(invoice?.totalAmount ?? order.totalAmount ?? calculatedTotal);
  const amountPaid = Number(invoice?.amountPaid ?? order.amountReceived ?? order.paidAmount ?? 0);
  const balanceDue = Number(invoice?.balanceDue ?? Math.max(0, total - amountPaid));
  const resolvedCustomer = customer || (order.customer && typeof order.customer === "object" ? order.customer : null);
  const resolvedAddress = address || invoice?.billingAddressSnapshot || order.address || order.serviceAddress || null;
  const invoiceNumber = invoice?.invoiceNumber || order.invoiceNumber || (order.orderNumber ? `INV-${order.orderNumber.replace(/^ORD-/, "")}` : "Invoice");
  const invoiceDate = invoice?.issuedAt || invoice?.issueDate || invoice?.createdAt || order.createdAt;
  const paymentStatus = invoice?.status || order.paymentStatus || "";
  const companyAddress = formatAddress(configuration?.companyAddress);
  const contact = configuration?.contactInformation || {};
  const bank = configuration?.bankDetails || {};
  const display = configuration?.displaySettings || {};
  const companyPhones = [configuration?.companyPhone, configuration?.alternatePhone, contact.phone].filter(Boolean);
  const companyEmail = configuration?.email || contact.email;
  const companyWebsite = configuration?.website || contact.website;
  const logoSrc = configuration?.logo ? resolveApiAssetUrl(configuration.logo) : jollyLogo;
  const signatureSrc = configuration?.signatureImage || configuration?.signature ? resolveApiAssetUrl(configuration.signatureImage || configuration.signature) : "";

  return (
    <>
      <GlobalStyles styles={{ "@media print": { "@page": { size: "A4 portrait", margin: "8mm" }, "body *": { visibility: "hidden !important" }, "#invoice-print-area, #invoice-print-area *": { visibility: "visible !important" }, "#invoice-print-area": { position: "fixed !important", inset: "0 !important", width: "100% !important", maxWidth: "none !important", margin: "0 !important", padding: "0 !important", border: "0 !important", boxShadow: "none !important", overflow: "visible !important", zIndex: "999999 !important" }, ".invoice-preview-no-print, .MuiBackdrop-root": { display: "none !important" }, ".MuiDialog-root": { position: "static !important" }, ".MuiDialog-container": { display: "block !important", height: "auto !important" }, ".MuiDialog-paper": { maxWidth: "none !important", maxHeight: "none !important", margin: "0 !important", overflow: "visible !important", boxShadow: "none !important" } } }} />
      <Box id="invoice-print-area" sx={{ display: "block", boxSizing: "border-box", width: "100%", maxWidth: 794, minWidth: 0, minHeight: 1122, mx: "auto", p: { xs: 2, sm: 4 }, bgcolor: "#fff", color: "#000", border: "1px solid #000", fontFamily: "Arial, sans-serif", fontSize: "10px", lineHeight: 1.25, overflow: "hidden", "& > *": { boxSizing: "border-box" }, "& .MuiTypography-root": { color: "#000" }, "& .invoice-table": { display: "table", width: "100% !important", minWidth: "100%", maxWidth: "100%", borderCollapse: "collapse", tableLayout: "fixed", color: "#000", fontSize: "9px", "& th, & td": { border: "1px solid #000", p: "4px 3px", verticalAlign: "top", color: "#000", overflowWrap: "break-word" }, "& th": { textAlign: "center", fontWeight: 700, backgroundColor: "#fff", color: "#000", fontSize: "8px", lineHeight: 1.15, whiteSpace: "normal" } }, "@media print": { width: "100%", minWidth: 0, maxWidth: "none", minHeight: 0, p: 0, border: 0, overflow: "visible", boxShadow: "none" } }}>
        <Box sx={{ display: "grid", gridTemplateColumns: "200px 1fr 190px", alignItems: "start", mb: 1 }}>
          <Box component="img" src={logoSrc} alt="Jollyhome" sx={{ width: 180, height: 76, objectFit: "contain", objectPosition: "left top" }} />
          <Box />
          <Box sx={{ textAlign: "right" }}><b>Invoice No. &nbsp;{invoiceNumber}</b><br />Ref. No.<br /><b>Dated &nbsp;{formatDate(invoiceDate)}</b></Box>
        </Box>
        <Box sx={{ textAlign: "center", mb: 1.5 }}>
          {configuration?.companyName ? <Typography sx={{ fontSize: "12px", fontWeight: 700 }}>{configuration.companyName}</Typography> : null}
          {companyAddress ? <Typography sx={{ fontSize: "10px", fontWeight: 700 }}>{companyAddress}</Typography> : null}
          {configuration?.gstin ? <Typography sx={{ fontWeight: 700 }}>GSTIN/UIN: {configuration.gstin}</Typography> : null}
          {configuration?.stateName || configuration?.stateCode ? <Typography sx={{ fontWeight: 700 }}>State Name : {configuration.stateName || EMPTY_VALUE}{configuration.stateCode ? `, Code : ${configuration.stateCode}` : ""}</Typography> : null}
          <Typography sx={{ fontSize: "14px", fontWeight: 700, mt: 0.75 }}>Tax Invoice</Typography>
        </Box>
        <Box sx={{ textAlign: "center", mb: 1.5 }}><b>Party : &nbsp;{resolvedCustomer?.fullName || EMPTY_VALUE}</b><br />{formatAddress(resolvedAddress) || EMPTY_VALUE}<br />State Name &nbsp;&nbsp;: {configuration?.stateName || EMPTY_VALUE}{configuration?.stateCode ? `, Code : ${configuration.stateCode}` : ""}<br />Contact : &nbsp;{resolvedCustomer?.mobile || resolvedCustomer?.phone || EMPTY_VALUE}</Box>
        <Box sx={{ display: "block", width: "100%", overflow: "hidden" }}><Table className="invoice-table" style={{ width: "100%", minWidth: "100%", tableLayout: "fixed" }} sx={{ width: "100% !important", minWidth: "100%", mb: 0 }}><TableHead><TableRow><TableCell sx={{ width: "5%" }}>SL<br />NO.</TableCell><TableCell sx={{ width: "25%" }}>DESCRIPTION<br />OF GOODS</TableCell><TableCell sx={{ width: "13%" }}>HSN/SAC</TableCell><TableCell sx={{ width: "12%" }}>QUANTITY</TableCell><TableCell sx={{ width: "14%" }}>RATE</TableCell><TableCell sx={{ width: "6%" }}>PER</TableCell><TableCell sx={{ width: "10%" }}>DISC. %</TableCell><TableCell sx={{ width: "15%" }}>AMOUNT</TableCell></TableRow></TableHead>
          <TableBody>{lines.length ? lines.map((line, index) => { const split = getTaxSplit(line); return <TableRow key={line.key} sx={{ height: 350 }}><TableCell sx={{ textAlign: "center" }}>{index + 1}</TableCell><TableCell><Box sx={{ minHeight: 96 }}><b>{line.description}</b>{line.variant ? <><br />{line.variant}</> : null}</Box><Box sx={{ textAlign: "right", fontWeight: 700 }}>CGST<br />SGST{roundOff !== 0 ? <><br />ROUND OFF</> : null}</Box></TableCell><TableCell>{line.hsnSac || EMPTY_VALUE}</TableCell><TableCell sx={{ textAlign: "right", fontWeight: 700 }}>{line.quantity}</TableCell><TableCell sx={{ textAlign: "right", whiteSpace: "nowrap" }}><Box sx={{ minHeight: 96, fontWeight: 700 }}>{formatCurrency(line.unitPrice)}</Box><Box sx={{ fontWeight: 700 }}>{line.cgstRate || 0}<br />{line.sgstRate || 0}{roundOff !== 0 ? <><br />{EMPTY_VALUE}</> : null}</Box></TableCell><TableCell><Box sx={{ minHeight: 96 }}>unit</Box><Box sx={{ fontWeight: 700 }}>%<br />%{roundOff !== 0 ? <><br />{EMPTY_VALUE}</> : null}</Box></TableCell>                                                            <TableCell sx={{ textAlign: "center", fontWeight: 700, whiteSpace: "nowrap", fontFamily: "Arial, sans-serif", fontSize: "10px" }}><Box sx={{ minHeight: 96, pt: "96px" }}>{index === 0 && discount > 0 ? formatCurrency(discount) : null}</Box></TableCell><TableCell sx={{ textAlign: "right", fontWeight: 700, whiteSpace: "nowrap" }}><Box sx={{ minHeight: 96 }}>{formatCurrency(line.amount)}</Box><Box sx={{ fontWeight: 700 }}>{formatCurrency(split.cgst)}<br />{formatCurrency(split.sgst)}{roundOff !== 0 ? <><br />{formatCurrency(roundOff)}</> : null}</Box></TableCell></TableRow>; }) : <TableRow sx={{ height: 350 }}><TableCell colSpan={8}>Product details are not available.</TableCell></TableRow>}<TableRow><TableCell colSpan={3} /><TableCell sx={{ textAlign: "right", fontWeight: 700 }}>{lines.reduce((sum, line) => sum + line.quantity, 0)}</TableCell><TableCell colSpan={3} sx={{ textAlign: "right", fontWeight: 700 }}>TOTAL</TableCell><TableCell sx={{ textAlign: "right", fontWeight: 700 }}>{formatCurrency(total)}</TableCell></TableRow></TableBody></Table></Box>
        <Box sx={{ mt: 1, mb: 1.5, color: "#000", pageBreakInside: "avoid" }}><Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}><Typography sx={{ fontWeight: 700, color: "#000" }}>Amount Chargeable (in words)</Typography><Typography sx={{ color: "#000" }}>E. &amp; O.E</Typography></Box><Typography sx={{ fontWeight: 700, color: "#000", textTransform: "capitalize" }}>{amountInWords(total)}</Typography></Box>
        {discount > 0 ? (
          <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 1.5 }}>
            <Box sx={{ minWidth: 220 }}>
              <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}>
                <b>Discount amount</b>
                <b>{formatCurrency(discount)}</b>
              </Box>
            </Box>
          </Box>
        ) : null}
        {display.showTaxBreakup !== false ? <Table className="invoice-table" style={{ width: "100%", minWidth: "100%", tableLayout: "fixed" }} sx={{ width: "100% !important", minWidth: "100%", mb: 1.5 }}><TableHead><TableRow><TableCell rowSpan={2}>HSN/SAC</TableCell><TableCell rowSpan={2}>Taxable<br />Value</TableCell><TableCell colSpan={2}>CGST</TableCell><TableCell colSpan={2}>SGST/UTGST</TableCell><TableCell>Total</TableCell></TableRow><TableRow><TableCell>Rate</TableCell><TableCell>Amount</TableCell><TableCell>Rate</TableCell><TableCell>Amount</TableCell><TableCell>Tax Amount</TableCell></TableRow></TableHead><TableBody>{lines.map((line) => { const split = getTaxSplit(line); return <TableRow key={`tax-${line.key}`}><TableCell>{line.hsnSac || EMPTY_VALUE}</TableCell><TableCell sx={{ textAlign: "right" }}>{formatCurrency(line.taxableAmount)}</TableCell><TableCell sx={{ textAlign: "right" }}>{line.cgstRate}%</TableCell><TableCell sx={{ textAlign: "right" }}>{formatCurrency(split.cgst)}</TableCell><TableCell sx={{ textAlign: "right" }}>{line.sgstRate}%</TableCell><TableCell sx={{ textAlign: "right" }}>{formatCurrency(split.sgst)}</TableCell><TableCell sx={{ textAlign: "right" }}>{formatCurrency(line.taxAmount)}</TableCell></TableRow>; })}<TableRow><TableCell sx={{ textAlign: "right", fontWeight: 700 }}>Total</TableCell><TableCell sx={{ textAlign: "right", fontWeight: 700 }}>{formatCurrency(subtotal)}</TableCell><TableCell /><TableCell sx={{ textAlign: "right", fontWeight: 700 }}>{formatCurrency(taxSummary.cgst)}</TableCell><TableCell /><TableCell sx={{ textAlign: "right", fontWeight: 700 }}>{formatCurrency(taxSummary.sgst)}</TableCell><TableCell sx={{ textAlign: "right", fontWeight: 700 }}>{formatCurrency(taxAmount)}</TableCell></TableRow></TableBody></Table> : null}
        <Box sx={{ mb: 1.5 }}><b>Tax Amount (in words) : </b>{amountInWords(taxAmount)}</Box>
        {display.showBankDetails !== false && (configuration?.bankName || configuration?.accountNumber || configuration?.ifscCode || bank.bankName || bank.accountNumber || bank.ifscCode || bank.ifsc) ? <Box sx={{ mt: 3 }}><Typography sx={{ fontSize: "0.75rem", fontWeight: 800, letterSpacing: "0.05em", color: "#52615d", mb: 0.5 }}>BANK DETAILS</Typography><Typography variant="body2">{[configuration?.bankName || bank.bankName, configuration?.accountHolderName || bank.accountHolderName || bank.accountName, configuration?.accountNumber || bank.accountNumber, configuration?.ifscCode || bank.ifscCode || bank.ifsc, configuration?.branch || bank.branch, configuration?.upiId || bank.upiId].filter(Boolean).join("  |  ")}</Typography></Box> : null}
        <Box sx={{ width: "100%", mt: 2, display: "grid", gridTemplateColumns: "minmax(0, 1fr) 220px", gap: 2, alignItems: "end" }}><Box sx={{ minWidth: 0, overflowWrap: "break-word" }}><b>Declaration</b><br />{configuration?.declarationText || "We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct."}</Box><Box sx={{ textAlign: "center", fontWeight: 700 }}>{configuration?.companyName ? `for ${configuration.companyName}` : ""}<br /><Box sx={{ height: 35 }} />Authorised Signatory</Box></Box>
        {configuration?.footerText ? <><Divider sx={{ mt: 3, mb: 1.25, borderColor: "#d6e0dc" }} /><Typography variant="caption" sx={{ display: "block", textAlign: "center", color: "#52615d" }}>{configuration.footerText}</Typography></> : null}
      </Box>
    </>
  );
};

export default InvoicePreview;
