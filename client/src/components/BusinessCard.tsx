import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Phone, MessageSquare, Navigation, Calendar, MapPin, Star } from "lucide-react";
import { Link } from "wouter";
import AppointmentModal from "./AppointmentModal";
import type { Business } from "@shared/schema";

interface BusinessCardProps {
  business: Business;
  distance?: number;
  onClick?: () => void;
}

export default function BusinessCard({ business, distance, onClick }: BusinessCardProps) {
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);

  const handlePhoneCall = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (business.phone) {
      window.location.href = `tel:${business.phone}`;
    }
  };

  const handleWhatsApp = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (business.whatsapp) {
      const message = encodeURIComponent("Merhaba, RUTPLAN üzerinden ulaşıyorum.");
      window.open(`https://wa.me/${business.whatsapp}?text=${message}`, '_blank');
    }
  };

  const handleDirections = (e: React.MouseEvent) => {
    e.stopPropagation();
    window.open(`https://maps.google.com/?q=${business.lat},${business.lng}`, '_blank');
  };

  const handleAppointment = (e: React.MouseEvent) => {
    e.stopPropagation();
    setAppointmentModalOpen(true);
  };

  // Check if business is currently open (simplified logic)
  const isOpen = () => {
    // This is a simplified check - in a real app, you'd parse openHours JSON
    const now = new Date();
    const currentHour = now.getHours();
    return currentHour >= 9 && currentHour < 18; // Assume 9-18 business hours
  };

  const businessIsOpen = isOpen();

  return (
    <>
      <Card 
        className="hover:shadow-md transition-shadow cursor-pointer"
        onClick={onClick}
      >
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <h3 className="font-semibold text-gray-900">{business.name}</h3>
                {business.dutyFlag && (
                  <Badge variant="destructive" className="text-xs">
                    NÖBETÇİ
                  </Badge>
                )}
                {business.verified && (
                  <Badge className="bg-green-100 text-green-800 text-xs">
                    ✓ Doğrulandı
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground mb-1">{business.category}</p>
              <p className="text-xs text-gray-600 flex items-center space-x-1">
                <MapPin className="h-3 w-3" />
                <span>
                  {business.district}, {business.city}
                  {distance && distance > 0 && ` • ${distance.toFixed(1)} km`}
                </span>
              </p>
            </div>
            <div className="text-right">
              <div className="flex items-center space-x-1 text-yellow-500 mb-1">
                <Star className="h-4 w-4 fill-current" />
                <span className="text-sm font-medium text-gray-900">4.8</span>
                <span className="text-xs text-gray-500">(127)</span>
              </div>
              <p className={`text-xs font-medium ${
                businessIsOpen ? 'text-secondary' : 'text-red-600'
              }`}>
                {businessIsOpen ? '🕐 Açık' : '🕐 Kapalı'}
              </p>
            </div>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <Button 
              size="sm"
              onClick={handlePhoneCall}
              disabled={!business.phone}
              className="bg-primary text-white hover:bg-blue-700 text-xs"
            >
              <Phone className="h-3 w-3 mr-1" />
              Ara
            </Button>
            
            <Button 
              size="sm"
              onClick={handleWhatsApp}
              disabled={!business.whatsapp}
              className="bg-green-600 text-white hover:bg-green-700 text-xs"
            >
              <MessageSquare className="h-3 w-3 mr-1" />
              WhatsApp
            </Button>
            
            <Button 
              size="sm"
              variant="outline"
              onClick={handleDirections}
              className="text-xs"
            >
              <Navigation className="h-3 w-3 mr-1" />
              Tarif
            </Button>
            
            <Button 
              size="sm"
              onClick={handleAppointment}
              disabled={!businessIsOpen}
              className="bg-orange-500 text-white hover:bg-orange-600 disabled:bg-gray-400 disabled:cursor-not-allowed text-xs"
            >
              <Calendar className="h-3 w-3 mr-1" />
              Randevu
            </Button>
          </div>

          {/* Business profile link */}
          <div className="mt-2 pt-2 border-t border-gray-100">
            <Link 
              href={`/business/${business.id}`}
              className="text-sm text-primary hover:text-blue-700 hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              Detayları Görüntüle →
            </Link>
          </div>
        </CardContent>
      </Card>

      <AppointmentModal
        open={appointmentModalOpen}
        onOpenChange={setAppointmentModalOpen}
        business={business}
        services={[]} // Services will be loaded in the modal
      />
    </>
  );
}
