import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { MapPin, Menu } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function Header() {
  const { user, isAuthenticated } = useAuth();
  const [location] = useLocation();

  const handleLogout = () => {
    window.location.href = '/api/logout';
  };

  const handleLogin = () => {
    window.location.href = '/api/login';
  };

  return (
    <header className="bg-white shadow-sm border-b sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-4">
            <Link href="/" className="flex items-center space-x-2">
              <MapPin className="text-primary text-xl" />
              <span className="text-xl font-bold text-gray-900">RUTPLAN</span>
            </Link>
          </div>
          
          <nav className="hidden md:flex items-center space-x-6">
            <Link 
              href="/" 
              className={`text-gray-700 hover:text-primary transition-colors ${
                location === '/' ? 'text-primary font-medium' : ''
              }`}
            >
              Keşfet
            </Link>
            {user?.role === 'business' && (
              <Link 
                href="/dashboard" 
                className={`text-gray-700 hover:text-primary transition-colors ${
                  location === '/dashboard' ? 'text-primary font-medium' : ''
                }`}
              >
                İşletme Paneli
              </Link>
            )}
            {user?.role === 'admin' && (
              <Link 
                href="/admin" 
                className={`text-gray-700 hover:text-primary transition-colors ${
                  location === '/admin' ? 'text-primary font-medium' : ''
                }`}
              >
                Admin Paneli
              </Link>
            )}
            <a href="#" className="text-gray-700 hover:text-primary transition-colors">
              Yardım
            </a>
          </nav>

          <div className="flex items-center space-x-3">
            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="hidden md:flex items-center space-x-2">
                    {user?.profileImageUrl && (
                      <img 
                        src={user.profileImageUrl} 
                        alt="Profil" 
                        className="w-6 h-6 rounded-full object-cover"
                      />
                    )}
                    <span>
                      {user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : user?.email}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem>
                    Profil Ayarları
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    Randevularım
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout}>
                    Çıkış Yap
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <>
                <Button variant="ghost" className="hidden md:block" onClick={handleLogin}>
                  Giriş Yap
                </Button>
                <Button className="bg-primary text-white hover:bg-blue-700" onClick={handleLogin}>
                  Kayıt Ol
                </Button>
              </>
            )}
            
            <Button variant="ghost" size="sm" className="md:hidden">
              <Menu className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
