/**
 * @file Invoices.jsx
 * @description Dedicated enterprise invoice management page with search, filters, preview, and PDF download.
 */
import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import MenuItem from "@mui/material/MenuItem";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import PrintOutlined from "@mui/icons-material/PrintOutlined";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";
import FilterAltOff from "@mui/icons-material/FilterAltOff";
import RefreshOutlined from "@mui/icons-material/RefreshOutlined";
import Close from "@mui/icons-material/Close";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";

import {
  getOrder,
  getOrderInvoice,
  generateOrderInvoice,
  listInvoices,
  listOrders,
} from "../services/api.js";
import { useNotifier } from "../context/NotifierContext.jsx";
import { formatCurrency } from "../utils/format.js";
import DataTable from "../components/common/DataTable.jsx";
import PageHeader from "../components/common/PageHeader.jsx";
import EmptyState from "../components/common/EmptyState.jsx";
import InvoicePreview from "../components/orders/InvoicePreview.jsx";

const refId = (value) => String(value?._id || value?.id || value || "");

export const Invoices = () => {
  const { notify } = useNotifier();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [productFilter, setProductFilter] = useState("");
  const [customerFilter, setCustomerFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const loadInvoices = async () => {
    setLoading(true);
    try {
      const [ordersResponse, invoicesResponse] = await Promise.all([
        listOrders({ limit: 100 }),
        listInvoices({ limit: 500 }),
      ]);
      const paidOrders = (ordersResponse.data || ordersResponse.items || []).filter(
        (order) => String(order.paymentStatus || "").toUpperCase() === "PAID",
      );
      const invoices = invoicesResponse.data || invoicesResponse.items || [];
      const ordersById = new Map(paidOrders.map((order) => [String(order._id), order]));
      const invoicesByOrderId = new Map(
        invoices.map((invoice) => [String(invoice.orderId?._id || invoice.orderId), invoice]),
      );
      await Promise.all(paidOrders.map(async (order) => {
        if (invoicesByOrderId.has(String(order._id))) return;
        try {
          const generated = await generateOrderInvoice(order._id, order);
          const invoice = generated?.data?.invoice;
          if (invoice?.invoiceNumber) invoicesByOrderId.set(String(order._id), invoice);
        } catch {
          // The backend remains the source of truth and rejects any order that is not paid.
        }
      }));
      const invoiceRows = [...invoicesByOrderId.values()].map((invoice) => {
        const order = ordersById.get(String(invoice.orderId?._id || invoice.orderId));
        return order && invoice.invoiceNumber
          ? { ...order, invoiceNumber: invoice.invoiceNumber, invoice }
          : null;
      });
      setOrders(invoiceRows.filter(Boolean));
    } catch (e) {
      notify(e?.message || "Failed to load invoices.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvoices();
  }, []);

  const customerOptions = [...new Map(
    orders
      .map((order) => {
        const customer = order.customerId || order.customer;
        const id = refId(customer);
        const label = customer?.fullName || "";
        return id && label ? [id, { id, label }] : null;
      })
      .filter(Boolean),
  ).values()].sort((left, right) => left.label.localeCompare(right.label));
  const productOptions = [...new Set(
    orders.flatMap((order) =>
      (order.items || [])
        .map((item) => item.productId?.productName || item.productId?.name || item.productName)
        .filter(Boolean),
    ),
  )].sort((left, right) => left.localeCompare(right));
  const filteredOrders = orders.filter((order) => {
    const isSiteVisitOrder = Boolean(
      order.requiresSiteVisit || order.workflow?.flow === "SITE_VISIT",
    );
    const hasSavedQuote = Boolean(order.workflow?.siteVisitQuote?.approved);
    // Mosquito Net invoices do not exist until the backend confirms a saved
    // quotation. This also hides legacy zero-value invoice rows.
    if (isSiteVisitOrder && !hasSavedQuote) return false;

    const customer = order.customerId || order.customer;
    const customerId = refId(customer);
    const customerName = customer?.fullName || "";
    const customerPhone = customer?.mobile || customer?.phone || "";
    const products = (order.items || [])
      .map((item) => item.productId?.productName || item.productId?.name || item.productName)
      .filter(Boolean);
    const isPaid = String(order.paymentStatus || "").toUpperCase() === "PAID";
    if (!isPaid) return false;

    if (productFilter && !products.includes(productFilter)) return false;
    if (customerFilter && customerId !== customerFilter) return false;

    const createdAt = order.createdAt ? new Date(order.createdAt) : null;
    if (dateFilter) {
      const selectedDate = new Date(`${dateFilter}T00:00:00`);
      const nextDate = new Date(selectedDate);
      nextDate.setDate(nextDate.getDate() + 1);
      if (!createdAt || createdAt < selectedDate || createdAt >= nextDate) return false;
    }

    const term = search.trim().toLowerCase();
    if (!term) return true;
    const invoiceNumber = order.invoiceNumber || "";
    return [
      invoiceNumber,
      order.orderNumber,
      customerName,
      customerPhone,
      ...products,
    ].some((value) => String(value || "").toLowerCase().includes(term));
  });
  const hasActiveFilters = Boolean(
    search || productFilter || customerFilter || dateFilter,
  );
  const clearFilters = () => {
    setSearch("");
    setProductFilter("");
    setCustomerFilter("");
    setDateFilter("");
  };

  const handleOpenPreview = async (order) => {
    if (String(order?.paymentStatus || "").toUpperCase() !== "PAID") {
      notify("Invoice preview is available only for paid orders.", "warning");
      return;
    }
    try {
      const [orderRes, invoiceRes] = await Promise.all([
        getOrder(order._id),
        getOrderInvoice(order._id).catch((err) => ({ __error: err })),
      ]);
      const detailedOrder = orderRes?.data || orderRes;
      let invoice = null;
      if (invoiceRes?.__error) {
        notify(invoiceRes.__error?.message || "Saved invoice unavailable; showing order details.", "warning");
      } else {
        invoice = invoiceRes?.data?.invoice || null;
      }
      setSelectedInvoice({
        order: detailedOrder,
        invoice,
        customer:
          (detailedOrder.customerId && typeof detailedOrder.customerId === "object" ? detailedOrder.customerId : null) ||
          (detailedOrder.customer && typeof detailedOrder.customer === "object" ? detailedOrder.customer : null) || null,
        address:
          (detailedOrder.addressId && typeof detailedOrder.addressId === "object" ? detailedOrder.addressId : null) ||
          (detailedOrder.address && typeof detailedOrder.address === "object" ? detailedOrder.address : null) || null,
        catalog: null,
      });
      setPreviewOpen(true);
    } catch (error) {
      notify(error?.message || "Unable to load invoice preview.", "error");
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const columns = [
    { key: "serial", label: "S.No", render: (_, __, index) => index + 1, width: 80 },
    { key: "invoiceNo", label: "Invoice No.", render: (row) => row.invoiceNumber || "-" },
    { key: "orderNumber", label: "Order Ref", render: (row) => row.orderNumber || "-" },
    { key: "customer", label: "Customer", render: (row) => row.customerId?.fullName || row.customer?.fullName || "-" },
    {
      key: "product",
      label: "Product / Service",
      width: 260,
      align: "left",
      render: (row) => [...new Set((row.items || [])
        .map((item) => item.productId?.productName || item.productId?.name || item.productName)
        .filter(Boolean))].join(", ") || "-",
    },
    { key: "date", label: "Date", width: 140, render: (row) => row.createdAt ? new Date(row.createdAt).toLocaleDateString() : "-" },
    { key: "amount", label: "Amount", render: (row) => formatCurrency(row.totalAmount) },
    { key: "status", label: "Payment Status", render: (row) => {
      const isCancelled = Boolean(
        row.workflow?.isCancelled ||
        ["CANCELLED", "CANCELED"].includes(String(row.status || "").toUpperCase()),
      );
      const status = isCancelled ? "CANCELLED" : row.paymentStatus || "UNPAID";
      return <Chip label={status} size="small" color={!isCancelled && status === "PAID" ? "success" : "warning"} variant="outlined" />;
    } },
  ];

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <PageHeader
        title="Invoice Management"
        subtitle="Preview and download invoices for customer orders."
      />

      <Stack
        direction="row"
        useFlexGap
        flexWrap="wrap"
        alignItems="center"
        gap={1.5}
        sx={{
          "& > .MuiFormControl-root": {
            flex: "1 1 190px",
            minWidth: 180,
          },
        }}
      >
        <TextField
          label="Search"
          size="small"
          placeholder="Invoice, order, customer or phone"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <TextField
          select
          size="small"
          label="Product"
          value={productFilter}
          onChange={(event) => setProductFilter(event.target.value)}
        >
          <MenuItem value="">All products</MenuItem>
          {productOptions.map((product) => (
            <MenuItem key={product} value={product}>{product}</MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label="Customer"
          value={customerFilter}
          onChange={(event) => setCustomerFilter(event.target.value)}
        >
          <MenuItem value="">All customers</MenuItem>
          {customerOptions.map((customer) => (
            <MenuItem key={customer.id} value={customer.id}>{customer.label}</MenuItem>
          ))}
        </TextField>
        <TextField
          size="small"
          type="date"
          label="Date"
          value={dateFilter}
          onChange={(event) => setDateFilter(event.target.value)}
          InputLabelProps={{ shrink: true }}
        />
        {hasActiveFilters ? (
          <Button
            size="small"
            startIcon={<FilterAltOff fontSize="small" />}
            onClick={clearFilters}
            sx={{ textTransform: "none", fontWeight: 700, color: "primary.main", whiteSpace: "nowrap" }}
          >
            Clear filters
          </Button>
        ) : null}
        <Tooltip title="Refresh invoices">
          <span>
            <IconButton
              onClick={loadInvoices}
              disabled={loading}
              size="small"
              aria-label="Refresh invoices"
              sx={{ border: 1, borderColor: "divider", borderRadius: "9px" }}
            >
              <RefreshOutlined fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      </Stack>

      {!loading && !filteredOrders.length ? <EmptyState message="No invoices found." /> : null}
      {loading || filteredOrders.length ? (
        <DataTable
          columns={columns}
          rows={filteredOrders}
          loading={loading}
          actions={[
            {
              id: "preview",
              label: "Preview Invoice",
              tooltip: "Preview invoice",
              icon: <VisibilityOutlined fontSize="small" />,
              onClick: handleOpenPreview,
            },
          ]}
        />
      ) : null}

      {/* Invoice Preview Dialog */}
      <Dialog
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        maxWidth="md"
        fullWidth
        scroll="paper"
        sx={{ "& .MuiDialog-container": { alignItems: "flex-start", py: 2 }, "& .MuiDialog-paper": { width: "min(900px, calc(100% - 32px))", maxWidth: "900px", maxHeight: "calc(100% - 32px)", m: 0 } }}
        PaperProps={{ sx: { p: 1, bgcolor: "background.default", overflow: "hidden" } }}
      >
        <DialogTitle className="invoice-preview-no-print" sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Typography variant="h6" fontWeight={700}>Invoice Preview</Typography>
          <IconButton onClick={() => setPreviewOpen(false)} size="small"><Close /></IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 1, overflow: "auto", display: "block", textAlign: "left" }}>
          {selectedInvoice && (
            <InvoicePreview
              order={selectedInvoice.order}
              invoice={selectedInvoice.invoice}
              customer={selectedInvoice.customer}
              address={selectedInvoice.address}
              catalog={selectedInvoice.catalog}
            />
          )}
        </DialogContent>
        <DialogActions className="invoice-preview-no-print" sx={{ px: 3, py: 1.5 }}>
          <Button variant="contained" startIcon={<PrintOutlined />} onClick={handlePrint}>
          Download
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Invoices;
