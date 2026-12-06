"use client";
import { useState, useEffect, useCallback } from "react";
import { authService, masterService, adminService } from "@/services/wmsService";
import { useToast } from "@/hooks/useWms";
import Sidebar from "./layout/Sidebar";
import TopHeader from "./layout/TopHeader";
import { getScreenMeta } from "./layout/screenRegistry";
import ToastContainer from "./common/ToastContainer";

import LoginScreen from "./screens/LoginScreen";
import ExecutiveDashboardScreen from "./screens/ExecutiveDashboardScreen";
import ClientManagementScreen from "./screens/ClientManagementScreen";
import ClientProfileScreen from "./screens/ClientProfileScreen";
import WarehouseManagementScreen from "./screens/WarehouseManagementScreen";
import WarehouseLocationHierarchyScreen from "./screens/WarehouseLocationHierarchyScreen";
import ProductSkuManagementScreen from "./screens/ProductSkuManagementScreen";
import ProductDetailsScreen from "./screens/ProductDetailsScreen";
import InventoryManagementScreen from "./screens/InventoryManagementScreen";
import InventoryLedgerScreen from "./screens/InventoryLedgerScreen";
import StockTransferAdjustmentScreen from "./screens/StockTransferAdjustmentScreen";
import StockAuditCycleCountScreen from "./screens/StockAuditCycleCountScreen";
import InboundGrnManagementScreen from "./screens/InboundGrnManagementScreen";
import GoodsReceivingGrnScreen from "./screens/GoodsReceivingGrnScreen";
import QualityInspectionScreen from "./screens/QualityInspectionScreen";
import PutawayManagementScreen from "./screens/PutawayManagementScreen";
import OutboundOrdersScreen from "./screens/OutboundOrdersScreen";
import OrderDetailsAllocationScreen from "./screens/OrderDetailsAllocationScreen";
import PickingManagementScreen from "./screens/PickingManagementScreen";
import PackingManagementScreen from "./screens/PackingManagementScreen";
import DispatchTransportationScreen from "./screens/DispatchTransportationScreen";
import ReturnsReverseLogisticsScreen from "./screens/ReturnsReverseLogisticsScreen";
import BarcodeLabelManagementScreen from "./screens/BarcodeLabelManagementScreen";
import EmployeeWorkforceManagementScreen from "./screens/EmployeeWorkforceManagementScreen";
import MobileWarehouseScannerScreen from "./screens/MobileWarehouseScannerScreen";
import MobileOperatorAppScreen from "./screens/MobileOperatorAppScreen";
import BillingClientInvoicingScreen from "./screens/BillingClientInvoicingScreen";
import ReportsMisScreen from "./screens/ReportsMisScreen";
import UserRoleManagementScreen from "./screens/UserRoleManagementScreen";
import SecurityAuditLogsScreen from "./screens/SecurityAuditLogsScreen";
import IntegrationsSettingsScreen from "./screens/IntegrationsSettingsScreen";

export default function WMSApp() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeScreen, setActiveScreen] = useState("dashboard");
  const [selectedEntityId, setSelectedEntityId] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [clients, setClients] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [selectedClientId, setSelectedClientId] = useState("ALL");
  const [selectedWarehouseId, setSelectedWarehouseId] = useState("ALL");
  const [globalSearch, setGlobalSearch] = useState("");
  const [alertCount, setAlertCount] = useState(0);

  const { toasts, pushToast, dismissToast } = useToast();

  const loadContext = useCallback(async (loggedUser) => {
    try {
      const [clRes, whRes, dashRes] = await Promise.all([
        masterService.listClients({}).catch(() => ({ data: [] })),
        masterService.listWarehouses({}).catch(() => ({ data: [] })),
        adminService.getDashboard({}).catch(() => ({ data: { criticalAlerts: [] } })),
      ]);

      const clList = clRes?.data || [];
      const whList = whRes?.data || [];
      setClients(clList);
      setWarehouses(whList);
      setAlertCount(dashRes?.data?.criticalAlerts?.length || 0);

      if (loggedUser?.clients?.length === 1) {
        setSelectedClientId(loggedUser.clients[0]._id);
      } else {
        setSelectedClientId("ALL");
      }

      if (loggedUser?.warehouses?.length === 1) {
        setSelectedWarehouseId(loggedUser.warehouses[0]._id);
      } else {
        setSelectedWarehouseId("ALL");
      }
    } catch {
      // Handled per screen
    }
  }, []);

  useEffect(() => {
    authService
      .me()
      .then((res) => {
        setUser(res.user);
        loadContext(res.user);
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => setCheckingAuth(false));
  }, [loadContext]);

  const handleLoginSuccess = (loggedUser) => {
    setUser(loggedUser);
    setActiveScreen("dashboard");
    loadContext(loggedUser);
  };

  const handleLogout = async () => {
    await authService.logout().catch(() => {});
    setUser(null);
    setClients([]);
    setWarehouses([]);
    pushToast("Signed out of WE3 WMS");
  };

  const handleNavigate = (screenId, opts = {}) => {
    setActiveScreen(screenId);
    setSelectedEntityId(opts.selectedId || null);
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-app-bg">
        <div className="flex items-center gap-3 text-primary font-label text-label-lg">
          <span className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <span>Initialising WE3 WMS...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LoginScreen onLoginSuccess={handleLoginSuccess} pushToast={pushToast} />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const meta = getScreenMeta(activeScreen);
  const isAuthorized = !user.allowedModules || user.allowedModules.includes(meta.moduleKey);

  const sharedProps = {
    user,
    clientId: selectedClientId,
    warehouseId: selectedWarehouseId,
    clients,
    warehouses,
    selectedId: selectedEntityId,
    globalSearch,
    onNavigate: handleNavigate,
    pushToast,
    onOpenClientProfile: (id) => handleNavigate("client-profile", { selectedId: id }),
    onOpenProductDetails: (id) => handleNavigate("product-details", { selectedId: id }),
    onOpenOrderDetails: (id) => handleNavigate("order-details", { selectedId: id }),
  };

  const renderScreen = () => {
    if (!isAuthorized) {
      return (
        <div className="bg-surface border border-outline-variant rounded-md p-8 text-center max-w-lg mx-auto mt-10">
          <span className="material-symbols-outlined text-display-lg text-error mb-2">gpp_bad</span>
          <h2 className="font-headline text-headline-md text-primary mb-1">Access Restricted</h2>
          <p className="font-body text-body-md text-on-surface-variant mb-4">
            Role <strong>{user.role}</strong> does not have permission for <strong>{meta.title}</strong>.
          </p>
          <button type="button" onClick={() => handleNavigate("dashboard")} className="px-4 py-2 rounded bg-primary text-on-primary font-label">
            Return to Dashboard
          </button>
        </div>
      );
    }

    switch (activeScreen) {
      case "dashboard":
        return <ExecutiveDashboardScreen {...sharedProps} />;
      case "clients":
        return <ClientManagementScreen {...sharedProps} />;
      case "client-profile":
        return <ClientProfileScreen {...sharedProps} />;
      case "warehouses":
        return <WarehouseManagementScreen {...sharedProps} />;
      case "warehouse-locations":
        return <WarehouseLocationHierarchyScreen {...sharedProps} />;
      case "products":
        return <ProductSkuManagementScreen {...sharedProps} />;
      case "product-details":
        return <ProductDetailsScreen {...sharedProps} />;
      case "inventory":
        return <InventoryManagementScreen {...sharedProps} />;
      case "inventory-ledger":
        return <InventoryLedgerScreen {...sharedProps} />;
      case "stock-transfer":
        return <StockTransferAdjustmentScreen {...sharedProps} />;
      case "stock-audit":
        return <StockAuditCycleCountScreen {...sharedProps} />;
      case "inbound":
        return <InboundGrnManagementScreen {...sharedProps} />;
      case "goods-receiving":
        return <GoodsReceivingGrnScreen {...sharedProps} />;
      case "quality-inspection":
        return <QualityInspectionScreen {...sharedProps} />;
      case "putaway":
        return <PutawayManagementScreen {...sharedProps} />;
      case "orders":
        return <OutboundOrdersScreen {...sharedProps} />;
      case "order-details":
        return <OrderDetailsAllocationScreen {...sharedProps} />;
      case "picking":
        return <PickingManagementScreen {...sharedProps} />;
      case "packing":
        return <PackingManagementScreen {...sharedProps} />;
      case "dispatch":
        return <DispatchTransportationScreen {...sharedProps} />;
      case "returns":
        return <ReturnsReverseLogisticsScreen {...sharedProps} />;
      case "barcodes":
        return <BarcodeLabelManagementScreen {...sharedProps} />;
      case "workforce":
        return <EmployeeWorkforceManagementScreen {...sharedProps} />;
      case "mobile-scanner":
        return <MobileWarehouseScannerScreen {...sharedProps} />;
      case "mobile-operator":
        return <MobileOperatorAppScreen {...sharedProps} />;
      case "billing":
        return <BillingClientInvoicingScreen {...sharedProps} />;
      case "reports":
        return <ReportsMisScreen {...sharedProps} />;
      case "users":
        return <UserRoleManagementScreen {...sharedProps} />;
      case "security-logs":
        return <SecurityAuditLogsScreen {...sharedProps} />;
      case "settings":
        return <IntegrationsSettingsScreen {...sharedProps} />;
      default:
        return <ExecutiveDashboardScreen {...sharedProps} />;
    }
  };

  return (
    <div className="min-h-screen flex bg-app-bg">
      <Sidebar
        activeScreen={activeScreen}
        onNavigate={handleNavigate}
        user={user}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />
      <div className="flex-1 min-w-0 flex flex-col">
        <TopHeader
          activeScreen={activeScreen}
          onNavigate={handleNavigate}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          user={user}
          onLogout={handleLogout}
          clients={clients}
          warehouses={warehouses}
          selectedClientId={selectedClientId}
          onSelectClient={setSelectedClientId}
          selectedWarehouseId={selectedWarehouseId}
          onSelectWarehouse={setSelectedWarehouseId}
          globalSearch={globalSearch}
          onGlobalSearchChange={setGlobalSearch}
          alertCount={alertCount}
        />
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">{renderScreen()}</main>
      </div>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
