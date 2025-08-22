import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { 
  Store, 
  Users, 
  Calendar, 
  MessageSquare, 
  Star, 
  Eye, 
  Settings, 
  Plus,
  Clock,
  Phone,
  MapPin,
  Edit,
  Save,
  X
} from "lucide-react";
import type { Business, Service, Appointment, Message, Review } from "@shared/schema";

export default function Dashboard() {
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("overview");
  const [editingBusiness, setEditingBusiness] = useState<string | null>(null);

  // Fetch user's businesses
  const { data: businessesData, isLoading: businessesLoading, error: businessesError } = useQuery({
    queryKey: ['/api/businesses/owner/me'],
    enabled: isAuthenticated,
  });

  // Fetch dashboard stats for first business
  const firstBusinessId = businessesData?.businesses?.[0]?.id;
  const { data: statsData } = useQuery({
    queryKey: ['/api/businesses', firstBusinessId, 'stats'],
    enabled: !!firstBusinessId,
  });

  // Fetch appointments for first business
  const { data: appointmentsData } = useQuery({
    queryKey: ['/api/businesses', firstBusinessId, 'appointments'],
    enabled: !!firstBusinessId,
  });

  // Handle unauthorized error
  useEffect(() => {
    if ((businessesError || statsData) && isUnauthorizedError(businessesError as Error)) {
      toast({
        title: "Oturum Kapalı",
        description: "Tekrar giriş yapılıyor...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [businessesError, toast]);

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

  // Update business mutation
  const updateBusinessMutation = useMutation({
    mutationFn: async (data: { id: string; updates: Partial<Business> }) => {
      return await apiRequest(`/api/businesses/${data.id}`, {
        method: 'PUT',
        body: JSON.stringify(data.updates),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/businesses/owner/me'] });
      setEditingBusiness(null);
      toast({
        title: "Başarılı",
        description: "İşletme bilgileri güncellendi",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
        toast({
          title: "Oturum Kapalı",
          description: "Tekrar giriş yapılıyor...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Hata",
        description: "İşletme bilgileri güncellenemedi",
        variant: "destructive",
      });
    },
  });

  if (isLoading || businessesLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null; // Will redirect via useEffect
  }

  const businesses = businessesData?.businesses || [];
  const firstBusiness = businesses[0];
  const stats = statsData?.stats || {
    views: 0,
    pendingAppointments: 0,
    unreadMessages: 0,
    averageRating: 0,
    totalReviews: 0
  };
  const appointments = appointmentsData?.appointments || [];

  if (businesses.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-white border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center py-4">
              <h1 className="text-2xl font-bold text-gray-900">İşletme Paneli</h1>
            </div>
          </div>
        </div>
        
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <Store className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h2 className="text-xl font-medium text-gray-900 mb-2">Henüz İşletmeniz Yok</h2>
                <p className="text-gray-600 mb-6">
                  İşletmenizi kaydedin ve müşterilerinizle buluşun.
                </p>
                <Button onClick={() => setActiveTab("add-business")}>
                  <Plus className="h-4 w-4 mr-2" />
                  İşletme Ekle
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">İşletme Paneli</h1>
              <p className="text-gray-600">{firstBusiness?.name}</p>
            </div>
            <Button variant="outline" onClick={() => window.location.href = '/'}>
              Ana Sayfa
            </Button>
          </div>
        </div>
      </div>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-5 mb-8">
            <TabsTrigger value="overview">Genel Bakış</TabsTrigger>
            <TabsTrigger value="business">İşletme</TabsTrigger>
            <TabsTrigger value="services">Hizmetler</TabsTrigger>
            <TabsTrigger value="appointments">Randevular</TabsTrigger>
            <TabsTrigger value="messages">Mesajlar</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Görüntülenme</CardTitle>
                  <Eye className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.views.toLocaleString()}</div>
                  <p className="text-xs text-muted-foreground">Bu ay</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Bekleyen Randevular</CardTitle>
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.pendingAppointments}</div>
                  <p className="text-xs text-muted-foreground">Onay bekliyor</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Yeni Mesajlar</CardTitle>
                  <MessageSquare className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.unreadMessages}</div>
                  <p className="text-xs text-muted-foreground">Okunmamış</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Ortalama Puan</CardTitle>
                  <Star className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.averageRating.toFixed(1)}</div>
                  <p className="text-xs text-muted-foreground">{stats.totalReviews} değerlendirme</p>
                </CardContent>
              </Card>
            </div>

            {/* Recent Appointments */}
            <Card>
              <CardHeader>
                <CardTitle>Son Randevular</CardTitle>
              </CardHeader>
              <CardContent>
                {appointments.length > 0 ? (
                  <div className="space-y-4">
                    {appointments.slice(0, 5).map((appointment: any) => (
                      <div key={appointment.id} className="flex items-center justify-between py-2 border-b last:border-b-0">
                        <div>
                          <p className="font-medium">{appointment.customerName}</p>
                          <p className="text-sm text-gray-600">{appointment.serviceName}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm">{new Date(appointment.appointmentDate).toLocaleDateString('tr-TR')}</p>
                          <Badge variant={
                            appointment.status === 'pending' ? 'default' :
                            appointment.status === 'confirmed' ? 'secondary' :
                            appointment.status === 'done' ? 'outline' : 'destructive'
                          }>
                            {appointment.status === 'pending' && 'Bekliyor'}
                            {appointment.status === 'confirmed' && 'Onaylandı'}
                            {appointment.status === 'done' && 'Tamamlandı'}
                            {appointment.status === 'declined' && 'Reddedildi'}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-gray-500 py-8">Henüz randevu bulunmuyor.</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="business" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>İşletme Bilgileri</CardTitle>
              </CardHeader>
              <CardContent>
                {firstBusiness && (
                  <div className="space-y-4">
                    {editingBusiness === firstBusiness.id ? (
                      <BusinessEditForm 
                        business={firstBusiness}
                        onSave={(updates) => updateBusinessMutation.mutate({ id: firstBusiness.id, updates })}
                        onCancel={() => setEditingBusiness(null)}
                        isLoading={updateBusinessMutation.isPending}
                      />
                    ) : (
                      <BusinessDisplay 
                        business={firstBusiness}
                        onEdit={() => setEditingBusiness(firstBusiness.id)}
                      />
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="services" className="space-y-6">
            <ServicesManagement businessId={firstBusiness?.id} />
          </TabsContent>

          <TabsContent value="appointments" className="space-y-6">
            <AppointmentsManagement businessId={firstBusiness?.id} />
          </TabsContent>

          <TabsContent value="messages" className="space-y-6">
            <MessagesManagement businessId={firstBusiness?.id} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

// Business Display Component
function BusinessDisplay({ business, onEdit }: { business: Business; onEdit: () => void }) {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="text-lg font-medium">{business.name}</h3>
          <p className="text-gray-600">{business.category}</p>
        </div>
        <Button variant="outline" size="sm" onClick={onEdit}>
          <Edit className="h-4 w-4 mr-2" />
          Düzenle
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label className="text-sm font-medium text-gray-700">Adres</Label>
          <p className="mt-1 text-sm text-gray-900">{business.address}</p>
        </div>
        <div>
          <Label className="text-sm font-medium text-gray-700">Şehir/İlçe</Label>
          <p className="mt-1 text-sm text-gray-900">{business.city} / {business.district}</p>
        </div>
        <div>
          <Label className="text-sm font-medium text-gray-700">Telefon</Label>
          <p className="mt-1 text-sm text-gray-900">{business.phone || 'Belirtilmemiş'}</p>
        </div>
        <div>
          <Label className="text-sm font-medium text-gray-700">WhatsApp</Label>
          <p className="mt-1 text-sm text-gray-900">{business.whatsapp || 'Belirtilmemiş'}</p>
        </div>
        <div className="md:col-span-2">
          <Label className="text-sm font-medium text-gray-700">Açıklama</Label>
          <p className="mt-1 text-sm text-gray-900">{business.description || 'Açıklama eklenmemiş'}</p>
        </div>
      </div>
    </div>
  );
}

// Business Edit Form Component
function BusinessEditForm({ 
  business, 
  onSave, 
  onCancel, 
  isLoading 
}: { 
  business: Business; 
  onSave: (updates: Partial<Business>) => void; 
  onCancel: () => void; 
  isLoading: boolean;
}) {
  const [formData, setFormData] = useState({
    name: business.name,
    category: business.category,
    description: business.description || '',
    address: business.address || '',
    city: business.city || '',
    district: business.district || '',
    phone: business.phone || '',
    whatsapp: business.whatsapp || '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="name">İşletme Adı</Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />
        </div>
        <div>
          <Label htmlFor="category">Kategori</Label>
          <Input
            id="category"
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            required
          />
        </div>
        <div>
          <Label htmlFor="phone">Telefon</Label>
          <Input
            id="phone"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          />
        </div>
        <div>
          <Label htmlFor="whatsapp">WhatsApp</Label>
          <Input
            id="whatsapp"
            value={formData.whatsapp}
            onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
          />
        </div>
        <div>
          <Label htmlFor="city">Şehir</Label>
          <Input
            id="city"
            value={formData.city}
            onChange={(e) => setFormData({ ...formData, city: e.target.value })}
          />
        </div>
        <div>
          <Label htmlFor="district">İlçe</Label>
          <Input
            id="district"
            value={formData.district}
            onChange={(e) => setFormData({ ...formData, district: e.target.value })}
          />
        </div>
        <div className="md:col-span-2">
          <Label htmlFor="address">Adres</Label>
          <Input
            id="address"
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
          />
        </div>
        <div className="md:col-span-2">
          <Label htmlFor="description">Açıklama</Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            rows={3}
          />
        </div>
      </div>
      
      <div className="flex space-x-2">
        <Button type="submit" disabled={isLoading}>
          <Save className="h-4 w-4 mr-2" />
          {isLoading ? 'Kaydediliyor...' : 'Kaydet'}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          <X className="h-4 w-4 mr-2" />
          İptal
        </Button>
      </div>
    </form>
  );
}

// Services Management Component
function ServicesManagement({ businessId }: { businessId?: string }) {
  if (!businessId) {
    return <p className="text-center text-gray-500">İşletme seçilmemiş.</p>;
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <CardTitle>Hizmetler</CardTitle>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Hizmet Ekle
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-center text-gray-500 py-8">Hizmet yönetimi geliştirilmekte...</p>
      </CardContent>
    </Card>
  );
}

// Appointments Management Component
function AppointmentsManagement({ businessId }: { businessId?: string }) {
  if (!businessId) {
    return <p className="text-center text-gray-500">İşletme seçilmemiş.</p>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Randevu Yönetimi</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-center text-gray-500 py-8">Randevu yönetimi geliştirilmekte...</p>
      </CardContent>
    </Card>
  );
}

// Messages Management Component
function MessagesManagement({ businessId }: { businessId?: string }) {
  if (!businessId) {
    return <p className="text-center text-gray-500">İşletme seçilmemiş.</p>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Mesaj Yönetimi</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-center text-gray-500 py-8">Mesaj yönetimi geliştirilmekte...</p>
      </CardContent>
    </Card>
  );
}
