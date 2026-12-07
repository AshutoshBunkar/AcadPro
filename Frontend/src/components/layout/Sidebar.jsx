import { useEffect, useRef } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import {
  LayoutDashboard,
  Upload,
  User,
  Shield,
  LogOut,
  ChevronLeft,
  ChevronRight,
  X,
  BookOpen,
  GraduationCap,
  Sparkles,
  Video,
} from "lucide-react";
import { useAuth } from "../../context/useAuth";
import { ROLES, DASHBOARD_PATH } from "../../constants";

export default function Sidebar({
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}) {
  const { user, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, setMobileOpen]);

  const drawer = useRef(null);
  useEffect(() => {
    if (mobileOpen) drawer.current?.showModal();
    else drawer.current?.close();
  }, [mobileOpen]);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => { if (desktop.matches) setMobileOpen(false); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [setMobileOpen]);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  // Build navigation items based on role
  const getNavSections = () => {
    if (role === ROLES.ADMIN) {
      return [
        {
          title: "Administration",
          items: [
            {
              label: "Dashboard",
              path: "/admin/dashboard",
              icon: LayoutDashboard,
              description: "Semesters, directory & analytics",
            },
            {
              label: "Security & Profile",
              path: "/admin/profile",
              icon: Shield,
              description: "Account details and audit logs",
            },
          ],
        },
      ];
    }

    if (role === ROLES.FACULTY) {
      return [
        {
          title: "Teaching Hub",
          items: [
            {
              label: "My Subjects",
              path: "/faculty/dashboard",
              icon: BookOpen,
              description: "Assigned courses & modules",
            },
            {
              label: "My Lectures",
              path: "/faculty/lectures",
              icon: Video,
              description: "Manage recordings & Q&A",
            },
            {
              label: "Upload Lecture",
              path: "/faculty/upload",
              icon: Upload,
              description: "Publish video material",
            },
            {
              label: "Faculty Profile",
              path: "/faculty/profile",
              icon: User,
              description: "Bio, office hours & credentials",
            },
          ],
        },
      ];
    }

    // Default: Student
    return [
      {
        title: "Academic Hub",
        items: [
          { label: "Course library", path: "/dashboard", icon: LayoutDashboard, description: "Current and archived courses" },
          { label: "Student profile", path: "/student/profile", icon: User, description: "Identity and enrollment history" },
        ],
      },
    ];
  };

  const navSections = getNavSections();

  const getRoleLabel = () => {
    if (role === ROLES.ADMIN) return "Administrator";
    if (role === ROLES.FACULTY) return "Faculty Member";
    return "Student";
  };

  const getRoleBadgeStyle = () => {
    if (role === ROLES.ADMIN) return "bg-nav-highlight/15 text-nav-highlight border-nav-highlight/30";
    if (role === ROLES.FACULTY) return "bg-nav-accent/15 text-nav-accent border-nav-accent/30";
    return "bg-nav-accent/15 text-nav-accent border-nav-accent/30";
  };

  // Nav Item Renderer
  const renderNavItem = (item, collapsed) => {
    const Icon = item.icon;
    const isActive =
      location.pathname === item.path ||
      (item.path !== "/dashboard" &&
        item.path !== "/faculty/dashboard" &&
        item.path !== "/admin/dashboard" &&
        location.pathname.startsWith(item.path));

    return (
      <Link
        key={item.path}
        to={item.path}
        aria-current={isActive ? "page" : undefined}
          aria-label={item.label}
          title={collapsed ? item.label : undefined}
        className={`group relative flex items-center gap-3.5 px-3.5 py-3 rounded-xl font-medium text-sm transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-nav-accent ${
          isActive
            ? "bg-nav-accent/10 text-nav-ink border-l-4 border-nav-accent  font-semibold"
            : "text-nav-muted hover:text-nav-ink hover:bg-nav-subtle/70 border-l-4 border-transparent"
        } ${collapsed ? "justify-center px-0 py-3" : ""}`}
      >
        <div
          className={`flex items-center justify-center transition-colors ${
            isActive
              ? "text-nav-accent"
              : "text-nav-muted group-hover:text-nav-accent"
          }`}
        >
          <Icon className="w-5 h-5 flex-shrink-0" />
        </div>

        {!collapsed && (
          <div className="flex items-center justify-between flex-1 min-w-0">
            <span className="truncate">{item.label}</span>
            {item.badge && (
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                  item.badgeColor === "neon"
                    ? "bg-nav-highlight/20 text-nav-highlight border border-nav-highlight/30"
                    : "bg-nav-accent/20 text-nav-accent border border-nav-accent/30"
                }`}
              >
                {item.badge}
              </span>
            )}
          </div>
        )}

        {/* Collapsed Tooltip on Hover */}
        {collapsed && (
          <div className="absolute left-full ml-3 px-3 py-1.5 bg-nav-subtle border border-nav-line text-nav-ink text-xs font-semibold rounded-lg shadow-xl opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity z-50 whitespace-nowrap">
            {item.label}
          </div>
        )}
      </Link>
    );
  };

  const sidebarContent = (collapsed) => (
    <div className="portal-nav flex flex-col h-full bg-nav-surface border-r border-nav-line select-none text-nav-ink">
      {/* Brand Header */}
      <div
        className={`flex items-center justify-between h-20 px-5 border-b border-nav-line ${
          collapsed ? "justify-center px-2" : ""
        }`}
      >
        <Link
          aria-label="AcadPro home"
          to={DASHBOARD_PATH[role] || "/login"}
          className="flex items-center gap-3 group outline-none"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-nav-accent/25 to-nav-highlight/25 border border-nav-accent/40 flex items-center justify-center text-nav-accent  group-hover:scale-105 transition-transform flex-shrink-0">
            <GraduationCap className="w-5 h-5 text-nav-accent" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display font-extrabold text-xl tracking-tight text-nav-ink">
                  Acad<span className="text-nav-accent">Pro</span>
                </span>

              </div>
              <p className="text-[10px] uppercase tracking-wider font-semibold text-nav-muted truncate">
                Academic Platform
              </p>
            </div>
          )}
        </Link>

        {/* Close button for mobile drawer */}
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-nav-muted hover:text-nav-ink hover:bg-nav-subtle transition-colors"
          aria-label="Close navigation drawer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto px-3.5 py-6 space-y-6">
        {navSections.map((section, sIdx) => (
          <div key={sIdx} className="space-y-1.5">
            {!collapsed && (
              <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-nav-muted mb-2">
                {section.title}
              </p>
            )}
            <div className="space-y-1">
              {section.items.map((item) => renderNavItem(item, collapsed))}
            </div>
          </div>
        ))}

        {/* Context / Quick Info Card when expanded */}
        {!collapsed && user && role !== ROLES.ADMIN && (
          <div className="pt-2">
            <div className="p-3.5 rounded-xl bg-nav-subtle/60 border border-nav-line text-xs">
              <div className="flex items-center gap-2 mb-1.5 text-nav-accent">
                <Sparkles className="w-3.5 h-3.5" />
                <span className="font-semibold text-[11px] uppercase tracking-wider">
                  Campus Session
                </span>
              </div>
              <p className="text-nav-muted text-[11px] leading-relaxed">
                {user.department ? `${user.department} Department` : "IIIT Pune"}
                {user.year ? ` • Year ${user.year}` : ""}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Footer / User Profile & Collapse Toggle */}
      <div className="p-3.5 border-t border-nav-line bg-nav-footer space-y-2">
        {/* User Card */}
        <div
          className={`flex items-center gap-3 p-2 rounded-xl transition-colors ${
            collapsed ? "justify-center p-1" : "bg-nav-subtle/50 border border-nav-line"
          }`}
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-nav-accent/20 to-nav-highlight/20 border border-nav-accent/30 flex items-center justify-center text-nav-accent font-bold text-sm flex-shrink-0 overflow-hidden">
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user.name || "User"}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            ) : (
              <span>{user?.name ? user.name.charAt(0).toUpperCase() : "U"}</span>
            )}
          </div>

          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-nav-ink truncate leading-tight">
                {user?.name || "AcadPro User"}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span
                  className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${getRoleBadgeStyle()}`}
                >
                  {getRoleLabel()}
                </span>
              </div>
            </div>
          )}

          {!collapsed && (
            <button
              onClick={handleLogout}
              title="Sign out"
              className="p-1.5 rounded-lg text-nav-muted hover:text-nav-danger hover:bg-nav-danger/10 transition-colors"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Collapsed mode Sign Out button */}
        {collapsed && (
          <button
            onClick={handleLogout}
            title="Sign out"
            className="w-full flex items-center justify-center p-2 rounded-xl text-nav-muted hover:text-nav-danger hover:bg-nav-danger/10 transition-colors"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}

        {/* Desktop Collapse Toggle Button */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:flex w-full items-center justify-center gap-2 py-1.5 px-2 rounded-lg text-xs font-medium text-nav-muted hover:text-nav-ink hover:bg-nav-subtle transition-colors border border-transparent hover:border-nav-line"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4 text-nav-accent" />
          ) : (
            <>
              <ChevronLeft className="w-4 h-4 text-nav-accent" />
              <span className="text-[11px]">Collapse Navigation</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        className={`hidden lg:block fixed left-0 top-0 bottom-0 z-40 transition-all duration-300 ease-in-out ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        {sidebarContent(collapsed)}
      </aside>

      <dialog ref={drawer} className="mobile-navigation" aria-label="Workspace navigation"
        onClose={() => setMobileOpen(false)}
        onClick={event => {
          if (event.target === drawer.current && event.clientX > drawer.current.getBoundingClientRect().right) setMobileOpen(false);
        }}>
        {sidebarContent(false)}
      </dialog>
    </>
  );
}
