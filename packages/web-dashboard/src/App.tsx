import { useState } from "react";
import { isLoggedIn } from "./api";
import { Login } from "./pages/login";
import { Dashboard } from "./pages/Dashboard";

export default function App() {
  const [authed, setAuthed] = useState(isLoggedIn);

  if (!authed) {
    return <Login onAuth={() => setAuthed(true)} />;
  }

  return <Dashboard onLogout={() => setAuthed(false)} />;
}