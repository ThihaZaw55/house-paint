import { ChevronRight, House } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

const Breadcrumb = () => {
  const location = useLocation();
  const pathnames = location.pathname.split("/").filter(Boolean);

  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex items-center gap-1.5 text-sm">
        <li className="shrink-0">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <House className="h-4 w-4" strokeWidth={1.8} />
            <span className="hidden sm:inline">Product List</span>
          </Link>
        </li>

        {pathnames.map((name, index) => {
          const routeTo = "/" + pathnames.slice(0, index + 1).join("/");
          const isLast = index === pathnames.length - 1;

          return (
            <li key={routeTo} className="flex min-w-0 items-center gap-1.5">
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
              {isLast ? (
                <span className="truncate font-medium capitalize text-slate-900">
                  {name.replace(/([A-Z])/g, " $1")}
                </span>
              ) : (
                <Link
                  to={routeTo}
                  className="truncate capitalize text-slate-500 hover:text-blue-600"
                >
                  {name.replace(/([A-Z])/g, " $1")}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default Breadcrumb;
