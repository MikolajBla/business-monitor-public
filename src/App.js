import { useState, useEffect, Suspense, lazy } from "react";
import { Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import { supabase } from "./lib/supabase";

import { useRealtimeUpdates } from "./hooks/useRealtimeUpdates";

import Nav from "./components/Nav";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const AddOrderPage = lazy(() => import("./pages/AddOrderPage"));
const ManageOrdersPage = lazy(() => import("./pages/ManageOrdersPage"));
const AddPurchasePage = lazy(() => import("./pages/AddPurchasePage"));
const PurchaseHistoryPage = lazy(() => import("./pages/PurchaseHistoryPage"));
const AddProductPage = lazy(() => import("./pages/AddProductPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));

function App() {
  const [session, setSession] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setIsAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setIsAuthLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  useRealtimeUpdates(!!session);

  if (isAuthLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA]">
        <div className="text-[#6C757D] font-medium text-lg">Autoryzacja...</div>
      </div>
    );
  }

  return (
    <div className="App">
      <Toaster richColors position="bottom-right" />

      {!session ? (
        <LoginPage />
      ) : (
        <>
          <Nav />
          <Suspense
            fallback={
              <div className="p-8 text-center text-gray-500">
                Ładowanie widoku...
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/add-order" element={<AddOrderPage />} />
              <Route path="/orders" element={<ManageOrdersPage />} />
              <Route path="/purchases" element={<AddPurchasePage />} />
              <Route
                path="/purchase-history"
                element={<PurchaseHistoryPage />}
              />
              <Route path="/add-product" element={<AddProductPage />} />
            </Routes>
          </Suspense>
        </>
      )}
    </div>
  );
}

export default App;
