import { useState } from "react";
import { calculateOrderTotal } from "../utils/catalogLogic.js";

export default function OrdersView({
  user,
  users,
  enrichedProducts,
  orders,
  targetClient,
  onChangeTargetClient,
  draftItems,
  onRemoveDraftItem,
  onCancelDraft,
  onConfirmOrder,
  onSelectProductForOrder,
  onDeleteOrder,
  onUpdateOrderDate,
  onDeleteOrderItem,
}) {
  const [catalogQuery, setCatalogQuery] = useState("");
  const [dateDrafts, setDateDrafts] = useState({});
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState(null);
  const [confirmDeleteItemKey, setConfirmDeleteItemKey] = useState(null);

  const isAdmin = user?.role_code === "admin";

  const matchingProducts = enrichedProducts.filter((product) => {
    const query = catalogQuery.trim().toLowerCase();
    if (!query) {
      return true;
    }
    const fullTitle = `${product.manufacturer_name} ${product.name}`.toLowerCase();
    return fullTitle.includes(query);
  });

  const getDateValue = (order) => {
    if (dateDrafts[order.id] !== undefined) {
      return dateDrafts[order.id];
    }
    return order.order_date;
  };

  const handleDateInput = (orderId, value) => {
    setDateDrafts((prev) => ({
      ...prev,
      [orderId]: value,
    }));
  };

  return (
    <div>
      {/* Блок создания нового заказа Менеджером или Администратором */}
      <div
        style={{
          background: "#f8fafc",
          border: "1px solid var(--border)",
          borderRadius: 8,
          padding: 16,
          marginBottom: 22,
        }}
      >
        <h3 style={{ marginTop: 0 }}>Оформление нового заказа</h3>

        <div className="order-filters">
          <div>
            <label htmlFor="order-client-select">
              <strong>Клиент:</strong>
            </label>
            <select
              id="order-client-select"
              className="select"
              style={{ marginTop: 4 }}
              value={targetClient ? targetClient.id : user.id}
              onChange={(event) => {
                const picked = users.find((u) => u.id === Number(event.target.value));
                if (picked) {
                  onChangeTargetClient(picked);
                }
              }}
            >
              {users.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>
                  {candidate.full_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="order-product-search">
              <strong>Поиск товара по каталогу:</strong>
            </label>
            <input
              id="order-product-search"
              className="input"
              style={{ marginTop: 4 }}
              value={catalogQuery}
              onChange={(event) => setCatalogQuery(event.target.value)}
              placeholder="Введите название или производителя..."
            />
          </div>
        </div>

        <div className="table-scroll"><table className="table">
          <thead>
            <tr>
              <th>Модель</th>
              <th>Цена за пару</th>
              <th>Остаток</th>
              <th>Действие</th>
            </tr>
          </thead>
          <tbody>
            {matchingProducts.map((product) => (
              <tr key={product.id}>
                <td>{product.manufacturer_name} | {product.name}</td>
                <td>{product.discountedPrice} ₽</td>
                <td>{product.totalStock} шт.</td>
                <td>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={product.totalStock <= 0}
                    onClick={() => onSelectProductForOrder(product.id)}
                  >
                    Выбрать параметр и кол-во
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>

        {matchingProducts.length === 0 && <p>Товары не найдены.</p>}
        {draftItems.length > 0 && (
          <div style={{ marginTop: 16 }}>
            <strong>
              Позиций в черновике ({(targetClient || user).full_name}): {draftItems.length} шт. на сумму{" "}
              {calculateOrderTotal(draftItems)} ₽
            </strong>
            <div className="inline-actions" style={{ marginTop: 8 }}>
              {draftItems.map((item) => (
                <span
                  key={item.variant_id}
                  style={{
                    background: "#ffffff",
                    border: "1px solid var(--border)",
                    borderRadius: 6,
                    padding: "4px 8px",
                    fontSize: "0.85rem",
                  }}
                >
                  {item.product_name} ({item.size}) × {item.quantity}{" "}
                  <button
                    type="button"
                    className="btn btn-danger"
                    style={{ padding: "2px 6px", marginLeft: 6 }}
                    onClick={() => onRemoveDraftItem(item.variant_id)}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="inline-actions" style={{ marginTop: 10 }}>
              <button type="button" className="btn btn-primary" onClick={onConfirmOrder}>
                Подтвердить и создать заказ
              </button>
              <button type="button" className="btn btn-danger" onClick={onCancelDraft}>
                Очистить черновик
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Список оформленных заказов */}
      <h3 style={{ marginTop: 0 }}>Список заказов ({orders.length})</h3>

      {orders.length === 0 && <p>Заказов пока нет.</p>}

      {orders.map((order) => {
        const totalSum = calculateOrderTotal(order.items);
        const isConfirmingOrderDelete = confirmDeleteOrderId === order.id;

        return (
          <div
            key={order.id}
            style={{
              border: "1px solid var(--border)",
              borderRadius: 8,
              padding: 16,
              marginBottom: 16,
              background: "#ffffff",
            }}
          >
            <div className="order-header">
              <div>
                <strong>Заказ №{order.id}</strong> • Клиент: <strong>{order.client_full_name}</strong>
                <div className="field-hint">
                  Дата заказа: <strong>{order.order_date}</strong> • Итоговая сумма:{" "}
                  <strong>{totalSum} ₽</strong>
                </div>
              </div>

              <div className="inline-actions">
                {/* Редактирование даты заказа доступно ТОЛЬКО Администратору */}
                {isAdmin && (
                  <div className="inline-actions">
                    <input
                      type="date"
                      aria-label={`Дата заказа №${order.id}`}
                      className="input"
                      style={{ width: 160 }}
                      value={getDateValue(order)}
                      onChange={(event) => handleDateInput(order.id, event.target.value)}
                    />
                    <button
                      type="button"
                      className="btn"
                      onClick={() => onUpdateOrderDate(order.id, getDateValue(order))}
                    >
                      Сохранить дату
                    </button>
                  </div>
                )}

                {!isConfirmingOrderDelete ? (
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => setConfirmDeleteOrderId(order.id)}
                  >
                    Удалить заказ
                  </button>
                ) : (
                  <div className="inline-actions">
                    <span style={{ color: "var(--danger)", fontSize: "0.85rem", fontWeight: 600 }}>
                      Удалить заказ целиком?
                    </span>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => {
                        onDeleteOrder(order.id);
                        setConfirmDeleteOrderId(null);
                      }}
                    >
                      Да, удалить
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => setConfirmDeleteOrderId(null)}
                    >
                      Отмена
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="table-scroll"><table className="table">
              <thead>
                <tr>
                  <th>Модель (производитель и наименование)</th>
                  <th>Параметр</th>
                  <th>Количество</th>
                  <th>Цена за ед.</th>
                  <th>Сумма</th>
                  {isAdmin && <th>Управление позицией</th>}
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => {
                  const itemKey = `${order.id}-${item.id}`;
                  const isConfirmingItem = confirmDeleteItemKey === itemKey;

                  return (
                    <tr key={item.id}>
                      <td>{item.manufacturer_name} | {item.product_name}</td>
                      <td>{item.size}</td>
                      <td>{item.quantity}</td>
                      <td>{item.unit_price} ₽</td>
                      <td>{item.unit_price * item.quantity} ₽</td>
                      {isAdmin && (
                        <td>
                          {!isConfirmingItem ? (
                            <button
                              type="button"
                              className="btn btn-danger"
                              onClick={() => setConfirmDeleteItemKey(itemKey)}
                            >
                              Удалить позицию
                            </button>
                          ) : (
                            <div className="inline-actions">
                              <span
                                style={{
                                  color: "var(--danger)",
                                  fontSize: "0.82rem",
                                  fontWeight: 600,
                                }}
                              >
                                Удаление необратимо. Вернуть {item.quantity} шт. на склад?
                                {order.items.length === 1 && " Это последняя позиция. Заказ будет удалён."}
                              </span>
                              <button
                                type="button"
                                className="btn btn-danger"
                                onClick={() => {
                                  onDeleteOrderItem(order.id, item.id);
                                  setConfirmDeleteItemKey(null);
                                }}
                              >
                                Подтвердить
                              </button>
                              <button
                                type="button"
                                className="btn"
                                onClick={() => setConfirmDeleteItemKey(null)}
                              >
                                Отмена
                              </button>
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table></div>
          </div>
        );
      })}
    </div>
  );
}
