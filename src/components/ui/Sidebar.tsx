import { NavLink } from "react-router-dom";
import SidebarItem from "./SidebarItem";
import {
  PaintbrushVertical,
  Boxes,
  Box,
  ShoppingCart,
  CircleDollarSign,
  BanknoteArrowUp,
  ShoppingBasket,
  Menu,
  ReceiptText,
  PackageArrowBendUpLeft,
} from "lucide-react";
import { useState } from "react";
import Logo from "../../assets/Logo.jpg";
import { useCart } from "../../context/CartContext";

const navigation = [
  { to: "/productlist", label: "Product List", icon: ShoppingCart },
  { to: "/payment", label: "Payment", icon: CircleDollarSign, badge: true },
  { to: "/purchase", label: "Purchase", icon: ShoppingBasket },
  { to: "/product", label: "Product", icon: Box },
  { to: "/item", label: "Item", icon: PaintbrushVertical },
  { to: "/unit", label: "Unit", icon: Boxes },
  { to: "/voucher", label: "Voucher", icon: ReceiptText },
  { to: "/returnProduct", label: "Return Product", icon: PackageArrowBendUpLeft },
  { to: "/income", label: "Income", icon: BanknoteArrowUp },
];

export default function Sidebar() {
  const { cartCount } = useCart();
  const [open, setOpen] = useState(true);

  return (
    <aside
      className={`z-20 flex h-dvh shrink-0 flex-col border-r border-slate-200/90 bg-white shadow-[8px_0_24px_rgba(15,23,42,0.03)] transition-[width] duration-300 ${open ? "w-60" : "w-20"}`}
    >
      <div className="flex h-16 shrink-0 items-center border-b border-slate-200/80 px-3">
        <div className={`flex min-w-0 flex-1 items-center ${open ? "gap-3" : "justify-center"}`}>
          {open && (
            <>
              <img src={Logo} alt="House Paint" className="h-10 w-10 shrink-0 rounded-xl object-cover ring-1 ring-slate-200" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">House Paint</p>
                <p className="text-xs text-slate-400">Management</p>
              </div>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          title={open ? "Collapse sidebar" : "Expand sidebar"}
          aria-label={open ? "Collapse sidebar" : "Expand sidebar"}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        {navigation.map(({ to, label, icon, badge }) => (
          <NavLink
            key={to}
            to={to}
            title={!open ? label : undefined}
            className={({ isActive }) =>
              `group block rounded-xl transition-colors ${
                isActive
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              }`
            }
          >
            <SidebarItem
              icon={icon}
              label={label}
              open={open}
              badgeCount={badge ? cartCount : undefined}
            />
          </NavLink>
        ))}
      </nav>

      {open && (
        <div className="border-t border-slate-200/80 p-4">
          <p className="text-xs text-slate-400">SiThu UPG Paint</p>
        </div>
      )}
    </aside>
  );
}
