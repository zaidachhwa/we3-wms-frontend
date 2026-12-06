import { apiRequest } from "./apiClient";

export const authService = {
  login: (email, password) => apiRequest("/auth/login", { method: "POST", body: { email, password } }),
  logout: () => apiRequest("/auth/logout", { method: "POST" }),
  me: () => apiRequest("/auth/me"),
  demoUsers: () => apiRequest("/auth/demo-users"),
};

export const masterService = {
  listClients: (params) => apiRequest("/clients", { params }),
  exportClientsCsv: (params) => apiRequest("/clients", { params: { ...params, format: "csv" }, raw: true }),
  getClientProfile: (id) => apiRequest(`/clients/${id}`),
  createClient: (body) => apiRequest("/clients", { method: "POST", body }),
  updateClient: (id, body) => apiRequest(`/clients/${id}`, { method: "PATCH", body }),

  listWarehouses: (params) => apiRequest("/warehouses", { params }),
  createWarehouse: (body) => apiRequest("/warehouses", { method: "POST", body }),
  updateWarehouse: (id, body) => apiRequest(`/warehouses/${id}`, { method: "PATCH", body }),

  listLocations: (params) => apiRequest("/locations", { params }),
  createLocation: (body) => apiRequest("/locations", { method: "POST", body }),
  updateLocation: (id, body) => apiRequest(`/locations/${id}`, { method: "PATCH", body }),

  listProducts: (params) => apiRequest("/products", { params }),
  getProductDetails: (id) => apiRequest(`/products/${id}`),
  createProduct: (body) => apiRequest("/products", { method: "POST", body }),
  updateProduct: (id, body) => apiRequest(`/products/${id}`, { method: "PATCH", body }),
  importProducts: (body) => apiRequest("/products/import", { method: "POST", body }),
};

export const inventoryService = {
  listInventory: (params) => apiRequest("/inventory", { params }),
  exportInventoryCsv: (params) => apiRequest("/inventory", { params: { ...params, format: "csv" }, raw: true }),
  listTransactions: (params) => apiRequest("/inventory/transactions", { params }),
  exportTransactionsCsv: (params) => apiRequest("/inventory/transactions", { params: { ...params, format: "csv" }, raw: true }),
  transfer: (body) => apiRequest("/inventory/transfers", { method: "POST", body }),
  adjust: (body) => apiRequest("/inventory/adjustments", { method: "POST", body }),
};

export const inboundService = {
  listAsns: (params) => apiRequest("/asn", { params }),
  createAsn: (body) => apiRequest("/asn", { method: "POST", body }),
  listGrns: (params) => apiRequest("/grn", { params }),
  createGrn: (body) => apiRequest("/grn", { method: "POST", body }),
  listQualityInspections: (params) => apiRequest("/quality-inspections", { params }),
  decideQualityInspection: (id, body) => apiRequest(`/quality-inspections/${id}/decide`, { method: "POST", body }),
  listPutawayTasks: (params) => apiRequest("/putaway", { params }),
  completePutaway: (id, body) => apiRequest(`/putaway/${id}/complete`, { method: "POST", body }),
};

export const outboundService = {
  listOrders: (params) => apiRequest("/orders", { params }),
  getOrderDetails: (id) => apiRequest(`/orders/${id}`),
  createOrder: (body) => apiRequest("/orders", { method: "POST", body }),
  allocateOrder: (id, body) => apiRequest(`/orders/${id}/allocate`, { method: "POST", body }),
  releaseOrder: (id) => apiRequest(`/orders/${id}/release`, { method: "POST" }),
  createPickTask: (id, body) => apiRequest(`/orders/${id}/pick-task`, { method: "POST", body }),
  listPickingTasks: (params) => apiRequest("/picking", { params }),
  completePickTask: (id, body) => apiRequest(`/picking/${id}/complete`, { method: "POST", body }),
  listPackingRecords: (params) => apiRequest("/packing", { params }),
  completePacking: (id, body) => apiRequest(`/packing/${id}/complete`, { method: "POST", body }),
  listShipments: (params) => apiRequest("/dispatch", { params }),
  handoverShipment: (id, body) => apiRequest(`/dispatch/${id}/handover`, { method: "POST", body }),
};

export const operationsService = {
  listReturns: (params) => apiRequest("/returns", { params }),
  createReturn: (body) => apiRequest("/returns", { method: "POST", body }),
  inspectReturn: (id, body) => apiRequest(`/returns/${id}/inspect`, { method: "POST", body }),

  listBarcodes: (params) => apiRequest("/barcodes", { params }),
  lookupBarcode: (code) => apiRequest(`/barcodes/lookup/${encodeURIComponent(code)}`),
  generateBarcodes: (body) => apiRequest("/barcodes/generate", { method: "POST", body }),
  printBarcode: (id, body) => apiRequest(`/barcodes/${id}/print`, { method: "POST", body }),

  listEmployees: (params) => apiRequest("/employees", { params }),
  createEmployee: (body) => apiRequest("/employees", { method: "POST", body }),
  updateEmployee: (id, body) => apiRequest(`/employees/${id}`, { method: "PATCH", body }),
  assignEmployeeTask: (id, body) => apiRequest(`/employees/${id}/assign-task`, { method: "POST", body }),
  approveEmployeeShift: (id) => apiRequest(`/employees/${id}/approve-shift`, { method: "POST" }),

  listStockAudits: (params) => apiRequest("/stock-audits", { params }),
  createStockAudit: (body) => apiRequest("/stock-audits", { method: "POST", body }),
  submitAuditCount: (id, body) => apiRequest(`/stock-audits/${id}/submit-count`, { method: "POST", body }),
  reconcileAudit: (id) => apiRequest(`/stock-audits/${id}/reconcile`, { method: "POST" }),
};

export const adminService = {
  getDashboard: (params) => apiRequest("/reports/dashboard", { params }),
  getMisReport: (type, params) => apiRequest(`/reports/${type}`, { params }),
  exportMisCsv: (type, params) => apiRequest(`/reports/${type}`, { params: { ...params, format: "csv" }, raw: true }),

  listInvoices: (params) => apiRequest("/billing/invoices", { params }),
  generateInvoice: (body) => apiRequest("/billing/invoices/generate", { method: "POST", body }),
  finalizeInvoice: (id) => apiRequest(`/billing/invoices/${id}/finalize`, { method: "POST" }),
  recordPayment: (id, body) => apiRequest(`/billing/invoices/${id}/payment`, { method: "POST", body }),
  listRateCards: (params) => apiRequest("/billing/rate-cards", { params }),
  updateRateCard: (clientId, body) => apiRequest(`/billing/rate-cards/${clientId}`, { method: "PUT", body }),

  listUsers: (params) => apiRequest("/users", { params }),
  createUser: (body) => apiRequest("/users", { method: "POST", body }),
  updateUser: (id, body) => apiRequest(`/users/${id}`, { method: "PATCH", body }),

  listAuditLogs: (params) => apiRequest("/audit-logs", { params }),
  listSettings: () => apiRequest("/settings"),
  updateSetting: (key, body) => apiRequest(`/settings/${key}`, { method: "PUT", body }),
};
