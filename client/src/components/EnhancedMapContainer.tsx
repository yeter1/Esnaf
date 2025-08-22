import { useEffect, useRef } from "react";
import type { Business } from "@shared/schema";

interface EnhancedMapContainerProps {
  businesses: Business[];
  userLocation?: { lat: number; lng: number };
  radiusKm?: number;
  onBusinessClick?: (business: Business) => void;
  className?: string;
}

declare global {
  interface Window {
    L: any;
  }
}

export default function EnhancedMapContainer({ 
  businesses, 
  userLocation, 
  radiusKm,
  onBusinessClick, 
  className = "h-96 w-full rounded-lg" 
}: EnhancedMapContainerProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const circleRef = useRef<any>(null);

  useEffect(() => {
    if (!mapRef.current) return;

    const loadMap = () => {
      if (!window.L) {
        console.error("Leaflet not loaded");
        return;
      }

      // Initialize map
      const map = window.L.map(mapRef.current).setView([41.0082, 28.9784], 12); // Istanbul center

      // Add tile layer
      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
      }).addTo(map);

      mapInstanceRef.current = map;
      
      // Add markers for businesses
      addBusinessMarkers(map);
      
      // Add user location and radius circle
      if (userLocation) {
        addUserLocationAndCircle(map);
      }
    };

    if (window.L) {
      loadMap();
    } else {
      // Load Leaflet if not already loaded
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.7.1/dist/leaflet.css';
      document.head.appendChild(link);

      const script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.7.1/dist/leaflet.js';
      script.onload = loadMap;
      document.head.appendChild(script);
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (mapInstanceRef.current) {
      addBusinessMarkers(mapInstanceRef.current);
    }
  }, [businesses]);

  useEffect(() => {
    if (mapInstanceRef.current && userLocation) {
      addUserLocationAndCircle(mapInstanceRef.current);
    }
  }, [userLocation, radiusKm]);

  const addBusinessMarkers = (map: any) => {
    // Clear existing markers
    markersRef.current.forEach(marker => map.removeLayer(marker));
    markersRef.current = [];

    businesses.forEach((business) => {
      const lat = parseFloat(business.lat.toString());
      const lng = parseFloat(business.lng.toString());

      // Create custom icon based on category
      const iconColor = getCategoryColor(business.category);
      const customIcon = window.L.divIcon({
        html: `<div style="
          background-color: ${iconColor}; 
          width: 24px; 
          height: 24px; 
          border-radius: 50%; 
          border: 2px solid white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          color: white;
          font-weight: bold;
          box-shadow: 0 2px 4px rgba(0,0,0,0.3);
        ">${getCategoryIcon(business.category)}</div>`,
        className: 'custom-div-icon',
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      });

      const marker = window.L.marker([lat, lng], { icon: customIcon })
        .bindPopup(`
          <div class="p-3 min-w-[200px]">
            <h3 class="font-semibold text-gray-900 mb-1">${business.name}</h3>
            <p class="text-sm text-gray-600 mb-2">${business.category}</p>
            <p class="text-xs text-gray-500 mb-2">${business.address}</p>
            <p class="text-xs text-gray-500 mb-3">${business.district}, ${business.city}</p>
            <div class="flex space-x-2">
              ${business.dutyFlag ? '<span class="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">Nöbetçi</span>' : ''}
              ${business.verified ? '<span class="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">Doğrulandı</span>' : ''}
            </div>
            <button onclick="window.selectBusiness('${business.id}')" class="w-full mt-2 px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700">
              Detayları Gör
            </button>
          </div>
        `)
        .addTo(map);

      markersRef.current.push(marker);
    });

    // Set up business selection handler
    (window as any).selectBusiness = (businessId: string) => {
      const business = businesses.find(b => b.id === businessId);
      if (business && onBusinessClick) {
        onBusinessClick(business);
      }
    };

    // Fit map to show all markers
    if (businesses.length > 0) {
      const group = window.L.featureGroup(markersRef.current);
      if (userLocation && radiusKm) {
        // Include user location in bounds
        const userMarker = window.L.marker([userLocation.lat, userLocation.lng]);
        group.addLayer(userMarker);
        map.fitBounds(group.getBounds(), { padding: [20, 20] });
        map.removeLayer(userMarker);
      } else {
        map.fitBounds(group.getBounds(), { padding: [20, 20] });
      }
    }
  };

  const addUserLocationAndCircle = (map: any) => {
    if (!userLocation) return;

    // Remove existing circle
    if (circleRef.current) {
      map.removeLayer(circleRef.current);
    }

    // Add user location marker
    const userIcon = window.L.divIcon({
      html: `<div style="
        background-color: #3b82f6; 
        width: 20px; 
        height: 20px; 
        border-radius: 50%; 
        border: 4px solid white;
        box-shadow: 0 2px 8px rgba(59,130,246,0.4);
        animation: pulse 2s infinite;
      "></div>
      <style>
        @keyframes pulse {
          0% { box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.4); }
          70% { box-shadow: 0 0 0 10px rgba(59, 130, 246, 0); }
          100% { box-shadow: 0 0 0 0 rgba(59, 130, 246, 0); }
        }
      </style>`,
      className: 'user-location-icon',
      iconSize: [20, 20],
      iconAnchor: [10, 10]
    });

    window.L.marker([userLocation.lat, userLocation.lng], { icon: userIcon })
      .bindPopup(`
        <div class="text-center p-2">
          <div class="flex items-center justify-center mb-2">
            <div class="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
            <span class="font-medium">Konumunuz</span>
          </div>
          ${radiusKm ? `<p class="text-sm text-gray-600">${radiusKm}km çevrede arama</p>` : ''}
        </div>
      `)
      .addTo(map);

    // Add radius circle if specified
    if (radiusKm) {
      circleRef.current = window.L.circle([userLocation.lat, userLocation.lng], {
        color: '#3b82f6',
        fillColor: '#3b82f6',
        fillOpacity: 0.1,
        radius: radiusKm * 1000, // Convert km to meters
        weight: 2
      }).addTo(map);
    }

    // Center map on user location if no businesses
    if (businesses.length === 0) {
      map.setView([userLocation.lat, userLocation.lng], radiusKm ? Math.max(10, 15 - radiusKm) : 13);
    }
  };

  const getCategoryColor = (category: string): string => {
    const colors: { [key: string]: string } = {
      'Kuaförlük': '#8B5CF6',
      'Tesisatçı': '#06B6D4',
      'Elektrikçi': '#F59E0B', 
      'Oto Elektrik': '#F59E0B',
      'Eczane': '#10B981',
      'Tamirci': '#EF4444',
      'Temizlik Hizmeti': '#84CC16',
      'Marangoz': '#92400E',
      'Boyacılık': '#DC2626',
      'Terzilik': '#7C3AED'
    };
    return colors[category] || '#6B7280';
  };

  const getCategoryIcon = (category: string): string => {
    const icons: { [key: string]: string } = {
      'Kuaförlük': '✂',
      'Tesisatçı': '🔧',
      'Elektrikçi': '⚡',
      'Oto Elektrik': '🔌',
      'Eczane': '💊',
      'Tamirci': '🔨',
      'Temizlik Hizmeti': '🧹',
      'Marangoz': '🪚',
      'Boyacılık': '🎨',
      'Terzilik': '🧵'
    };
    return icons[category] || '📍';
  };

  return <div ref={mapRef} className={className} />;
}