import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { 
  Shield, 
  Users, 
  Store, 
  AlertTriangle, 
  CheckCircle, 
  XCircle,
  BarChart3,
  Trash2,
  Eye
} from "lucide-react";
import type { Business, User, Review } from "@shared/schema";

export default function Admin() {
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("overview");

  // Fetch admin statistics
  const { data: statsData, isLoading: statsLoading, error: statsError } = useQuery({
    queryKey: ['/api/admin/stats'],
    enabled: isAuthenticated && user?.role === 'admin',
  });

  // Fetch businesses pending verification
  const { data: pendingBusinesses, isLoading: pendingLoading } = useQuery({
    queryKey: ['/api/admin/businesses/pending'],
    enabled: isAuthenticated && user?.role === 'admin',
  });

  // Fetch recent reports
  const { data: reportsData } = useQuery({
    queryKey: ['/api/admin/reports'],
    enabled: isAuthenticated && user?.role === 'admin',
  });

  // Fetch all businesses for management
  const { data: allBusinessesData } = useQuery({
    queryKey: ['/api/admin/businesses'],
    enabled: isAuthenticated && user?.role === 'admin' && activeTab === 'businesses',
  });

  // Fetch all users for management
  const { data: allUsersData } = useQuery({
    queryKey: ['/api/admin/users'],
    enabled: isAuthenticated && user?.role === 'admin' && activeTab === 'users',
  });

  // Handle unauthorized error
  useEffect(() => {
    if (statsError && isUnauthorizedError(statsError as Error)) {
      toast({
        title: "Oturum Kapalı",
        description: "Tekrar giriş yapılıyor...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [statsError, toast]);

  // Redirect to home if not authenticated or not admin
  useEffect(() => {
    if (!isLoading && (!isAuthenticated || user?.role !== 'admin')) {
      toast({
        title: "Erişim Engellendi",
        description: "Bu sayfaya erişim yetkiniz bulunmamaktadır.",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/";
      }, 1000);
      return;
    }
  }, [isAuthenticated, isLoading, user, toast]);

  // Approve/reject business mutation
  const businessActionMutation = useMutation({
    mutationFn: async (data: { businessId: string; action: 'approve' | 'reject' }) => {
      return await apiRequest(`/api/admin/businesses/${data.businessId}/${data.action}`, {
        method: 'POST',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/businesses/pending'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] });
      toast({
        title: "Başarılı",
        description: "İşletme durumu güncellendi",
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
        description: "İşlem gerçekleştirilemedi",
        variant: "destructive",
      });
    },
  });

  if (isLoading || statsLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || user?.role !== 'admin') {
    return null; // Will redirect via useEffect
  }

  const stats = statsData?.stats || {
    totalBusinesses: 0,
    pendingBusinesses: 0,
    activeUsers: 0,
    pendingReports: 0
  };

  const pending = pendingBusinesses?.businesses || [];
  const reports = reportsData?.reports || [];
  const businesses = allBusinessesData?.businesses || [];
  const users = allUsersData?.users || [];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Admin Paneli</h1>
              <p className="text-gray-600">Sistem yönetimi ve moderasyon</p>
            </div>
            <Button variant="outline" onClick={() => window.location.href = '/'}>
              Ana Sayfa
            </Button>
          </div>
        </div>
      </div>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4 mb-8">
            <TabsTrigger value="overview">Genel Bakış</TabsTrigger>
            <TabsTrigger value="businesses">İşletmeler</TabsTrigger>
            <TabsTrigger value="users">Kullanıcılar</TabsTrigger>
            <TabsTrigger value="reports">Raporlar</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Toplam İşletme</CardTitle>
                  <Store className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.totalBusinesses}</div>
                  <p className="text-xs text-muted-foreground">Kayıtlı işletme</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Bekleyen Onaylar</CardTitle>
                  <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.pendingBusinesses}</div>
                  <p className="text-xs text-muted-foreground">İşletme doğrulaması</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Aktif Kullanıcılar</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.activeUsers}</div>
                  <p className="text-xs text-muted-foreground">Son 30 gün</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Bekleyen Raporlar</CardTitle>
                  <Shield className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.pendingReports}</div>
                  <p className="text-xs text-muted-foreground">İnceleme bekliyor</p>
                </CardContent>
              </Card>
            </div>

            {/* Pending Approvals and Recent Reports */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <Card>
                <CardHeader>
                  <CardTitle>Bekleyen İşletme Onayları</CardTitle>
                </CardHeader>
                <CardContent>
                  {pending.length > 0 ? (
                    <div className="space-y-4">
                      {pending.slice(0, 5).map((business: any) => (
                        <div key={business.id} className="flex items-center justify-between py-3 border-b last:border-b-0">
                          <div>
                            <p className="font-medium">{business.name}</p>
                            <p className="text-sm text-gray-600">{business.category} • {business.city}/{business.district}</p>
                          </div>
                          <div className="space-x-2">
                            <Button 
                              size="sm" 
                              onClick={() => businessActionMutation.mutate({ businessId: business.id, action: 'approve' })}
                              disabled={businessActionMutation.isPending}
                            >
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Onayla
                            </Button>
                            <Button 
                              size="sm" 
                              variant="destructive"
                              onClick={() => businessActionMutation.mutate({ businessId: business.id, action: 'reject' })}
                              disabled={businessActionMutation.isPending}
                            >
                              <XCircle className="h-3 w-3 mr-1" />
                              Reddet
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-gray-500 py-8">Bekleyen onay bulunmuyor.</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Son Raporlar</CardTitle>
                </CardHeader>
                <CardContent>
                  {reports.length > 0 ? (
                    <div className="space-y-4">
                      {reports.slice(0, 5).map((report: any) => (
                        <div key={report.id} className="border rounded-lg p-4">
                          <div className="flex items-start justify-between mb-2">
                            <p className="font-medium text-sm">{report.type}</p>
                            <Badge variant={report.status === 'pending' ? 'default' : report.status === 'reviewing' ? 'secondary' : 'outline'}>
                              {report.status === 'pending' && 'Yeni'}
                              {report.status === 'reviewing' && 'İncelemede'}
                              {report.status === 'resolved' && 'Çözüldü'}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-600 mb-3">
                            İşletme: {report.businessName}<br/>
                            Raporlayan: {report.reporterName}
                          </p>
                          <div className="space-x-2">
                            <Button size="sm" variant="outline">
                              <Eye className="h-3 w-3 mr-1" />
                              İncele
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-gray-500 py-8">Rapor bulunmuyor.</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="businesses" className="space-y-6">
            <BusinessesManagement businesses={businesses} />
          </TabsContent>

          <TabsContent value="users" className="space-y-6">
            <UsersManagement users={users} />
          </TabsContent>

          <TabsContent value="reports" className="space-y-6">
            <ReportsManagement reports={reports} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

// Businesses Management Component
function BusinessesManagement({ businesses }: { businesses: Business[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>İşletme Yönetimi</CardTitle>
      </CardHeader>
      <CardContent>
        {businesses.length > 0 ? (
          <div className="space-y-4">
            {businesses.map((business) => (
              <div key={business.id} className="flex items-center justify-between py-3 border-b last:border-b-0">
                <div>
                  <p className="font-medium">{business.name}</p>
                  <p className="text-sm text-gray-600">{business.category} • {business.city}/{business.district}</p>
                  <div className="flex items-center space-x-2 mt-1">
                    {business.verified && <Badge variant="secondary">Doğrulandı</Badge>}
                    {business.dutyFlag && <Badge variant="destructive">Nöbetçi</Badge>}
                  </div>
                </div>
                <div className="space-x-2">
                  <Button size="sm" variant="outline">
                    <Eye className="h-3 w-3 mr-1" />
                    Görüntüle
                  </Button>
                  <Button size="sm" variant="destructive">
                    <Trash2 className="h-3 w-3 mr-1" />
                    Sil
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-gray-500 py-8">İşletme bulunmuyor.</p>
        )}
      </CardContent>
    </Card>
  );
}

// Users Management Component
function UsersManagement({ users }: { users: User[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Kullanıcı Yönetimi</CardTitle>
      </CardHeader>
      <CardContent>
        {users.length > 0 ? (
          <div className="space-y-4">
            {users.map((user) => (
              <div key={user.id} className="flex items-center justify-between py-3 border-b last:border-b-0">
                <div>
                  <p className="font-medium">{user.firstName} {user.lastName}</p>
                  <p className="text-sm text-gray-600">{user.email}</p>
                  <Badge variant={user.role === 'admin' ? 'default' : user.role === 'business' ? 'secondary' : 'outline'}>
                    {user.role === 'admin' && 'Admin'}
                    {user.role === 'business' && 'İşletme'}
                    {user.role === 'customer' && 'Müşteri'}
                  </Badge>
                </div>
                <div className="space-x-2">
                  <Button size="sm" variant="outline">
                    <Eye className="h-3 w-3 mr-1" />
                    Görüntüle
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-gray-500 py-8">Kullanıcı bulunmuyor.</p>
        )}
      </CardContent>
    </Card>
  );
}

// Reports Management Component
function ReportsManagement({ reports }: { reports: any[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Rapor Yönetimi</CardTitle>
      </CardHeader>
      <CardContent>
        {reports.length > 0 ? (
          <div className="space-y-4">
            {reports.map((report) => (
              <div key={report.id} className="border rounded-lg p-4">
                <div className="flex items-start justify-between mb-2">
                  <p className="font-medium">{report.type}</p>
                  <Badge variant={report.status === 'pending' ? 'default' : report.status === 'reviewing' ? 'secondary' : 'outline'}>
                    {report.status === 'pending' && 'Bekliyor'}
                    {report.status === 'reviewing' && 'İncelemede'}
                    {report.status === 'resolved' && 'Çözüldü'}
                  </Badge>
                </div>
                <p className="text-sm text-gray-600 mb-3">
                  İşletme: {report.businessName}<br/>
                  Raporlayan: {report.reporterName}<br/>
                  Tarih: {new Date(report.createdAt).toLocaleDateString('tr-TR')}
                </p>
                <div className="space-x-2">
                  <Button size="sm" variant="outline">
                    <Eye className="h-3 w-3 mr-1" />
                    Detaylar
                  </Button>
                  <Button size="sm">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Çöz
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-gray-500 py-8">Rapor bulunmuyor.</p>
        )}
      </CardContent>
    </Card>
  );
}
