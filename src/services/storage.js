import rawMockData from "../data/mockData.json";

export const dataset = rawMockData.variantA;
export const storageKey = "pr_de_state_variantA";
const sessionKey = "pr_de_login_variantA";

export function loadShop() {
  const fallback = { products: dataset.products, orders: dataset.orders };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved?.products) && Array.isArray(saved?.orders)) {
      return saved;
    }
  } catch {
    // При повреждённой записи каталог открывается со стартовыми данными.
  }
  return fallback;
}

export function updateShop(change) {
  const commit = () => {
    const next = change(loadShop());
    localStorage.setItem(storageKey, JSON.stringify(next));
    return next;
  };
  // Две вкладки должны проверять и списывать остаток по очереди.
  if (navigator.locks) {
    return navigator.locks.request(storageKey, commit);
  }
  return commit();
}

export function loadUser() {
  try {
    const login = sessionStorage.getItem(sessionKey);
    return dataset.users.find((candidate) => candidate.login === login) ?? null;
  } catch {
    return null;
  }
}

export function saveUser(user) {
  try {
    if (user) {
      sessionStorage.setItem(sessionKey, user.login);
    } else {
      sessionStorage.removeItem(sessionKey);
    }
  } catch {
    // При недоступном хранилище сессия действует до перезагрузки.
  }
}
