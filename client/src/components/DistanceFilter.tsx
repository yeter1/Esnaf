import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { MapPin, Navigation, Circle, Target, Search } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface DistanceFilterProps {
  onDistanceChange?: (params: { lat: number; lng: number; radiusKm: number; radiusM: number }) => void;
  currentLocation?: { lat: number; lng: number };
  currentRadiusKm?: number;
}

export default function DistanceFilter({ onDistanceChange, currentLocation, currentRadiusKm }: DistanceFilterProps) {
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [location, setLocation] = useState(currentLocation);
  // Use controlled state - if we have currentRadiusKm, use it, otherwise default
  const [distance, setDistance] = useState(() => {
    if (currentRadiusKm) {
      return [currentRadiusKm];
    }
    return [1]; // Default 1 km when using controlled mode
  });
  const [unit, setUnit] = useState<'m' | 'km'>(() => {
    if (currentRadiusKm) {
      return 'km';
    }
    return 'km'; // Always use km for controlled mode
  });

  // Update distance when external prop changes
  useEffect(() => {
    if (currentRadiusKm && currentRadiusKm !== distance[0]) {
      setDistance([currentRadiusKm]);
      setUnit('km');
    }
  }, [currentRadiusKm]);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [manualAddress, setManualAddress] = useState('');
  const { toast } = useToast();

  // Common locations for Turkey
  const commonLocations = [
    { name: 'Taksim, İstanbul', lat: 41.0369, lng: 28.9844 },
    { name: 'Kadıköy, İstanbul', lat: 40.9833, lng: 29.0833 },
    { name: 'Kızılay, Ankara', lat: 39.9208, lng: 32.8541 },
    { name: 'Alsancak, İzmir', lat: 38.4379, lng: 27.1545 },
    { name: 'Konak, İzmir', lat: 38.4189, lng: 27.1287 }
  ];

  const setManualLocation = (lat: number, lng: number, name: string) => {
    const newLocation = { lat, lng };
    setLocation(newLocation);
    setShowLocationPicker(false);
    
    // Convert to km if not already in km and set to 10km default for manual location
    const defaultKm = 10;
    setDistance([defaultKm]);
    setUnit('km');
    
    if (onDistanceChange) {
      onDistanceChange({
        lat,
        lng,
        radiusKm: defaultKm,
        radiusM: defaultKm * 1000
      });
    }
    
    toast({
      title: "Konum Seçildi",
      description: `${name} konumu seçildi - ${defaultKm}km çevrede arama aktif.`,
    });
  };

  const searchAddressLocation = async () => {
    if (!manualAddress.trim()) {
      toast({
        title: "Adres Gerekli",
        description: "Lütfen arama yapılacak adresi girin.",
        variant: "destructive",
      });
      return;
    }

    try {
      // Use a simple geocoding approach - in production you'd use a real geocoding service
      // For now, we'll set a default Istanbul location if the address contains "istanbul"
      const address = manualAddress.toLowerCase();
      let lat = 41.0082, lng = 28.9784; // Default Istanbul center
      
      if (address.includes('ankara')) {
        lat = 39.9208;
        lng = 32.8541;
      } else if (address.includes('izmir')) {
        lat = 38.4189;
        lng = 27.1287;
      } else if (address.includes('bursa')) {
        lat = 40.1885;
        lng = 29.0610;
      }

      setManualLocation(lat, lng, manualAddress);
      setManualAddress('');
    } catch (error) {
      toast({
        title: "Adres Bulunamadı",
        description: "Girilen adres bulunamadı. Lütfen farklı bir adres deneyin.",
        variant: "destructive",
      });
    }
  };

  const getLocationAndSearch = () => {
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
        const newLocation = { lat: latitude, lng: longitude };
        setLocation(newLocation);
        
        const radiusKm = unit === 'km' ? distance[0] : distance[0] / 1000;
        const radiusM = unit === 'm' ? distance[0] : distance[0] * 1000;
        
        if (onDistanceChange) {
          onDistanceChange({
            lat: latitude,
            lng: longitude,
            radiusKm,
            radiusM
          });
        }
        
        toast({
          title: "Konum Alındı",
          description: `${radiusKm}km çevrenizdeki işletmeler gösteriliyor.`,
        });
        
        setIsGettingLocation(false);
      },
      (error) => {
        toast({
          title: "Konum Alınamadı",
          description: "Lütfen konum iznini verin ve tekrar deneyin.",
          variant: "destructive",
        });
        setIsGettingLocation(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000 // 5 minutes
      }
    );
  };

  const handleDistanceChange = (newDistance: number[]) => {
    setDistance(newDistance);
    // Don't trigger immediate search, let user finish adjusting
  };

  const handleDistanceCommit = (newDistance: number[]) => {
    if (location && onDistanceChange) {
      const radiusKm = unit === 'km' ? newDistance[0] : newDistance[0] / 1000;
      const radiusM = unit === 'm' ? newDistance[0] : newDistance[0] * 1000;
      
      onDistanceChange({
        ...location,
        radiusKm,
        radiusM
      });
    }
  };

  const toggleUnit = () => {
    const newUnit = unit === 'm' ? 'km' : 'm';
    let newDistance: number;
    
    if (newUnit === 'km' && unit === 'm') {
      // Convert meters to km
      newDistance = Math.max(0.1, distance[0] / 1000);
    } else if (newUnit === 'm' && unit === 'km') {
      // Convert km to meters
      newDistance = Math.min(10000, distance[0] * 1000);
    } else {
      newDistance = distance[0];
    }
    
    setUnit(newUnit);
    setDistance([newDistance]);
    
    if (location && onDistanceChange) {
      const radiusKm = newUnit === 'km' ? newDistance : newDistance / 1000;
      const radiusM = newUnit === 'm' ? newDistance : newDistance * 1000;
      
      onDistanceChange({
        ...location,
        radiusKm,
        radiusM
      });
    }
  };

  const getSliderProps = () => {
    if (unit === 'km') {
      return {
        min: 0.1,
        max: 50,
        step: 0.1,
        formatValue: (val: number) => `${val}km`
      };
    } else {
      return {
        min: 100,
        max: 10000,
        step: 50,
        formatValue: (val: number) => `${val}m`
      };
    }
  };

  const sliderProps = getSliderProps();

  return (
    <Card className="w-full">
      <CardContent className="p-4">
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Circle className="h-5 w-5 text-primary" />
              <h3 className="font-medium text-gray-900">Mesafe Filtresi</h3>
            </div>
            {location && (
              <Badge variant="secondary" className="text-xs">
                <MapPin className="h-3 w-3 mr-1" />
                Konum Aktif
              </Badge>
            )}
          </div>

          {/* Location Buttons */}
          {!location && (
            <div className="space-y-2">
              <Button 
                onClick={getLocationAndSearch}
                disabled={isGettingLocation}
                className="w-full bg-primary hover:bg-blue-700 text-white"
                size="sm"
              >
                {isGettingLocation ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Konum Alınıyor...
                  </>
                ) : (
                  <>
                    <Navigation className="h-4 w-4 mr-2" />
                    Konumumu Al
                  </>
                )}
              </Button>
              
              <Button 
                onClick={() => setShowLocationPicker(!showLocationPicker)}
                variant="outline"
                className="w-full"
                size="sm"
              >
                <Target className="h-4 w-4 mr-2" />
                Konum Seç
              </Button>
            </div>
          )}

          {/* Location Picker */}
          {showLocationPicker && !location && (
            <div className="space-y-3 p-3 bg-gray-50 rounded-lg">
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-gray-900">Popüler Konumlar</h4>
                {commonLocations.map((loc) => (
                  <Button
                    key={loc.name}
                    variant="ghost"
                    size="sm"
                    onClick={() => setManualLocation(loc.lat, loc.lng, loc.name)}
                    className="w-full justify-start text-left h-auto p-2"
                  >
                    <MapPin className="h-3 w-3 mr-2 flex-shrink-0" />
                    <span className="text-xs">{loc.name}</span>
                  </Button>
                ))}
              </div>
              
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-gray-900">Manuel Adres</h4>
                <div className="flex space-x-2">
                  <Input
                    placeholder="Şehir veya adres girin (örn: Ankara)"
                    value={manualAddress}
                    onChange={(e) => setManualAddress(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && searchAddressLocation()}
                    className="flex-1 text-sm"
                  />
                  <Button
                    onClick={searchAddressLocation}
                    size="sm"
                    variant="outline"
                  >
                    <Search className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Distance Controls */}
          {location && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Arama Mesafesi</span>
                <div className="flex items-center space-x-2">
                  <span className="font-medium text-primary">
                    {sliderProps.formatValue(distance[0])}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={toggleUnit}
                    className="h-6 px-2 text-xs"
                  >
                    {unit === 'm' ? 'Metre' : 'KM'}
                  </Button>
                </div>
              </div>

              <div className="px-2">
                <Slider
                  value={distance}
                  onValueChange={handleDistanceChange}
                  onValueCommit={handleDistanceCommit}
                  min={sliderProps.min}
                  max={sliderProps.max}
                  step={sliderProps.step}
                  className="w-full"
                />
              </div>

              <div className="flex justify-between text-xs text-gray-500">
                <span>{sliderProps.formatValue(sliderProps.min)}</span>
                <span>{sliderProps.formatValue(sliderProps.max)}</span>
              </div>

              {/* Reset and Change Location Buttons */}
              <div className="flex space-x-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowLocationPicker(true);
                    setLocation(undefined);
                  }}
                  className="flex-1 text-xs text-blue-600 hover:text-blue-700"
                >
                  <Target className="h-3 w-3 mr-1" />
                  Konum Değiştir
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setLocation(undefined);
                    setShowLocationPicker(false);
                  }}
                  className="flex-1 text-xs text-gray-500 hover:text-gray-700"
                >
                  Sıfırla
                </Button>
              </div>
            </div>
          )}

          {/* Visual Indicator */}
          <div className="flex items-center justify-center p-2 bg-gray-50 rounded-lg">
            <div className="text-center">
              <Circle className="h-8 w-8 text-primary mx-auto mb-1" />
              <p className="text-xs text-gray-600">
                {location 
                  ? `Çevrenizde ${sliderProps.formatValue(distance[0])} mesafede arama`
                  : 'Konumunuzu alın ve çevrenizdeki işletmeleri görün'
                }
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}