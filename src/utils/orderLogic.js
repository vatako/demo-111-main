export function canManage(user) {
  return ["manager", "admin"].includes(user?.role_code);
}

function changeStock(products, items, direction) {
  const changes = new Map();
  for (const item of items) {
    if (!Number.isSafeInteger(item.quantity) || item.quantity < 1) {
      throw new Error("Укажите целое положительное количество.");
    }
    const amount = (changes.get(item.variant_id) || 0) + item.quantity;
    changes.set(item.variant_id, amount);
  }

  const result = products.map((product) => ({
    ...product,
    variants: product.variants.map((variant) => {
      if (!changes.has(variant.id)) {
        return variant;
      }
      const quantity = variant.quantity + direction * changes.get(variant.id);
      if (quantity < 0) {
        throw new Error(`На складе осталось ${variant.quantity} пар модели «${product.name}», размер ${variant.size}. Исправьте черновик.`);
      }
      changes.delete(variant.id);
      return { ...variant, quantity };
    }),
  }));
  if (changes.size) {
    throw new Error("Размер больше не представлен в каталоге.");
  }
  return result;
}

export function createOrder(shop, user, client, draft, today = new Date()) {
  if (!user || client?.role_code !== "client" || (!canManage(user) && client.id !== user.id)) {
    throw new Error("Для заказа выберите клиента.");
  }
  if (!draft.length) {
    throw new Error("Добавьте в заказ хотя бы одну позицию.");
  }
  const products = changeStock(shop.products, draft, -1);
  const id = Math.max(shop.nextOrderId || 1, ...shop.orders.map((order) => order.id + 1));
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  const order = {
    id,
    user_id: client.id,
    client_full_name: client.full_name,
    order_date: `${today.getFullYear()}-${month}-${day}`,
    items: draft.map((item, index) => ({ ...item, id: index + 1 })),
  };
  return { ...shop, products, orders: [order, ...shop.orders], nextOrderId: id + 1 };
}

function findOrder(shop, orderId) {
  const order = shop.orders.find((entry) => entry.id === orderId);
  if (!order) {
    throw new Error("Этот заказ уже удалён.");
  }
  return order;
}

export function deleteOrder(shop, user, orderId) {
  if (!canManage(user)) {
    throw new Error("Удаление заказа доступно сотрудникам.");
  }
  const order = findOrder(shop, orderId);
  return {
    ...shop,
    products: changeStock(shop.products, order.items, 1),
    orders: shop.orders.filter((entry) => entry.id !== orderId),
  };
}

export function changeOrderDate(shop, user, orderId, date) {
  if (user?.role_code !== "admin") {
    throw new Error("Изменять дату может только администратор.");
  }
  const parsed = new Date(date + "T00:00:00Z");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsed.getTime()) || !parsed.toISOString().startsWith(date)) {
    throw new Error("Выберите действительную дату заказа.");
  }
  findOrder(shop, orderId);
  return { ...shop, orders: shop.orders.map((order) => order.id === orderId ? { ...order, order_date: date } : order) };
}

export function deleteOrderItem(shop, user, orderId, itemId) {
  if (user?.role_code !== "admin") {
    throw new Error("Удалять отдельные позиции может только администратор.");
  }
  const order = findOrder(shop, orderId);
  const item = order.items.find((entry) => entry.id === itemId);
  if (!item) {
    throw new Error("Эта позиция уже удалена.");
  }
  if (order.items.length === 1) {
    return deleteOrder(shop, user, orderId);
  }
  const items = order.items.filter((entry) => entry.id !== itemId);
  return {
    ...shop,
    products: changeStock(shop.products, [item], 1),
    orders: shop.orders.map((entry) => entry.id === orderId ? { ...entry, items } : entry),
  };
}
