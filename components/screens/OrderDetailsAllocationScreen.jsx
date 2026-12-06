"use client";
import { useState } from "react";
import { outboundService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import StatusBadge from "@/components/common/StatusBadge";
import DataTable from "@/components/common/DataTable";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";
import { formatDate, formatNumber } from "@/utils/format";

const TABS = ["Order Overview", "Order Items", "Stock Allocation", "Picking", "Packing", "Shipment"];

export default function OrderDetailsAllocationScreen({ selectedId, onNavigate, pushToast }) {
  const [tab, setTab] = useState("Stock Allocation");
  const { data: listRes } = useAsyncData(() => outboundService.listOrders({}), []);
  const orders = listRes?.data || [];
  const targetId = selectedId || orders[0]?._id;

  const { data, loading, error, reload } = useAsyncData(
    () => (targetId ? outboundService.getOrderDetails(targetId) : Promise.resolve(null)),
    [targetId],
    Boolean(targetId)
  );

  const detail = data?.data;
  const order = detail?.order;

  const handleAllocate = async (allowPartial = false) => {
    try {
      await outboundService.allocateOrder(order._id, { allowPartial });
      pushToast?.(`Stock allocated & reserved (FEFO) for ${order.orderNumber}`);
      reload();
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  const handleRelease = async () => {
    try {
      await outboundService.releaseOrder(order._id);
      pushToast?.(`Released reservations for ${order.orderNumber}`);
      reload();
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  const handleGeneratePick = async () => {
    try {
      const res = await outboundService.createPickTask(order._id, { strategy: "Single Order Picking" });
      pushToast?.(`Created Pick Task ${res.data.pickTaskId}`);
      onNavigate("picking");
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  if (!targetId) return <div className="p-6 text-body-md text-on-surface-variant">Select an order from Order Management.</div>;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={order ? `${order.orderNumber} — ${order.customerName}` : "Order Details & Allocation"}
        subtitle={order ? `${order.clientId?.clientCode} - ${order.clientId?.name} • ${order.warehouseId?.name} • ${order.channel}` : "Loading..."}
        actions={
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => onNavigate("orders")} className="px-3 py-2 rounded border border-outline-variant bg-surface font-label text-label-md">
              Back
            </button>
            {order && ["Allocated", "Partially Allocated"].includes(order.status) && (
              <>
                <button type="button" onClick={handleRelease} className="px-3 py-2 rounded border border-error text-error font-label text-label-md">
                  Release Reservation
                </button>
                <button type="button" onClick={handleGeneratePick} className="px-4 py-2 rounded bg-primary text-on-primary font-label text-label-md">
                  Generate Pick Task
                </button>
              </>
            )}
            {order && ["Pending Allocation", "Partially Allocated"].includes(order.status) && (
              <>
                <button type="button" onClick={() => handleAllocate(true)} className="px-3 py-2 rounded border border-primary text-primary font-label text-label-md">
                  Approve Partial Fulfilment
                </button>
                <button type="button" onClick={() => handleAllocate(false)} className="px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg">
                  Allocate & Reserve Stock
                </button>
              </>
            )}
          </div>
        }
      />

      <ErrorBanner message={error} onRetry={reload} />

      <div className="border-b border-outline-variant flex items-center gap-1 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 font-label text-label-md whitespace-nowrap border-b-2 ${
              tab === t ? "border-primary text-primary" : "border-transparent text-text-secondary hover:text-on-surface"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading && <div className="p-6 text-on-surface-variant">Loading order trace...</div>}

      {order && tab === "Order Overview" && (
        <div className="bg-surface border border-outline-variant rounded-md p-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div><div className="text-body-sm text-text-secondary">Order Number</div><div className="font-mono text-primary font-semibold">{order.orderNumber}</div></div>
          <div><div className="text-body-sm text-text-secondary">Status</div><StatusBadge status={order.status} /></div>
          <div><div className="text-body-sm text-text-secondary">Order Date</div><div>{formatDate(order.orderDate)}</div></div>
          <div><div className="text-body-sm text-text-secondary">Req. Dispatch</div><div>{formatDate(order.requestedDispatchDate)}</div></div>
          <div><div className="text-body-sm text-text-secondary">Ordered Qty</div><div className="font-semibold">{formatNumber(order.totalOrderedQty)}</div></div>
          <div><div className="text-body-sm text-text-secondary">Allocated Qty</div><div className="font-semibold text-primary">{formatNumber(order.totalAllocatedQty)}</div></div>
          <div className="col-span-2"><div className="text-body-sm text-text-secondary">Shipping Address</div><div>{order.shippingAddress || order.customerCity || "—"}</div></div>
        </div>
      )}

      {order && (tab === "Order Items" || tab === "Stock Allocation") && (
        <div className="flex flex-col gap-5">
          <DataTable
            rows={order.items || []}
            columns={[
              { key: "sku", label: "Product & SKU", render: (r) => <span><strong className="font-mono text-primary">{r.sku}</strong> — {r.productName}</span> },
              { key: "orderedQty", label: "Ordered Qty", align: "right" },
              { key: "allocatedQty", label: "Reserved Qty", align: "right", render: (r) => <span className="text-primary font-semibold">{r.allocatedQty}</span> },
              { key: "shortage", label: "Shortage Qty", align: "right", render: (r) => <span className="text-error">{Math.max(0, r.orderedQty - r.allocatedQty)}</span> },
              { key: "pickedQty", label: "Picked Qty", align: "right" },
              { key: "packedQty", label: "Packed Qty", align: "right" },
              {
                key: "status",
                label: "Allocation Status",
                render: (r) => <StatusBadge status={r.allocatedQty >= r.orderedQty ? "Allocated" : r.allocatedQty > 0 ? "Partially Allocated" : "Pending Allocation"} />,
              },
            ]}
          />

          <div>
            <h3 className="font-headline text-title-md text-primary mb-2">FEFO Stock Reservations & Eligible Bins</h3>
            <DataTable
              rows={detail.reservations || []}
              emptyMessage="No active stock reservations yet. Click 'Allocate & Reserve Stock' above."
              columns={[
                { key: "reservationId", label: "Reservation ID", render: (r) => <span className="font-mono text-primary">{r.reservationId}</span> },
                { key: "sku", label: "SKU", render: (r) => <span className="font-mono">{r.sku}</span> },
                { key: "locationId", label: "Bin (FEFO)", render: (r) => <span className="font-mono">{r.locationId?.locationCode}</span> },
                { key: "batchNumber", label: "Batch", render: (r) => <span className="font-mono">{r.batchNumber}</span> },
                { key: "reservedQty", label: "Reserved Qty", align: "right" },
                { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
              ]}
            />
          </div>
        </div>
      )}

      {order && tab === "Picking" && (
        <DataTable
          rows={detail.pickingTasks || []}
          emptyMessage="No picking tasks created yet."
          columns={[
            { key: "pickTaskId", label: "Pick Task ID", render: (r) => <span className="font-mono text-primary">{r.pickTaskId}</span> },
            { key: "strategy", label: "Strategy" },
            { key: "assignedPickerName", label: "Assigned Picker" },
            { key: "totalQty", label: "Target Qty", align: "right" },
            { key: "pickedQty", label: "Picked Qty", align: "right" },
            { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      )}

      {order && tab === "Packing" && (
        <DataTable
          rows={detail.packingRecords || []}
          emptyMessage="Packing record will be created automatically once picking completes."
          columns={[
            { key: "packId", label: "Pack ID", render: (r) => <span className="font-mono text-primary">{r.packId}</span> },
            { key: "packingStation", label: "Station" },
            { key: "cartonCount", label: "Cartons", align: "right" },
            { key: "grossWeightKg", label: "Weight (kg)", align: "right" },
            { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      )}

      {order && tab === "Shipment" && (
        <div className="bg-surface border border-outline-variant rounded-md p-5">
          {detail.shipment ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div><div className="text-body-sm text-text-secondary">Shipment ID</div><div className="font-mono text-primary font-semibold">{detail.shipment.shipmentId}</div></div>
              <div><div className="text-body-sm text-text-secondary">Transporter</div><div>{detail.shipment.transporterName}</div></div>
              <div><div className="text-body-sm text-text-secondary">Tracking / AWB</div><div className="font-mono">{detail.shipment.trackingNumber}</div></div>
              <div><div className="text-body-sm text-text-secondary">Status</div><StatusBadge status={detail.shipment.status} /></div>
            </div>
          ) : (
            <p className="text-body-md text-on-surface-variant">Shipment will be generated once packing is sealed.</p>
          )}
        </div>
      )}
    </div>
  );
}
