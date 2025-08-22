import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import Header from "@/components/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Phone, MessageSquare, Navigation, Calendar, Star, MapPin } from "lucide-react";
import AppointmentModal from "@/components/AppointmentModal";
import { useState } from "react";

export default function Business() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Oturum Kapalı",
        description: "Giriş yapmak için yönlendiriliyorsunuz...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  const { data: businessData, isLoading: isBusinessLoading, error } = useQuery({
    queryKey: ['/api/businesses', id],
    enabled: !!id && isAuthenticated,
  });

  // Handle unauthorized error
  useEffect(() => {
    if (error && isUnauthorizedError(error as Error)) {
      toast({
        title: "Oturum Kapalı",
        description: "Tekrar giriş yapılıyor...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [error, toast]);

  if (isLoading || isBusinessLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-gray-600">Yükleniyor...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null; // Will redirect via useEffect
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-red-600 mb-4">İşletme bilgileri yüklenemedi.</p>
                <Button onClick={() => window.location.href = '/'}>
                  Ana Sayfaya Dön
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!businessData?.business) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-gray-600 mb-4">İşletme bulunamadı.</p>
                <Button onClick={() => window.location.href = '/'}>
                  Ana Sayfaya Dön
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const { business, services, campaigns, reviews } = businessData;

  const handlePhoneCall = () => {
    if (business.phone) {
      window.location.href = `tel:${business.phone}`;
    }
  };

  const handleWhatsApp = () => {
    if (business.whatsapp) {
      const message = encodeURIComponent("Merhaba, RUTPLAN üzerinden ulaşıyorum.");
      window.open(`https://wa.me/${business.whatsapp}?text=${message}`, '_blank');
    }
  };

  const handleDirections = () => {
    window.open(`https://maps.google.com/?q=${business.lat},${business.lng}`, '_blank');
  };

  const averageRating = reviews.length > 0 
    ? reviews.reduce((acc, review) => acc + review.rating, 0) / reviews.length 
    : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Business Header */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-2">
                  <CardTitle className="text-2xl">{business.name}</CardTitle>
                  {business.dutyFlag && (
                    <Badge variant="destructive">NÖBETÇİ</Badge>
                  )}
                  {business.verified && (
                    <Badge className="bg-green-100 text-green-800">✓ Doğrulandı</Badge>
                  )}
                </div>
                <p className="text-gray-600 mb-2">{business.category}</p>
                <p className="text-sm text-gray-500 flex items-center space-x-1 mb-4">
                  <MapPin className="h-4 w-4" />
                  <span>{business.address}, {business.district}, {business.city}</span>
                </p>
                {business.description && (
                  <p className="text-gray-700">{business.description}</p>
                )}
              </div>
              <div className="text-right">
                {reviews.length > 0 && (
                  <div className="flex items-center space-x-1 text-yellow-500 mb-2">
                    <Star className="h-5 w-5 fill-current" />
                    <span className="text-lg font-medium text-gray-900">
                      {averageRating.toFixed(1)}
                    </span>
                    <span className="text-sm text-gray-500">({reviews.length})</span>
                  </div>
                )}
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Action Buttons */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Button 
                onClick={handlePhoneCall}
                disabled={!business.phone}
                className="bg-primary text-white hover:bg-blue-700"
              >
                <Phone className="h-4 w-4 mr-2" />
                Ara
              </Button>
              <Button 
                onClick={handleWhatsApp}
                disabled={!business.whatsapp}
                className="bg-green-600 text-white hover:bg-green-700"
              >
                <MessageSquare className="h-4 w-4 mr-2" />
                WhatsApp
              </Button>
              <Button 
                onClick={handleDirections}
                variant="outline"
              >
                <Navigation className="h-4 w-4 mr-2" />
                Tarif
              </Button>
              <Button 
                onClick={() => setAppointmentModalOpen(true)}
                className="bg-orange-500 text-white hover:bg-orange-600"
              >
                <Calendar className="h-4 w-4 mr-2" />
                Randevu
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Services */}
          <Card>
            <CardHeader>
              <CardTitle>Hizmetler</CardTitle>
            </CardHeader>
            <CardContent>
              {services.length > 0 ? (
                <div className="space-y-4">
                  {services.map((service) => (
                    <div key={service.id} className="border-b border-gray-100 pb-4 last:border-b-0 last:pb-0">
                      <h4 className="font-medium text-gray-900">{service.title}</h4>
                      {service.description && (
                        <p className="text-sm text-gray-600 mt-1">{service.description}</p>
                      )}
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-sm text-gray-500">
                          {service.durationMin} dakika
                        </span>
                        {service.priceMin && service.priceMax && (
                          <span className="text-sm font-medium text-primary">
                            {service.priceMin}-{service.priceMax} TL
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-4">Henüz hizmet eklenmemiş.</p>
              )}
            </CardContent>
          </Card>

          {/* Campaigns & Reviews */}
          <div className="space-y-6">
            {/* Campaigns */}
            {campaigns.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Kampanyalar</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {campaigns.map((campaign) => (
                      <div key={campaign.id} className="bg-purple-50 p-3 rounded-lg">
                        <h4 className="font-medium text-purple-900">{campaign.title}</h4>
                        <p className="text-sm text-purple-700 mt-1">
                          {campaign.type === 'percent' && `%${campaign.value} İndirim`}
                          {campaign.type === 'amount' && `${campaign.value} TL İndirim`}
                          {campaign.type === 'code' && `Kod: ${campaign.code}`}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Reviews */}
            <Card>
              <CardHeader>
                <CardTitle>Yorumlar</CardTitle>
              </CardHeader>
              <CardContent>
                {reviews.length > 0 ? (
                  <div className="space-y-4">
                    {reviews.slice(0, 3).map((review) => (
                      <div key={review.id} className="border-b border-gray-100 pb-4 last:border-b-0 last:pb-0">
                        <div className="flex items-start justify-between mb-2">
                          <span className="font-medium text-gray-900">{review.userName}</span>
                          <div className="flex items-center">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`h-4 w-4 ${
                                  i < review.rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        {review.comment && (
                          <p className="text-sm text-gray-600">{review.comment}</p>
                        )}
                        <p className="text-xs text-gray-400 mt-2">
                          {new Date(review.createdAt!).toLocaleDateString('tr-TR')}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-4">Henüz yorum yapılmamış.</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <AppointmentModal
        open={appointmentModalOpen}
        onOpenChange={setAppointmentModalOpen}
        business={business}
        services={services}
      />
    </div>
  );
}
