import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import BusinessCard from "./BusinessCard";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { Business } from "@shared/schema";

interface SearchParams {
  query?: string;
  category?: string;
  dutyFlag?: boolean;
  city?: string;
  district?: string;
  lat?: number;
  lng?: number;
  radiusKm?: number;
}

interface BusinessListProps {
  searchParams?: SearchParams;
  onBusinessClick?: (business: Business) => void;
}

export default function BusinessList({ searchParams = {}, onBusinessClick }: BusinessListProps) {
  const [sortBy, setSortBy] = useState('distance');
  const { toast } = useToast();

  // Build query parameters
  const queryParams = new URLSearchParams();
  
  if (searchParams.query) queryParams.set('q', searchParams.query);
  if (searchParams.category) queryParams.set('category', searchParams.category);
  if (searchParams.dutyFlag !== undefined) queryParams.set('duty', searchParams.dutyFlag ? '1' : '0');
  if (searchParams.city) queryParams.set('city', searchParams.city);
  if (searchParams.district) queryParams.set('district', searchParams.district);
  if (searchParams.lat) queryParams.set('lat', searchParams.lat.toString());
  if (searchParams.lng) queryParams.set('lng', searchParams.lng.toString());
  if (searchParams.radiusKm) queryParams.set('radius_km', searchParams.radiusKm.toString());
  queryParams.set('limit', '50');

  const { data: searchResults, isLoading, error, refetch } = useQuery({
    queryKey: ['/api/businesses/search', queryParams.toString()],
    enabled: true,
  });

  // No authentication required for business browsing - removed unauthorized error handling

  // Calculate distances for sorting
  const businessesWithDistance = (searchResults?.businesses || []).map((business: Business) => {
    if (searchParams.lat && searchParams.lng) {
      const lat1 = searchParams.lat;
      const lng1 = searchParams.lng;
      const lat2 = parseFloat(business.lat.toString());
      const lng2 = parseFloat(business.lng.toString());
      
      // Haversine formula
      const R = 6371; // Earth's radius in kilometers
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLng = (lng2 - lng1) * Math.PI / 180;
      const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                Math.sin(dLng / 2) * Math.sin(dLng / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const distance = R * c;
      
      return { ...business, distance };
    }
    return { ...business, distance: 0 };
  }) || [];

  // Sort businesses
  const sortedBusinesses = [...businessesWithDistance].sort((a, b) => {
    switch (sortBy) {
      case 'distance':
        return (a.distance || 0) - (b.distance || 0);
      case 'name':
        return a.name.localeCompare(b.name, 'tr');
      case 'rating':
        // For now, sort by created date as we don't have ratings calculated
        return new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime();
      default:
        return 0;
    }
  });

  if (isLoading) {
    return (
      <div className="order-1 lg:order-2">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-10 w-40" />
          </div>
          <div className="space-y-4 max-h-[500px] overflow-y-auto">
            {Array.from({ length: 5 }).map((_, i) => (
              <Card key={i} className="p-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-5 w-48" />
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-4 w-36" />
                    </div>
                    <div className="space-y-1">
                      <Skeleton className="h-4 w-16" />
                      <Skeleton className="h-4 w-12" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <Skeleton className="h-9" />
                    <Skeleton className="h-9" />
                    <Skeleton className="h-9" />
                    <Skeleton className="h-9" />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error && !isUnauthorizedError(error as Error)) {
    return (
      <div className="order-1 lg:order-2">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-red-600 mb-4">İşletmeler yüklenemedi.</p>
              <button 
                onClick={() => refetch()}
                className="text-primary hover:text-blue-700"
              >
                Tekrar Dene
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const businessCount = searchResults?.total || businessesWithDistance.length;

  return (
    <div className="order-1 lg:order-2">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">
            {businessCount} işletme bulundu
          </h2>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="distance">Mesafeye Göre</SelectItem>
              <SelectItem value="rating">Puana Göre</SelectItem>
              <SelectItem value="name">Ada Göre</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <div className="space-y-4 max-h-[500px] overflow-y-auto">
          {sortedBusinesses.length > 0 ? (
            sortedBusinesses.map((business) => (
              <BusinessCard 
                key={business.id} 
                business={business} 
                distance={business.distance}
                onClick={() => onBusinessClick && onBusinessClick(business)}
              />
            ))
          ) : (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-8">
                  <p className="text-gray-500 mb-2">Aradığınız kriterlere uygun işletme bulunamadı.</p>
                  <p className="text-sm text-gray-400">Arama kriterlerinizi genişletmeyi deneyin.</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
