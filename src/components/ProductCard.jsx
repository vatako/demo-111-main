import ProductImage from "./ProductImage.jsx";

const plural = new Intl.PluralRules("ru");
const pairLabels = { one: "пара", few: "пары", many: "пар", other: "пары" };

export default function ProductCard({ product, onSelect }) {
  const stock = `${product.totalStock} ${pairLabels[plural.select(product.totalStock)]}`;
  return (
    <button type="button" className={product.isLowStock ? "product-card card-low-stock" : "product-card"}
      onClick={() => onSelect(product.id)} aria-label={`Открыть ${product.name}`}>
      <ProductImage className="product-thumb" product={product} />
      <span className="product-copy">
        <strong className="product-title">{product.manufacturer_name} | {product.name}</strong>
        <span className="product-meta">
          <span>Категория: {product.categoryName}</span>
          <span>Количество: {product.stockLabel} ({stock})</span>
          <span>Состав: {product.composition}</span>
        </span>
      </span>
      <span className="product-price-col">
        {product.discountPercent > 0 && <s className="price-old">{product.base_price.toLocaleString("ru-RU")} ₽</s>}
        <strong className="price-current">{product.discountedPrice.toLocaleString("ru-RU")} ₽</strong>
        {product.discountPercent > 0
          ? <span className="discount-badge">Скидка −25%</span>
          : <span className="field-hint">Без скидки</span>}
      </span>
    </button>
  );
}
