"use client";
import { formatMoney } from "@/lib/commerce";
import { useOrders } from "@/services/app/state/orders";
import { parseRing, splitRings } from "@/lib/ring";
import { commerceText } from "@/lib/ui-text";
import { LineThumb } from "@/services/app/_components/line-thumb";
import { RingThumb, useRingViews } from "@/services/app/_components/ring-line";
import { Button } from "@/lib/components/ui/button";
import { Alert } from "@/lib/components/ui/alert";
export { OrderDetailSkeleton } from "./skeleton";
export default function OrderDetail({ orderId }: { orderId: string }) {
  const state = useOrders((s) => ({
    detail: s.detail.load(orderId),
    busy: s.isSaving,
    error: s.error,
    actions: s.actions,
  }));
  const { products } = useRingViews();
  const order = state.detail.data;
  if (state.detail.isError)
    return (
      <Alert tone="destructive">
        주문을 불러오지 못했습니다.
        <Button onClick={() => void state.actions.refresh()}>다시 시도</Button>
      </Alert>
    );
  if (!order)
    return (
      <p role="status" className="shop-loading">
        주문을 불러오는 중…
      </p>
    );
  const { rings, loose } = splitRings(order.items);
  return (
    <main className="shop-section sk-narrow">
      <h1 className="shop-page-title">주문 상세</h1>
      <p>
        {order.number} · {order.createdLabel}
      </p>
      <p className="mt-1 mb-8">
        {order.statusLabel} · {order.paymentLabel} · {order.fulfillmentLabel}
      </p>
      {order.status === "sample" && (
        <p className="mb-4">
          이 브라우저에만 저장한 내역입니다. 실제 주문은 접수하지 않았습니다.
        </p>
      )}
      <ul className="shop-cart-list">
        {rings.map(({ key, lines, quantity, unitPrice }) => {
          const { mark } = parseRing(key);
          return (
            <li key={key}>
              <RingThumb ringKey={key} products={products} />
              <div>
                <h2>맞춤 키링</h2>
                <ul className="sk-ring-lines">
                  {lines.map((line) => (
                    <li key={line.id}>
                      {line.name}
                      {line.optionLabel !== commerceText.defaultOption &&
                        ` ${line.optionLabel}`}
                    </li>
                  ))}
                  {mark && <li>이니셜 각인 {mark}</li>}
                </ul>
                <p>{quantity}개</p>
              </div>
              <strong>{formatMoney(unitPrice * quantity)}</strong>
            </li>
          );
        })}
        {loose.map((item) => (
          <li key={item.id}>
            <LineThumb line={item} products={products} />
            <div>
              <h2>{item.name}</h2>
              <p>
                {item.optionLabel !== commerceText.defaultOption &&
                  `${item.optionLabel} · `}
                {item.quantity}개
              </p>
            </div>
            <strong>{formatMoney(item.unitPrice * item.quantity)}</strong>
          </li>
        ))}
      </ul>
      <dl className="sk-facts my-8">
        <div>
          <dt>상품 금액</dt>
          <dd>{order.subtotalLabel}</dd>
        </div>
        <div>
          <dt>배송비</dt>
          <dd>{order.shippingLabel}</dd>
        </div>
        <div>
          <dt>{order.status === "sample" ? "총 주문 금액" : "총 결제 금액"}</dt>
          <dd>{order.totalLabel}</dd>
        </div>
        <div>
          <dt>배송지</dt>
          <dd>
            {order.address.address} {order.address.detail}
          </dd>
        </div>
        {order.shipment && (
          <div>
            <dt>배송 조회</dt>
            <dd>
              {order.shipment.carrier} {order.shipment.trackingNumber} ·{" "}
              {order.shipment.statusLabel}
            </dd>
          </div>
        )}
      </dl>
      {state.error && <Alert tone="destructive">{state.error}</Alert>}
      {order.paymentStatus === "unpaid" && order.status !== "cancelled" && (
        <Button
          variant="outline"
          disabled={state.busy}
          onClick={() => void state.actions.cancel(order.id)}
        >
          미결제 주문 취소
        </Button>
      )}
    </main>
  );
}
