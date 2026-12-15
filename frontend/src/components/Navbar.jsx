import { useState } from "react";
import { NavLink } from "react-router-dom";

export default function Navbar() {
  const [open, setOpen] = useState(false);

  const linkClass = ({ isActive }) =>
    isActive
      ? "text-red-600 border-b-2 border-red-600 pb-1"
      : "hover:text-red-600";

  return (
    <nav className="fixed top-0 w-full z-50 bg-[#90C67C] text-green-800 shadow-sm">
      <div className="container mx-auto flex items-center justify-between p-4">
        {/* Left - Logo */}
        <div className="flex items-center space-x-3">
          <img src="/logo.png" alt="Logo" className="h-10 w-10 object-contain" />
          <span className="text-xl font-semibold">KrishiMitra</span>
        </div>

        {/* Links - Desktop */}
        <div className="hidden md:flex items-center space-x-6">
          <NavLink to="/" className={linkClass} end>Home</NavLink>
          <NavLink to="/crop-guide" className={linkClass}>Crop Guide</NavLink>
          <NavLink to="/sms-support" className={linkClass}>SMS Support</NavLink>
          <NavLink to="/advisory" className={linkClass}>Advisory</NavLink>
          <NavLink to="/impact" className={linkClass}>Impact</NavLink>
          <NavLink to="/contact" className={linkClass}>Contact</NavLink>
        </div>

        {/* Mobile Menu */}
        <div className="md:hidden relative">
          <button
            onClick={() => setOpen(!open)}
            className="p-2 rounded-md focus:outline-none"
          >
            <span className="text-2xl">☰</span>
          </button>
          {open && (
            <div className="absolute right-0 mt-2 w-44 bg-white text-green-800 rounded shadow-md">
              <NavLink to="/" onClick={() => setOpen(false)} className="block px-4 py-2 hover:bg-gray-100">Home</NavLink>
              <NavLink to="/crop-guide" onClick={() => setOpen(false)} className="block px-4 py-2 hover:bg-gray-100">Crop Guide</NavLink>
              <NavLink to="/sms-support" onClick={() => setOpen(false)} className="block px-4 py-2 hover:bg-gray-100">SMS Support</NavLink>
              <NavLink to="/advisory" onClick={() => setOpen(false)} className="block px-4 py-2 hover:bg-gray-100">Advisory</NavLink>
              <NavLink to="/impact" onClick={() => setOpen(false)} className="block px-4 py-2 hover:bg-gray-100">Impact</NavLink>
              <NavLink to="/contact" onClick={() => setOpen(false)} className="block px-4 py-2 hover:bg-gray-100">Contact</NavLink>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
