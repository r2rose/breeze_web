
// import BrowserRouter for multi-page url routing
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Header from "./components/Header";
import Footer from "./components/Footer";
import Register from "./pages/Register";

// declare export function for App root component
// root App component holds shared UI 
export default function App() {
  return (
    <div className="app-shell">
      {/* wrap header inside a browser router because header links need the router contex */}
      <BrowserRouter>
        {/* render header at the top of the page */}
        <Header />
        <main className="app-main">
          {/* define url routes */}
          <Routes>
            <Route path="/register" element={<Register />} />
          </Routes>
        </main>
        <Footer />
      </BrowserRouter>
    </div>
  );
}
