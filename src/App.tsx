import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import AdminProblems from "./pages/AdminProblems";
import AdminProblemDetail from "./pages/AdminProblemDetail";
import AdminImport from "./pages/AdminImport";
import DiagnosticWizard from "./pages/DiagnosticWizard";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/wizard" element={<DiagnosticWizard />} />
          <Route path="/admin/problems" element={<AdminProblems />} />
          <Route path="/admin/problems/:id" element={<AdminProblemDetail />} />
          <Route path="/admin/import" element={<AdminImport />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
