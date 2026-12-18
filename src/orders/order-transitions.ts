import { OrderStatus } from './schemas/order.schema';

// A qué estados puede pasar un pedido desde cada uno.
export const ALLOWED_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> =
  {
    [OrderStatus.Pending]: [OrderStatus.Paid, OrderStatus.Cancelled],
    [OrderStatus.Paid]: [OrderStatus.Shipped, OrderStatus.Cancelled],
    [OrderStatus.Shipped]: [],
    [OrderStatus.Cancelled]: [],
  };
