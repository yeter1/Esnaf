import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MapPin, Users, Calendar, MessageCircle } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-2 mb-6">
              <MapPin className="text-primary text-4xl" />
              <h1 className="text-4xl font-bold text-gray-900">RUTPLAN</h1>
            </div>
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
              Yakınımdaki esnafları keşfet, randevu al, hizmet bul. 
              Türkiye'nin yerel işletme keşif platformu.
            </p>
            <div className="space-y-4 sm:space-y-0 sm:space-x-4 sm:flex sm:justify-center">
              <Button 
                size="lg" 
                className="bg-primary text-white hover:bg-blue-700"
                onClick={() => window.location.href = '/api/login'}
              >
                Hemen Başla
              </Button>
              <Button 
                variant="outline" 
                size="lg"
                onClick={() => window.location.href = '/api/login'}
              >
                İşletme Kaydı
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Neden RUTPLAN?
            </h2>
            <p className="text-lg text-gray-600">
              Yerel işletmelerle bağlantı kurmanın en kolay yolu
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <Card>
              <CardContent className="p-6 text-center">
                <MapPin className="h-12 w-12 text-primary mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Konum Bazlı Keşif</h3>
                <p className="text-gray-600">
                  Yakınınızdaki esnafları harita üzerinde görün ve mesafe bazlı arayın
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 text-center">
                <Calendar className="h-12 w-12 text-secondary mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Kolay Randevu</h3>
                <p className="text-gray-600">
                  Müsait saatleri görün ve tek tıkla randevu alın
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 text-center">
                <MessageCircle className="h-12 w-12 text-accent mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Anlık Mesajlaşma</h3>
                <p className="text-gray-600">
                  İşletmelerle doğrudan mesajlaşın ve sorularınızı sorun
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 text-center">
                <Users className="h-12 w-12 text-purple-600 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Güvenilir Yorumlar</h3>
                <p className="text-gray-600">
                  Gerçek müşteri deneyimlerini okuyun ve değerlendirin
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-primary py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Hemen Keşfetmeye Başlayın
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            Binlerce yerel işletme sizi bekliyor
          </p>
          <Button 
            size="lg" 
            variant="secondary"
            onClick={() => window.location.href = '/api/login'}
          >
            Ücretsiz Hesap Oluştur
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <MapPin className="text-primary text-xl" />
                <span className="text-xl font-bold">RUTPLAN</span>
              </div>
              <p className="text-gray-400 text-sm">
                Yakınımdaki esnafları keşfet, randevu al, hizmet bul.
              </p>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4">Hızlı Linkler</h3>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">İşletme Kaydı</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Nasıl Çalışır?</a></li>
                <li><a href="#" className="hover:text-white transition-colors">SSS</a></li>
                <li><a href="#" className="hover:text-white transition-colors">İletişim</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4">Kategoriler</h3>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">Kuaför & Berber</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Tesisatçı</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Elektrikçi</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Eczane</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4">İletişim</h3>
              <ul className="space-y-2 text-sm text-gray-400">
                <li>📧 info@rutplan.com</li>
                <li>📞 0850 XXX XX XX</li>
                <li>📍 Ankara, Türkiye</li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-sm text-gray-400">
            <p>&copy; 2024 RUTPLAN. Tüm hakları saklıdır.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
