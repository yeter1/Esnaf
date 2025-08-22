import { useState, useCallback } from "react";
import { Search, MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

interface SearchParams {
  query: string;
  category: string;
  dutyFlag: boolean;
  openNow: boolean;
  campaigns: boolean;
  lat?: number;
  lng?: number;
}

interface SearchSectionProps {
  onSearch?: (params: SearchParams & { lat?: number; lng?: number }) => void;
}

export default function SearchSection({ onSearch }: SearchSectionProps) {
  const [searchParams, setSearchParams] = useState<SearchParams>({
    query: '',
    category: 'all',
    dutyFlag: false,
    openNow: false,
    campaigns: false,
  });
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const { toast } = useToast();

  const handleSearch = useCallback(() => {
    if (onSearch) {
      onSearch(searchParams);
    }
  }, [onSearch, searchParams]);

  const handleNearbySearch = useCallback(() => {
    if (!navigator.geolocation) {
      toast({
        title: "Konum Desteği Yok",
        description: "Tarayıcınız konum özelliğini desteklemiyor.",
        variant: "destructive",
      });
      return;
    }

    setIsGettingLocation(true);
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        
        if (onSearch) {
          onSearch({
            ...searchParams,
            lat: latitude,
            lng: longitude,
          });
        }
        
        setIsGettingLocation(false);
        
        toast({
          title: "Konum Alındı",
          description: "Yakınınızdaki işletmeler gösteriliyor.",
        });
      },
      (error) => {
        setIsGettingLocation(false);
        
        let message = "Konum alınamadı.";
        switch (error.code) {
          case error.PERMISSION_DENIED:
            message = "Konum izni reddedildi. Lütfen tarayıcı ayarlarınızı kontrol edin.";
            break;
          case error.POSITION_UNAVAILABLE:
            message = "Konum bilgisi mevcut değil.";
            break;
          case error.TIMEOUT:
            message = "Konum alma işlemi zaman aşımına uğradı.";
            break;
        }
        
        toast({
          title: "Konum Hatası",
          description: message,
          variant: "destructive",
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000, // 5 minutes
      }
    );
  }, [onSearch, searchParams, toast]);

  const updateSearchParam = <K extends keyof SearchParams>(key: K, value: SearchParams[K]) => {
    const newParams = { ...searchParams, [key]: value };
    setSearchParams(newParams);
    
    // Trigger search on change for better UX
    if (onSearch) {
      // Small delay to avoid excessive API calls
      setTimeout(() => onSearch(newParams), 300);
    }
  };

  return (
    <section className="bg-white border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                type="text"
                placeholder="Usta, kuaför, tamirci, eczane..."
                className="pl-10 h-12"
                value={searchParams.query}
                onChange={(e) => updateSearchParam('query', e.target.value)}
              />
            </div>
            
            <Select value={searchParams.category} onValueChange={(value) => updateSearchParam('category', value)}>
              <SelectTrigger className="md:w-48 h-12">
                <SelectValue placeholder="Tüm Kategoriler" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tüm Kategoriler</SelectItem>
                <SelectItem value="kuafor">Kuaför & Berber</SelectItem>
                <SelectItem value="tesisat">Tesisatçı</SelectItem>
                <SelectItem value="elektrik">Elektrikçi</SelectItem>
                <SelectItem value="eczane">Eczane</SelectItem>
                <SelectItem value="tamirci">Tamirci</SelectItem>
                <SelectItem value="temizlik">Temizlik</SelectItem>
                <SelectItem value="diger">Diğer</SelectItem>
              </SelectContent>
            </Select>
            
            <Button 
              onClick={handleNearbySearch}
              disabled={isGettingLocation}
              className="bg-secondary text-white hover:bg-green-700 h-12 px-6 whitespace-nowrap"
            >
              {isGettingLocation ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  <span>Konum Alınıyor...</span>
                </>
              ) : (
                <>
                  <MapPin className="h-4 w-4 mr-2" />
                  <span>📍 Yakınım</span>
                </>
              )}
            </Button>
          </div>
          
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="dutyFilter" 
                checked={searchParams.dutyFlag}
                onCheckedChange={(checked) => updateSearchParam('dutyFlag', Boolean(checked))}
              />
              <Label htmlFor="dutyFilter" className="text-sm font-medium text-gray-700 cursor-pointer">
                🔴 Nöbetçi
              </Label>
            </div>
            
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="openNowFilter" 
                checked={searchParams.openNow}
                onCheckedChange={(checked) => updateSearchParam('openNow', Boolean(checked))}
              />
              <Label htmlFor="openNowFilter" className="text-sm font-medium text-gray-700 cursor-pointer">
                🕐 Şimdi Açık
              </Label>
            </div>
            
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="campaignFilter" 
                checked={searchParams.campaigns}
                onCheckedChange={(checked) => updateSearchParam('campaigns', Boolean(checked))}
              />
              <Label htmlFor="campaignFilter" className="text-sm font-medium text-gray-700 cursor-pointer">
                🎯 Kampanyalı
              </Label>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
