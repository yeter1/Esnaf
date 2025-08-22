import { useEffect, useRef } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { MapPin } from "lucide-react";
import type { Business } from "@shared/schema";

// Leaflet imports - we'll load these from CDN
declare global {
  interface Window {
    L: any;
  }
}

interface MapContainerProps {
  businesses?: Business[];
  center?: [number, number];
  onBusinessClick?: (business: Business) => void;
}

export default function MapContainer({ 
  businesses = [], 
  center = [39.92, 32.85],
  onBusinessClick 
}: MapContainerProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersLayerRef = useRef<any>(null);

  // Load Leaflet CSS and JS
  useEffect(() => {
    // Add Leaflet CSS if not already added
    if (!document.querySelector('link[href*="leaflet"]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    // Load Leaflet JS if not already loaded
    if (!window.L) {
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.onload = () => {
        initializeMap();
      };
      document.head.appendChild(script);
    } else {
      initializeMap();
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
      }
    };
  }, []);

  // Update map markers when businesses change
  useEffect(() => {
    if (mapInstanceRef.current && markersLayerRef.current) {
      updateMarkers();
    }
  }, [businesses]);

  // Update map center when center prop changes
  useEffect(() => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView(center, mapInstanceRef.current.getZoom());
    }
  }, [center]);

  const initializeMap = () => {
    if (!mapRef.current || !window.L) return;

    // Initialize map
    mapInstanceRef.current = window.L.map(mapRef.current).setView(center, 12);

    // Add tile layer
    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(mapInstanceRef.current);

    // Create markers layer
    markersLayerRef.current = window.L.layerGroup().addTo(mapInstanceRef.current);

    // Add initial markers
    updateMarkers();
  };

  const updateMarkers = () => {
    if (!markersLayerRef.current || !window.L) return;

    // Clear existing markers
    markersLayerRef.current.clearLayers();

    // Add business markers
    businesses.forEach(business => {
      const lat = parseFloat(business.lat.toString());
      const lng = parseFloat(business.lng.toString());

      if (isNaN(lat) || isNaN(lng)) return;

      // Create custom marker icon
      const icon = window.L.divIcon({
        html: `<div class="bg-primary text-white rounded-full w-8 h-8 flex items-center justify-center text-xs font-bold shadow-lg border-2 border-white">${business.category.charAt(0)}</div>`,
        className: 'custom-marker',
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });

      const marker = window.L.marker([lat, lng], { icon })
        .bindPopup(`
          <div class="p-2 min-w-[200px]">
            <h3 class="font-semibold text-gray-900">${business.name}</h3>
            <p class="text-sm text-gray-600 mb-1">${business.category}</p>
            <p class="text-xs text-gray-500 mb-2">${business.address || ''}</p>
            ${business.dutyFlag ? '<span class="text-xs bg-red-100 text-red-800 px-2 py-1 rounded-full font-medium">NÖBETÇİ</span>' : ''}
            ${business.verified ? '<span class="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full font-medium ml-1">✓ Doğrulandı</span>' : ''}
          </div>
        `)
        .addTo(markersLayerRef.current);

      // Add click event
      if (onBusinessClick) {
        marker.on('click', () => {
          onBusinessClick(business);
        });
      }
    });
  };

  const addUserLocationMarker = (lat: number, lng: number) => {
    if (!markersLayerRef.current || !window.L) return;

    // Add user location marker
    const userIcon = window.L.divIcon({
      html: '<div class="bg-blue-500 rounded-full w-4 h-4 border-2 border-white shadow-lg animate-pulse"></div>',
      className: 'user-location-marker',
      iconSize: [16, 16],
      iconAnchor: [8, 8]
    });

    window.L.marker([lat, lng], { icon: userIcon })
      .bindPopup('<div class="p-2"><strong>Konumunuz</strong></div>')
      .addTo(markersLayerRef.current);
  };

  // Expose method to add user location marker
  useEffect(() => {
    (window as any).addUserLocationMarker = addUserLocationMarker;
  }, []);

  return (
    <div className="order-2 lg:order-1">
      <Card className="overflow-hidden">
        <CardHeader className="bg-gray-50 border-b">
          <CardTitle className="text-lg flex items-center space-x-2">
            <MapPin className="text-primary h-5 w-5" />
            <span>Harita Görünümü</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div 
            ref={mapRef} 
            className="h-96 lg:h-[500px] w-full"
            style={{ minHeight: '400px' }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
