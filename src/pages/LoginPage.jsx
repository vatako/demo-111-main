import { useState } from "react";

export default function LoginPage({ onLogin, onBack }) {
  const [login, setLogin] = useState("");
  function submit(event) {
    event.preventDefault();
    onLogin(login.trim());
  }
  return (
    <section className="panel login-box">
      <div className="page-bar">
        <h1>Вход в систему</h1>
        <button className="btn" onClick={onBack}>← Назад</button>
      </div>
      <form onSubmit={submit}>
        <label htmlFor="login-input">Логин</label>
        <input id="login-input" className="input" autoComplete="username" autoFocus value={login}
          placeholder="Например, client1" onChange={(event) => setLogin(event.target.value)} />
        <button type="submit" className="btn btn-primary">Войти</button>
      </form>
    </section>
  );
}
