import { useState, useMemo, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import SearchSection from "@/components/SearchSection";
import DistanceFilter from "@/components/DistanceFilter";
import EnhancedMapContainer from "@/components/EnhancedMapContainer";
import MessagingPanel from "@/components/MessagingPanel";
import { MessageCircle, Map, List, MapPin, Users, Calendar, Phone, Star, Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import type { Business } from "@shared/schema";

export default function Home() {
  const { user, isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useState({
    query: '',
    category: 'all',
    dutyFlag: false,
    openNow: false,
    campaigns: false
  });
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number }>();
  const [radiusKm, setRadiusKm] = useState<number>();
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
  const [viewMode, setViewMode] = useState<'split' | 'map' | 'list'>('list');
  const [showWelcome, setShowWelcome] = useState(!isAuthenticated);

  // Save and restore search state to localStorage
  useEffect(() => {
    const savedState = localStorage.getItem('rutplan-search-state');
    if (savedState) {
      try {
        const parsed = JSON.parse(savedState);
        if (parsed.userLocation) setUserLocation(parsed.userLocation);
        if (parsed.radiusKm) setRadiusKm(parsed.radiusKm);
        if (parsed.searchParams) setSearchParams(parsed.searchParams);
        if (parsed.userLocation && parsed.radiusKm) setShowWelcome(false);
      } catch (e) {
        // Ignore parse errors
      }
    }
  }, []);

  // Save search state when it changes
  useEffect(() => {
    if (userLocation && radiusKm) {
      const stateToSave = {
        userLocation,
        radiusKm,
        searchParams,
        timestamp: Date.now()
      };
      localStorage.setItem('rutplan-search-state', JSON.stringify(stateToSave));
    }
  }, [userLocation, radiusKm, searchParams]);

  // Create stable query string for React Query
  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (searchParams.query) params.set('q', searchParams.query);
    if (searchParams.category && searchParams.category !== 'all') params.set('category', searchParams.category);
    if (searchParams.dutyFlag) params.set('duty', '1');
    if (userLocation?.lat) params.set('lat', userLocation.lat.toString());
    if (userLocation?.lng) params.set('lng', userLocation.lng.toString());
    if (radiusKm) params.set('radius_km', radiusKm.toString());
    params.set('limit', '50');
    return params.toString();
  }, [searchParams, userLocation?.lat, userLocation?.lng, radiusKm]);

  const { data: businessData, isLoading } = useQuery<{ businesses: Business[] }>({
    queryKey: [`/api/businesses/search?${queryString}`],
    enabled: queryString.includes('lat=') && queryString.includes('lng='), // Only run when we have coordinates
  });

  const businesses = businessData?.businesses || [];



  const handleSearch = (params: any) => {
    setSearchParams(params);
    setShowWelcome(false);
    if (params.lat && params.lng) {
      setUserLocation({ lat: params.lat, lng: params.lng });
      setRadiusKm(params.radiusKm || 10);
    }
  };

  const handleDistanceChange = (params: { lat: number; lng: number; radiusKm: number; radiusM: number }) => {
    setUserLocation({ lat: params.lat, lng: params.lng });
    setRadiusKm(params.radiusKm);
    setShowWelcome(false);
  };

  // Mobile-first welcome section with key features
  const WelcomeSection = () => (
    <div className="p-4 space-y-4">
      {/* Hero */}
      <div className="text-center py-6">
        <div className="flex items-center justify-center space-x-2 mb-4">
          <MapPin className="text-primary text-3xl" />
          <h1 className="text-3xl font-bold text-gray-900">RUTPLAN</h1>
        </div>
        <p className="text-lg text-gray-600 mb-6">
          Yakınımdaki esnafları keşfet, randevu al
        </p>
        {!isAuthenticated && (
          <Button 
            onClick={() => window.location.href = '/api/login'}
            className="bg-primary text-white hover:bg-blue-700 w-full max-w-xs"
          >
            Giriş Yap / Kayıt Ol
          </Button>
        )}
      </div>

      {/* Quick Feature Cards */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="border-blue-100 bg-blue-50">
          <CardContent className="p-4 text-center">
            <MapPin className="h-8 w-8 text-primary mx-auto mb-2" />
            <h3 className="text-sm font-semibold mb-1">Konum Bazlı</h3>
            <p className="text-xs text-gray-600">Yakınımdaki esnaflar</p>
          </CardContent>
        </Card>

        <Card className="border-green-100 bg-green-50">
          <CardContent className="p-4 text-center">
            <Calendar className="h-8 w-8 text-green-600 mx-auto mb-2" />
            <h3 className="text-sm font-semibold mb-1">Kolay Randevu</h3>
            <p className="text-xs text-gray-600">Tek tıkla randevu</p>
          </CardContent>
        </Card>

        <Card className="border-purple-100 bg-purple-50">
          <CardContent className="p-4 text-center">
            <MessageCircle className="h-8 w-8 text-purple-600 mx-auto mb-2" />
            <h3 className="text-sm font-semibold mb-1">Anlık Mesaj</h3>
            <p className="text-xs text-gray-600">Doğrudan iletişim</p>
          </CardContent>
        </Card>

        <Card className="border-orange-100 bg-orange-50">
          <CardContent className="p-4 text-center">
            <Star className="h-8 w-8 text-orange-600 mx-auto mb-2" />
            <h3 className="text-sm font-semibold mb-1">Güvenilir</h3>
            <p className="text-xs text-gray-600">Gerçek yorumlar</p>
          </CardContent>
        </Card>
      </div>

      {/* CTA */}
      <div className="bg-primary/10 p-4 rounded-lg text-center">
        <p className="text-sm text-gray-700 mb-3">Hemen aramaya başlayın!</p>
        <Button 
          onClick={() => setShowWelcome(false)}
          variant="outline" 
          size="sm"
          className="w-full"
        >
          <Navigation className="h-4 w-4 mr-2" />
          Keşfetmeye Başla
        </Button>
      </div>
    </div>
  );

  // Business Card Component - Mobile Optimized
  const BusinessCard = ({ business }: { business: Business }) => (
    <Card className="mb-3 shadow-sm">
      <CardContent className="p-4">
        <div className="flex justify-between items-start mb-2">
          <div className="flex-1">
            <h3 className="font-semibold text-lg text-gray-900 mb-1">{business.name}</h3>
            <Badge variant="secondary" className="text-xs mb-2">
              {business.category}
            </Badge>
          </div>
          {business.dutyFlag && (
            <Badge className="bg-red-100 text-red-800 text-xs">
              Nöbetçi
            </Badge>
          )}
        </div>
        
        <p className="text-sm text-gray-600 mb-3 line-clamp-2">
          {business.description}
        </p>
        
        <div className="space-y-2 mb-4">
          <div className="flex items-center text-sm text-gray-500">
            <MapPin className="h-4 w-4 mr-2 flex-shrink-0" />
            <span className="line-clamp-1">{business.address}</span>
          </div>
          {business.phone && (
            <div className="flex items-center text-sm text-gray-500">
              <Phone className="h-4 w-4 mr-2 flex-shrink-0" />
              <span>{business.phone}</span>
            </div>
          )}
        </div>
        
        <div className="flex space-x-2">
          <Link href={`/business/${business.id}`} className="flex-1">
            <Button variant="outline" size="sm" className="w-full text-xs">
              Detaylar
            </Button>
          </Link>
          {business.phone && (
            <Button 
              size="sm" 
              className="flex-1 text-xs"
              onClick={() => window.open(`tel:${business.phone}`)}
            >
              <Phone className="h-3 w-3 mr-1" />
              Ara
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">İşletmeler yükleniyor...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile Header */}
      <div className="bg-white border-b sticky top-0 z-50">
        <div className="px-4 py-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <MapPin className="text-primary text-xl" />
              <span className="text-xl font-bold text-gray-900">RUTPLAN</span>
            </div>
            {isAuthenticated ? (
              <div className="flex items-center space-x-2">
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/dashboard">
                    <Users className="h-4 w-4" />
                  </Link>
                </Button>
                <Button variant="ghost" size="sm" onClick={() => window.location.href = '/api/logout'}>
                  Çıkış
                </Button>
              </div>
            ) : (
              <Button size="sm" onClick={() => window.location.href = '/api/login'}>
                Giriş
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Search Section */}
      <div className="bg-white border-b">
        <SearchSection onSearch={handleSearch} />
      </div>

      {/* Show Welcome or App Content */}
      {showWelcome ? (
        <WelcomeSection />
      ) : (
        <>
          {/* Distance Filter */}
          <div className="p-4">
            <DistanceFilter 
              onDistanceChange={handleDistanceChange}
              currentLocation={userLocation}
              currentRadiusKm={radiusKm}
            />
          </div>

          {/* View Toggle - Mobile Optimized */}
          <div className="px-4 mb-4">
            <div className="flex space-x-2">
              <Button
                variant={viewMode === 'list' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('list')}
                className="flex-1"
              >
                <List className="h-4 w-4 mr-2" />
                Liste
              </Button>
              <Button
                variant={viewMode === 'map' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('map')}
                className="flex-1"
              >
                <Map className="h-4 w-4 mr-2" />
                Harita
              </Button>
            </div>
          </div>

          {/* Content Area */}
          <div className="px-4 pb-20">
            {viewMode === 'list' ? (
              <div>
                {businesses.length === 0 ? (
                  <Card>
                    <CardContent className="p-6 text-center">
                      <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">İşletme Bulunamadı</h3>
                      <p className="text-gray-600 mb-4">
                        Arama kriterlerinize uygun işletme bulunamadı. Farklı konumu deneyebilirsiniz.
                      </p>
                      <Button 
                        variant="outline" 
                        onClick={() => setShowWelcome(true)}
                      >
                        Yeni Arama Yap
                      </Button>
                    </CardContent>
                  </Card>
                ) : (
                  <div>
                    <div className="mb-4">
                      <p className="text-sm text-gray-600">
                        {businesses.length} işletme bulundu
                      </p>
                    </div>
                    {businesses.map((business) => (
                      <BusinessCard key={business.id} business={business} />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="h-[70vh] bg-white rounded-lg overflow-hidden">
                <EnhancedMapContainer
                  businesses={businesses}
                  userLocation={userLocation}
                  radiusKm={radiusKm}
                />
              </div>
            )}
          </div>
        </>
      )}

      {/* Messaging Panel - Commented out for now */}
      {/* {selectedBusiness && (
        <MessagingPanel 
          business={selectedBusiness}
          onClose={() => setSelectedBusiness(null)}
        />
      )} */}
    </div>
  );
}