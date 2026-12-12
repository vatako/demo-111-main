import ProductCard from "../components/ProductCard.jsx";
import { calculateOrderTotal } from "../utils/catalogLogic.js";

export default function CatalogPage({ title, user, products, categories, filters, setFilters, draft, onOpen, onConfirm, onCancel }) {
  const { search, category, sort } = filters;
  const query = search.trim().toLowerCase();
  const visible = products.filter((product) => {
    const matchesCategory = category === "all" || String(product.category_id) === category;
    const matchesSearch = [product.name, product.description].some((text) => text.toLowerCase().includes(query));
    return matchesCategory && matchesSearch;
  });
  if (sort === "asc") {
    visible.sort((a, b) => a.discountedPrice - b.discountedPrice);
  } else if (sort === "desc") {
    visible.sort((a, b) => b.discountedPrice - a.discountedPrice);
  }
  function update(key, value) {
    setFilters((previous) => ({ ...previous, [key]: value }));
  }
  return (
    <section>
      <div className="page-bar">
        <h1>{title}</h1>
        {user && draft.length > 0 && <div className="inline-actions">
          <strong>В черновике {draft.length} поз. · {calculateOrderTotal(draft)} ₽</strong>
          <button className="btn" onClick={onCancel}>Отказаться от заказа</button>
          <button className="btn btn-primary" onClick={onConfirm}>Подтвердить заказ</button>
        </div>}
      </div>
      {user && <div className="filters-bar">
        <input className="input" type="search" aria-label="Поиск по названию и описанию" placeholder="Поиск по названию и описанию"
          value={search} onChange={(event) => update("search", event.target.value)} />
        <select className="select" aria-label="Категория" value={category} onChange={(event) => update("category", event.target.value)}>
          <option value="all">Все категории</option>
          {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <select className="select" aria-label="Сортировка" value={sort} onChange={(event) => update("sort", event.target.value)}>
          <option value="">Сортировка по умолчанию</option>
          <option value="asc">Цена по возрастанию</option>
          <option value="desc">Цена по убыванию</option>
        </select>
      </div>}
      {visible.length === 0
        ? <p className="panel">Товары не найдены. Попробуйте изменить поиск или категорию.</p>
        : <div className="catalog-list">{visible.map((item) => <ProductCard key={item.id} product={item} onSelect={onOpen} />)}</div>}
    </section>
  );
}
