import { useEffect, useRef, useState } from "react";
import { dataset, loadShop, loadUser, saveUser, storageKey, updateShop } from "./services/storage.js";
import { enrichProduct } from "./utils/catalogLogic.js";
import { canManage, createOrder, changeOrderDate, deleteOrder, deleteOrderItem } from "./utils/orderLogic.js";
import NoticeBanner from "./components/NoticeBanner.jsx";
import Header from "./components/Header.jsx";
import ProductDetailView from "./components/ProductDetailView.jsx";
import OrdersView from "./components/OrdersView.jsx";
import CatalogPage from "./pages/CatalogPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";

const titles = {
  catalog: dataset.catalogTitle,
  detail: "Карточка товара",
  login: "Вход в систему",
  orders: "Управление заказами",
};
const emptyFilters = { search: "", category: "all", sort: "" };
const clients = dataset.users.filter((person) => person.role_code === "client");

export default function App() {
  const [shop, setShop] = useState(loadShop);
  const [user, setUser] = useState(loadUser);
  const [targetClient, setTargetClient] = useState(clients[0]);
  const [screen, setScreen] = useState("catalog");
  const [detailOrigin, setDetailOrigin] = useState("catalog");
  const [productId, setProductId] = useState(null);
  const [filters, setFilters] = useState(emptyFilters);
  const [draft, setDraft] = useState([]);
  const [notice, setNotice] = useState(null);
  const committing = useRef(false);
  const owner = canManage(user) ? targetClient : user;
  const products = shop.products.map((product) => enrichProduct(product, dataset.categories, shop.orders));
  const selected = products.find((product) => product.id === productId);

  useEffect(() => {
    document.title = `${dataset.companyName} — ${titles[screen]}`;
    window.scrollTo(0, 0);
  }, [screen]);

  useEffect(() => {
    function sync(event) {
      if (event.key === storageKey || event.key === null) {
        setShop(loadShop());
      }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  function navigate(next) {
    setScreen(next);
    setNotice(null);
  }

  function openProduct(id) {
    setDetailOrigin(screen === "orders" ? "orders" : "catalog");
    setProductId(id);
    navigate("detail");
  }

  function back() {
    navigate(screen === "detail" ? detailOrigin : "catalog");
  }

  function login(value) {
    const person = dataset.users.find((candidate) => candidate.login === value);
    if (!person) {
      setNotice({ type: "error", title: "Ошибка входа", message: value ? "Пользователь с таким логином не найден." : "Введите логин." });
      return;
    }
    setUser(person);
    saveUser(person);
    setTargetClient(clients[0]);
    navigate("catalog");
    setNotice({ type: "info", title: "Вход выполнен", message: person.full_name });
  }

  function logout() {
    setUser(null);
    saveUser(null);
    setFilters(emptyFilters);
    setDraft([]);
    navigate("catalog");
  }

  function addToDraft(item) {
    setDraft((previous) => {
      const existing = previous.find((entry) => entry.variant_id === item.variant_id);
      if (!existing) {
        return [...previous, item];
      }
      return previous.map((entry) => entry === existing ? { ...entry, quantity: entry.quantity + item.quantity } : entry);
    });
    setNotice({ type: "info", title: "Добавлено в черновик", message: `${item.product_name}, размер ${item.size} × ${item.quantity}.` });
  }

  function cancelDraft() {
    setDraft([]);
    setNotice({ type: "warning", title: "Черновик очищен", message: "Остатки на складе сохранены." });
  }

  async function commit(change, afterSave) {
    if (committing.current) {
      return;
    }
    committing.current = true;
    try {
      const next = await updateShop(change);
      setShop(next);
      afterSave(next);
    } catch (error) {
      setShop(loadShop());
      const message = error instanceof DOMException ? "Проверьте доступ к хранилищу браузера и повторите попытку." : error.message;
      setNotice({ type: "error", title: "Изменения не сохранены", message });
    } finally {
      committing.current = false;
    }
  }

  function confirmOrder() {
    commit((current) => createOrder(current, user, owner, draft), (next) => {
      setDraft([]);
      setTargetClient(clients[0]);
      const fromOrders = screen === "orders" || (screen === "detail" && detailOrigin === "orders");
      navigate(fromOrders ? "orders" : "catalog");
      setNotice({ type: "info", title: "Заказ оформлен", message: `Заказ №${next.orders[0].id} сохранён. Остатки обновлены.` });
    });
  }

  const draftProps = {
    user,
    users: clients,
    targetClient: owner,
    onChangeTargetClient: setTargetClient,
    draftItems: draft,
    onRemoveDraftItem: (id) => setDraft((items) => items.filter((item) => item.variant_id !== id)),
    onCancelDraft: cancelDraft,
    onConfirmOrder: confirmOrder,
  };

  return (
    <>
      <Header company={dataset.companyName} user={user} canManageOrders={canManage(user)} onNavigate={navigate} onLogout={logout} />
      <main className="container">
        <NoticeBanner notice={notice} onClose={() => setNotice(null)} />
        {screen === "login" && <LoginPage onLogin={login} onBack={back} />}
        {screen === "catalog" &&
          <CatalogPage title={dataset.catalogTitle} user={user} products={products} categories={dataset.categories}
            filters={filters} setFilters={setFilters} draft={draft} onOpen={openProduct} onConfirm={confirmOrder} onCancel={cancelDraft} />}
        {screen === "detail" && <section className="panel">
          <div className="page-bar"><h1>{titles.detail}</h1><button className="btn" onClick={back}>← Назад</button></div>
          <ProductDetailView key={productId} {...draftProps} product={selected} onAddToDraft={addToDraft} onGoLogin={() => navigate("login")} />
        </section>}
        {screen === "orders" && canManage(user) && <section className="panel">
          <div className="page-bar"><h1>{titles.orders}</h1><button className="btn" onClick={back}>← Назад</button></div>
          <OrdersView {...draftProps} enrichedProducts={products} orders={shop.orders} onSelectProductForOrder={openProduct}
            onDeleteOrder={(id) => commit((current) => deleteOrder(current, user, id), () =>
              setNotice({ type: "info", title: `Заказ №${id} удалён`, message: "Товары возвращены на склад." }))}
            onUpdateOrderDate={(id, date) => commit((current) => changeOrderDate(current, user, id, date), () =>
              setNotice({ type: "info", title: "Дата сохранена", message: `Заказ №${id} от ${date}.` }))}
            onDeleteOrderItem={(id, itemId) => commit((current) => deleteOrderItem(current, user, id, itemId), () =>
              setNotice({ type: "info", title: "Позиция удалена", message: "Товар возвращён на склад." }))} />
        </section>}
      </main>
    </>
  );
}
