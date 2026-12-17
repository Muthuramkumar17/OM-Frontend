/**
 * @file Reports.jsx
 * @description Operational and financial reporting page.
 */
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import PageHeader from "../components/common/PageHeader.jsx";
import StatCard from "../components/common/StatCard.jsx";

export const Reports = () => {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <PageHeader
        title="Operations & Performance Reports"
        subtitle="Operational metrics, delivery turnaround, and technician performance tracking."
      />

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(4, 1fr)" }, gap: 2.5 }}>
        <StatCard title="Total Completed Visits" value="128" />
        <StatCard title="On-time Delivery Rate" value="98.4%" />
        <StatCard title="Avg Duration / Order" value="110 mins" />
        <StatCard title="Customer Satisfaction" value="4.9 / 5" />
      </Box>

      <Paper variant="outlined" sx={{ p: 3 }}>
        <Typography variant="h6" fontWeight={700} sx={{ mb: 1 }}>
          Monthly Operational Summary
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Detailed metrics by technician, product line, and geographical service area. Export options for audit and finance.
        </Typography>
      </Paper>
    </Box>
  );
};

export default Reports;
