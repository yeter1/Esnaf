import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarIcon, Clock, X } from "lucide-react";
import { format, addDays, isSameDay } from "date-fns";
import { tr } from "date-fns/locale";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { Business, Service } from "@shared/schema";

interface AppointmentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  business: Business;
  services: Service[];
}

interface TimeSlot {
  time: string;
  available: boolean;
}

export default function AppointmentModal({ 
  open, 
  onOpenChange, 
  business, 
  services: propServices 
}: AppointmentModalProps) {
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [selectedService, setSelectedService] = useState<string>("general");
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [note, setNote] = useState("");
  const [calendarOpen, setCalendarOpen] = useState(false);
  
  const { toast } = useToast();
  const { user } = useAuth();

  // Load services if not provided
  const { data: servicesData, isLoading: servicesLoading } = useQuery({
    queryKey: ['/api/businesses', business.id, 'services'],
    enabled: open && propServices.length === 0,
  });

  const services = propServices.length > 0 ? propServices : (servicesData || []);

  // Load existing appointments for the selected date
  const { data: appointments, isLoading: appointmentsLoading } = useQuery({
    queryKey: ['/api/appointments', { business_id: business.id, date: selectedDate?.toISOString().split('T')[0] }],
    enabled: open && !!selectedDate,
  });

  // Create appointment mutation
  const createAppointmentMutation = useMutation({
    mutationFn: async (appointmentData: {
      businessId: string;
      serviceId?: string;
      slotAt: string;
      note?: string;
    }) => {
      await apiRequest('POST', '/api/appointments', appointmentData);
    },
    onSuccess: () => {
      toast({
        title: "Randevu Talebi Gönderildi",
        description: "Randevu talebiniz işletmeye iletildi. Onay bekliyor.",
      });
      
      // Invalidate appointments cache
      queryClient.invalidateQueries({ queryKey: ['/api/appointments'] });
      
      // Reset form and close modal
      resetForm();
      onOpenChange(false);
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
        description: "Randevu oluşturulurken bir hata oluştu.",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setSelectedDate(undefined);
    setSelectedService("general");
    setSelectedTime("");
    setNote("");
    setCalendarOpen(false);
  };

  // Reset form when modal closes
  useEffect(() => {
    if (!open) {
      resetForm();
    }
  }, [open]);

  // Generate available time slots
  const generateTimeSlots = (): TimeSlot[] => {
    const slots: TimeSlot[] = [];
    const existingAppointments = appointments || [];
    
    // Generate slots from 9 AM to 6 PM with 1-hour intervals
    for (let hour = 9; hour < 18; hour++) {
      const time = `${hour.toString().padStart(2, '0')}:00`;
      const slotDateTime = selectedDate ? 
        new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate(), hour, 0) : 
        null;
      
      const isBooked = slotDateTime && existingAppointments.some((apt: any) => 
        isSameDay(new Date(apt.slotAt), slotDateTime) &&
        new Date(apt.slotAt).getHours() === hour
      );
      
      slots.push({
        time,
        available: !isBooked
      });
    }
    
    return slots;
  };

  const timeSlots = selectedDate ? generateTimeSlots() : [];

  const handleSubmit = () => {
    // Check if user is authenticated for appointment booking
    if (!user) {
      toast({
        title: "Giriş Yapın",
        description: "Randevu almak için giriş yapmanız gerekiyor.",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 1000);
      return;
    }

    if (!selectedDate || !selectedTime) {
      toast({
        title: "Eksik Bilgi",
        description: "Lütfen tarih ve saat seçin.",
        variant: "destructive",
      });
      return;
    }

    const [hours, minutes] = selectedTime.split(':').map(Number);
    const appointmentDateTime = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(), 
      selectedDate.getDate(),
      hours,
      minutes
    );

    createAppointmentMutation.mutate({
      businessId: business.id,
      serviceId: selectedService === "general" ? undefined : selectedService,
      slotAt: appointmentDateTime.toISOString(),
      note: note || undefined,
    });
  };

  const minDate = new Date();
  const maxDate = addDays(new Date(), 30); // 30 days ahead

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            Randevu Al
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Business Info */}
          <Card>
            <CardContent className="pt-4">
              <h3 className="font-medium text-gray-900">{business.name}</h3>
              <p className="text-sm text-gray-600">{business.category}</p>
              <p className="text-xs text-gray-500">{business.district}, {business.city}</p>
            </CardContent>
          </Card>

          {/* Service Selection */}
          <div className="space-y-2">
            <Label>Hizmet Seçin (İsteğe Bağlı)</Label>
            {servicesLoading ? (
              <Skeleton className="h-10 w-full" />
            ) : (
              <Select value={selectedService} onValueChange={setSelectedService}>
                <SelectTrigger>
                  <SelectValue placeholder="Hizmet seçin..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">Genel Randevu</SelectItem>
                  {services.map((service) => (
                    <SelectItem key={service.id} value={service.id}>
                      {service.title} 
                      {service.priceMin && service.priceMax && (
                        <span className="text-sm text-gray-500 ml-2">
                          ({service.priceMin}-{service.priceMax} TL)
                        </span>
                      )}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Date Selection */}
          <div className="space-y-2">
            <Label>Tarih Seçin</Label>
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-start text-left font-normal"
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {selectedDate ? (
                    format(selectedDate, "dd MMMM yyyy", { locale: tr })
                  ) : (
                    "Tarih seçin..."
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => {
                    setSelectedDate(date);
                    setSelectedTime(""); // Reset time when date changes
                    setCalendarOpen(false);
                  }}
                  disabled={(date) => date < minDate || date > maxDate}
                  locale={tr}
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Time Selection */}
          {selectedDate && (
            <div className="space-y-2">
              <Label className="flex items-center space-x-2">
                <Clock className="h-4 w-4" />
                <span>Saat Seçin</span>
              </Label>
              
              {appointmentsLoading ? (
                <div className="grid grid-cols-3 gap-2">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="h-10" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {timeSlots.map((slot) => (
                    <Button
                      key={slot.time}
                      variant={selectedTime === slot.time ? "default" : "outline"}
                      size="sm"
                      disabled={!slot.available}
                      onClick={() => setSelectedTime(slot.time)}
                      className={
                        !slot.available 
                          ? "bg-gray-100 text-gray-400 cursor-not-allowed" 
                          : selectedTime === slot.time
                          ? "bg-primary text-white"
                          : ""
                      }
                    >
                      {slot.time}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Note */}
          <div className="space-y-2">
            <Label htmlFor="note">Not (İsteğe Bağlı)</Label>
            <Textarea
              id="note"
              placeholder="Randevu ile ilgili notunuzu yazabilirsiniz..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
            />
          </div>
          
          {/* Action Buttons */}
          <div className="flex space-x-3 pt-4">
            <Button 
              variant="outline" 
              className="flex-1"
              onClick={() => onOpenChange(false)}
              disabled={createAppointmentMutation.isPending}
            >
              İptal
            </Button>
            <Button 
              className="flex-1 bg-primary hover:bg-blue-700"
              onClick={handleSubmit}
              disabled={createAppointmentMutation.isPending || !selectedDate || !selectedTime}
            >
              {createAppointmentMutation.isPending ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Gönderiliyor...
                </>
              ) : (
                "Randevu Al"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
