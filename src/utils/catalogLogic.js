// Проверка наличия заказов по товару за предыдущий календарный месяц (с учётом перехода через январь)
export function hasOrdersInPreviousMonth(productId, orders, today = new Date()) {
  const prevMonthDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const targetYear = prevMonthDate.getFullYear();
  const targetMonth = prevMonthDate.getMonth() + 1;

  return orders.some((order) => {
    const parts = String(order.order_date).split("-");
    if (parts.length !== 3) {
      return false;
    }

    const orderYear = Number(parts[0]);
    const orderMonth = Number(parts[1]);
    const samePrevMonth = orderYear === targetYear && orderMonth === targetMonth;

    if (!samePrevMonth) {
      return false;
    }

    return order.items.some((item) => item.product_id === productId);
  });
}

// Расчёт суммарного остатка, метки «много»/«мало», подсветки <= 3 и скидки 25%
export function enrichProduct(product, categories, orders) {
  const totalStock = product.variants.reduce((sum, variant) => sum + variant.quantity, 0);
  const hasPrevOrders = hasOrdersInPreviousMonth(product.id, orders);
  const discountPercent = hasPrevOrders ? 0 : 25;
  const discountedPrice = Math.round(product.base_price * (1 - discountPercent / 100));
  const category = categories.find((cat) => cat.id === product.category_id);

  return {
    ...product,
    categoryName: category ? category.name : product.category_name || "Без категории",
    totalStock,
    stockLabel: totalStock > 5 ? "много" : "мало",
    isLowStock: totalStock <= 3,
    discountPercent,
    discountedPrice,
  };
}

export function calculateOrderTotal(items) {
  return items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
}
