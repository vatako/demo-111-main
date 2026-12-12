export default function Header({ company, user, canManageOrders, onNavigate, onLogout }) {
  return (
    <header className="app-header">
      <button className="brand" type="button" onClick={() => onNavigate("catalog")} aria-label={company + " — в каталог"}>
        <img src="/logo.png" alt="" />
        <span className="brand-title">{company}</span>
      </button>
      <div className="header-actions">
        {user && <div className="user-badge"><div className="user-fio">{user.full_name}</div><div className="user-role">{user.role_name}</div></div>}
        {canManageOrders && <button className="btn" onClick={() => onNavigate("orders")}>Заказы</button>}
        {user
          ? <button className="btn" onClick={onLogout}>Выйти</button>
          : <button className="btn btn-primary" onClick={() => onNavigate("login")}>Войти</button>}
      </div>
    </header>
  );
}
