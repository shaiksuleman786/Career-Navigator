import { useState, useEffect } from "react";
import { Navigation } from "./Navigation";
import { Sidebar } from "./Sidebar";
import { Button } from "@/components/ui/button";
import { Menu } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout = ({ children }: LayoutProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [useSidebar, setUseSidebar] = useState(false);
  const { user } = useAuth();

  // Check user preference for navigation style
  useEffect(() => {
    const navPreference = localStorage.getItem('nav_preference');
    if (navPreference === 'sidebar') {
      setUseSidebar(true);
    }
  }, []);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const toggleNavStyle = () => {
    const newPreference = !useSidebar;
    setUseSidebar(newPreference);
    localStorage.setItem('nav_preference', newPreference ? 'sidebar' : 'topbar');
  };

  const userName = user?.user_metadata?.display_name ||
                   user?.email?.split('@')[0] ||
                   'User';

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation Toggle Button - Fixed position */}
      <div className="fixed top-4 right-4 z-50">
        <Button
          variant="outline"
          size="sm"
          onClick={toggleNavStyle}
          className="bg-card/80 backdrop-blur-sm border-border shadow-lg"
        >
          <Menu className="w-4 h-4 mr-2" />
          {useSidebar ? 'Top Nav' : 'Side Nav'}
        </Button>
      </div>

      {/* Mobile Sidebar Toggle - Only show when using sidebar */}
      {useSidebar && (
        <div className="fixed top-4 left-4 z-50 lg:hidden">
          <Button
            variant="outline"
            size="sm"
            onClick={toggleSidebar}
            className="bg-card/80 backdrop-blur-sm border-border shadow-lg"
          >
            <Menu className="w-4 h-4" />
          </Button>
        </div>
      )}

      {/* Navigation */}
      {useSidebar ? (
        <>
          <Sidebar
            userName={userName}
            isOpen={sidebarOpen}
            onToggle={toggleSidebar}
          />
          {/* Main Content with sidebar offset */}
          <div className="lg:ml-64">
            <main className="pt-16 lg:pt-0">
              {children}
            </main>
          </div>
        </>
      ) : (
        <>
          <Navigation userName={userName} />
          <main>
            {children}
          </main>
        </>
      )}
    </div>
  );
};