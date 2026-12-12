import { useState } from "react";
import ProductImage from "./ProductImage.jsx";
import { calculateOrderTotal } from "../utils/catalogLogic.js";

export default function ProductDetailView({
  product,
  user,
  users,
  targetClient,
  onChangeTargetClient,
  draftItems,
  onAddToDraft,
  onRemoveDraftItem,
  onCancelDraft,
  onConfirmOrder,
  onGoLogin,
}) {
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [quantity, setQuantity] = useState("1");
  const [fieldError, setFieldError] = useState("");

  // Считаем доступный остаток каждого варианта за вычетом уже лежащих в черновике позиций
  const getAvailableQty = (variant) => {
    const inDraft = draftItems
      .filter((item) => item.variant_id === variant.id)
      .reduce((sum, item) => sum + item.quantity, 0);
    return Math.max(0, variant.quantity - inDraft);
  };

  if (!product) {
    return <p>Товар не найден в каталоге.</p>;
  }

  const available = product.variants.filter((variant) => getAvailableQty(variant) > 0);
  const selectedVariant = available.find((variant) => variant.id === selectedVariantId) ?? available[0];
  const availableForSelected = selectedVariant ? getAvailableQty(selectedVariant) : 0;

  const handleSelectVariant = (variant) => {
    setSelectedVariantId(variant.id);
    setQuantity("1");
    setFieldError("");
  };

  const handleQuantityChange = (event) => {
    const raw = event.target.value;

    if (!/^\d*$/.test(raw)) {
      setFieldError("Введите целое положительное число (буквы и спецсимволы запрещены).");
      return;
    }

    if (raw !== "" && Number(raw) <= 0) {
      setFieldError("Количество должно быть больше нуля.");
      return;
    }

    if (selectedVariant && raw !== "" && Number(raw) > availableForSelected) {
      setFieldError(`Доступно не более ${availableForSelected} шт. для выбранного варианта.`);
      return;
    }

    setFieldError("");
    setQuantity(raw);
  };

  const handleAddClick = () => {
    if (!selectedVariant) {
      setFieldError("Выберите доступный размер / параметр.");
      return;
    }

    if (quantity.trim() === "" || !/^\d+$/.test(quantity)) {
      setFieldError("Укажите корректное целое количество.");
      return;
    }

    const numericQty = Number(quantity);
    if (numericQty <= 0) {
      setFieldError("Количество должно быть не меньше 1.");
      return;
    }

    if (numericQty > availableForSelected) {
      setFieldError(`Недостаточно остатка на складе (доступно: ${availableForSelected} шт.).`);
      return;
    }

    onAddToDraft({
      variant_id: selectedVariant.id,
      product_id: product.id,
      product_name: product.name,
      manufacturer_name: product.manufacturer_name,
      size: selectedVariant.size,
      quantity: numericQty,
      unit_price: product.discountedPrice,
    });

    setQuantity("1");
    setFieldError("");
  };

  const canSelectClient =
    user !== null && (user.role_code === "manager" || user.role_code === "admin");

  return (
    <div>
      <div className="detail-grid">
        <div>
          <ProductImage className="detail-image" product={product} />
        </div>

        <div>
          <h2 style={{ marginTop: 0 }}>
            {product.manufacturer_name} | {product.name}
          </h2>

          <div className="product-meta" style={{ marginBottom: 14 }}>
            <span><strong>Категория:</strong> {product.categoryName}</span>
            <span><strong>Описание:</strong> {product.description}</span>
            <span><strong>Состав:</strong> {product.composition}</span>
            <span>
              <strong>Суммарный остаток:</strong> {product.totalStock} шт. ({product.stockLabel})
            </span>
          </div>

          <div style={{ marginBottom: 16 }}>
            {product.discountPercent > 0 && (
              <span className="price-old" style={{ marginRight: 10 }}>
                {product.base_price} ₽
              </span>
            )}
            <span className="price-current">{product.discountedPrice} ₽</span>
            {product.discountPercent > 0 && (
              <span className="discount-badge" style={{ marginLeft: 10 }}>
                Скидка −25%
              </span>
            )}
          </div>

          <div>
            <strong>{user ? "Выберите размер" : "Размеры в наличии"}</strong>
            <div className="size-buttons">
              {product.variants.map((variant) => {
                const rest = getAvailableQty(variant);
                const isSelected = selectedVariant && selectedVariant.id === variant.id;
                const btnClass = isSelected ? "size-btn active" : "size-btn";

                return (
                  <button
                    key={variant.id}
                    type="button"
                    className={btnClass}
                    disabled={rest <= 0}
                    aria-pressed={Boolean(isSelected)}
                    onClick={() => handleSelectVariant(variant)}
                  >
                    {variant.size} ({rest} шт.)
                  </button>
                );
              })}
            </div>
          </div>

          {!user ? (
            <div className="notice notice-info" style={{ marginTop: 14 }}>
              <div className="notice-body">
                <span>Для оформления заказа необходимо войти в систему.</span>
              </div>
              <button type="button" className="btn btn-primary" onClick={onGoLogin}>
                Войти
              </button>
            </div>
          ) : (
            <div style={{ marginTop: 12 }}>
              {canSelectClient && (
                <div style={{ marginBottom: 12 }}>
                  <label htmlFor="client-select">
                    <strong>Клиент для оформления заказа:</strong>
                  </label>
                  <select
                    id="client-select"
                    className="select"
                    style={{ marginTop: 6 }}
                    value={targetClient ? targetClient.id : user.id}
                    onChange={(event) => {
                      const picked = users.find(
                        (u) => u.id === Number(event.target.value)
                      );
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
              )}

              <label htmlFor="qty-input">
                <strong>Количество пар</strong>
              </label>
              <div className="inline-actions" style={{ marginTop: 6 }}>
                <input
                  id="qty-input"
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={fieldError ? "qty-error" : undefined}
                  type="text"
                  inputMode="numeric"
                  className="input"
                  style={{ maxWidth: 160 }}
                  value={quantity}
                  onChange={handleQuantityChange}
                  disabled={!selectedVariant || availableForSelected <= 0}
                />
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!selectedVariant || availableForSelected <= 0 || Boolean(fieldError) || !quantity}
                  onClick={handleAddClick}
                >
                  Добавить в черновик заказа
                </button>
              </div>

              {selectedVariant && (
                <div className="field-hint">
                  Выбран параметр «{selectedVariant.size}», доступно к заказу: {availableForSelected} шт.
                </div>
              )}

              {fieldError && <div className="field-error" id="qty-error" role="alert">{fieldError}</div>}
            </div>
          )}
        </div>
      </div>

      {user && draftItems.length > 0 && (
        <div style={{ marginTop: 24, borderTop: "1px solid var(--border)", paddingTop: 18 }}>
          <h3 style={{ marginTop: 0 }}>
            Черновик текущего заказа (получатель: {(targetClient || user).full_name})
          </h3>
          <div className="table-scroll"><table className="table">
            <thead>
              <tr>
                <th>Модель</th>
                <th>Параметр</th>
                <th>Количество</th>
                <th>Цена за ед.</th>
                <th>Сумма</th>
                <th>Действие</th>
              </tr>
            </thead>
            <tbody>
              {draftItems.map((item) => (
                <tr key={item.variant_id}>
                  <td>{item.manufacturer_name} | {item.product_name}</td>
                  <td>{item.size}</td>
                  <td>{item.quantity}</td>
                  <td>{item.unit_price} ₽</td>
                  <td>{item.unit_price * item.quantity} ₽</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => onRemoveDraftItem(item.variant_id)}
                    >
                      Убрать
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>

          <div
            className="inline-actions"
            style={{ justifyContent: "space-between", marginTop: 14 }}
          >
            <strong>Итого к оплате: {calculateOrderTotal(draftItems)} ₽</strong>
            <div className="inline-actions">
              <button type="button" className="btn btn-danger" onClick={onCancelDraft}>
                Отказаться от заказа
              </button>
              <button type="button" className="btn btn-primary" onClick={onConfirmOrder}>
                Подтвердить заказ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
