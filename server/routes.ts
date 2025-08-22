import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { 
  insertBusinessSchema,
  insertServiceSchema,
  insertCampaignSchema,
  insertAppointmentSchema,
  insertMessageSchema,
  insertReviewSchema 
} from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Search businesses
  app.get('/api/businesses/search', async (req, res) => {
    try {
      const query = req.query.q as string;
      const category = req.query.category as string;
      const dutyFlag = req.query.duty === '1' ? true : req.query.duty === '0' ? false : undefined;
      const city = req.query.city as string;
      const district = req.query.district as string;
      const lat = req.query.lat ? parseFloat(req.query.lat as string) : undefined;
      const lng = req.query.lng ? parseFloat(req.query.lng as string) : undefined;
      const radiusKm = req.query.radius_km ? parseFloat(req.query.radius_km as string) : 10;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
      const offset = req.query.offset ? parseInt(req.query.offset as string) : 0;

      const result = await storage.getBusinesses({
        query,
        category,
        dutyFlag,
        city,
        district,
        lat,
        lng,
        radiusKm,
        limit,
        offset
      });

      res.json(result);
    } catch (error) {
      console.error("Error searching businesses:", error);
      res.status(500).json({ message: "Failed to search businesses" });
    }
  });

  // Get business details
  app.get('/api/businesses/:id', async (req, res) => {
    try {
      const result = await storage.getBusinessWithDetails(req.params.id);
      
      if (!result.business) {
        return res.status(404).json({ message: "Business not found" });
      }

      res.json(result);
    } catch (error) {
      console.error("Error fetching business:", error);
      res.status(500).json({ message: "Failed to fetch business" });
    }
  });

  // Create business (protected)
  app.post('/api/businesses', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const businessData = insertBusinessSchema.parse({
        ...req.body,
        ownerId: userId
      });

      const business = await storage.createBusiness(businessData);
      res.status(201).json(business);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid business data", errors: error.errors });
      }
      console.error("Error creating business:", error);
      res.status(500).json({ message: "Failed to create business" });
    }
  });

  // Update business (protected)
  app.put('/api/businesses/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const business = await storage.getBusiness(req.params.id);
      
      if (!business || business.ownerId !== userId) {
        return res.status(404).json({ message: "Business not found or access denied" });
      }

      const updatedBusiness = await storage.updateBusiness(req.params.id, req.body);
      res.json(updatedBusiness);
    } catch (error) {
      console.error("Error updating business:", error);
      res.status(500).json({ message: "Failed to update business" });
    }
  });

  // Get user's businesses (protected)
  app.get('/api/businesses/owner/me', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const businesses = await storage.getBusinessesByOwner(userId);
      res.json(businesses);
    } catch (error) {
      console.error("Error fetching user businesses:", error);
      res.status(500).json({ message: "Failed to fetch businesses" });
    }
  });

  // Services management
  app.get('/api/businesses/:businessId/services', async (req, res) => {
    try {
      const services = await storage.getServices(req.params.businessId);
      res.json(services);
    } catch (error) {
      console.error("Error fetching services:", error);
      res.status(500).json({ message: "Failed to fetch services" });
    }
  });

  app.post('/api/businesses/:businessId/services', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const business = await storage.getBusiness(req.params.businessId);
      
      if (!business || business.ownerId !== userId) {
        return res.status(404).json({ message: "Business not found or access denied" });
      }

      const serviceData = insertServiceSchema.parse({
        ...req.body,
        businessId: req.params.businessId
      });

      const service = await storage.createService(serviceData);
      res.status(201).json(service);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid service data", errors: error.errors });
      }
      console.error("Error creating service:", error);
      res.status(500).json({ message: "Failed to create service" });
    }
  });

  // Campaigns management
  app.get('/api/businesses/:businessId/campaigns', async (req, res) => {
    try {
      const campaigns = await storage.getCampaigns(req.params.businessId);
      res.json(campaigns);
    } catch (error) {
      console.error("Error fetching campaigns:", error);
      res.status(500).json({ message: "Failed to fetch campaigns" });
    }
  });

  app.post('/api/businesses/:businessId/campaigns', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const business = await storage.getBusiness(req.params.businessId);
      
      if (!business || business.ownerId !== userId) {
        return res.status(404).json({ message: "Business not found or access denied" });
      }

      const campaignData = insertCampaignSchema.parse({
        ...req.body,
        businessId: req.params.businessId
      });

      const campaign = await storage.createCampaign(campaignData);
      res.status(201).json(campaign);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid campaign data", errors: error.errors });
      }
      console.error("Error creating campaign:", error);
      res.status(500).json({ message: "Failed to create campaign" });
    }
  });

  // Appointments
  app.get('/api/appointments', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const businessId = req.query.business_id as string;
      const date = req.query.date as string;

      const appointments = await storage.getAppointments({
        businessId,
        userId,
        date
      });

      res.json(appointments);
    } catch (error) {
      console.error("Error fetching appointments:", error);
      res.status(500).json({ message: "Failed to fetch appointments" });
    }
  });

  app.post('/api/appointments', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const appointmentData = insertAppointmentSchema.parse({
        ...req.body,
        userId
      });

      const appointment = await storage.createAppointment(appointmentData);
      res.status(201).json(appointment);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid appointment data", errors: error.errors });
      }
      console.error("Error creating appointment:", error);
      res.status(500).json({ message: "Failed to create appointment" });
    }
  });

  // Messaging
  app.get('/api/chats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const role = user.role === 'business' ? 'business' : 'customer';
      const chats = await storage.getChatsByUser(userId, role);
      res.json(chats);
    } catch (error) {
      console.error("Error fetching chats:", error);
      res.status(500).json({ message: "Failed to fetch chats" });
    }
  });

  app.get('/api/chats/:chatId/messages', isAuthenticated, async (req, res) => {
    try {
      const messages = await storage.getMessages(req.params.chatId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.post('/api/chats/:businessId/messages', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const chat = await storage.getOrCreateChat(req.params.businessId, userId);
      
      const messageData = insertMessageSchema.parse({
        chatId: chat.id,
        senderRole: user.role === 'business' ? 'business' : 'customer',
        body: req.body.body
      });

      const message = await storage.createMessage(messageData);
      res.status(201).json(message);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid message data", errors: error.errors });
      }
      console.error("Error creating message:", error);
      res.status(500).json({ message: "Failed to create message" });
    }
  });

  // Reviews
  app.get('/api/businesses/:businessId/reviews', async (req, res) => {
    try {
      const reviews = await storage.getReviews(req.params.businessId);
      res.json(reviews);
    } catch (error) {
      console.error("Error fetching reviews:", error);
      res.status(500).json({ message: "Failed to fetch reviews" });
    }
  });

  app.post('/api/businesses/:businessId/reviews', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const reviewData = insertReviewSchema.parse({
        ...req.body,
        businessId: req.params.businessId,
        userId
      });

      const review = await storage.createReview(reviewData);
      res.status(201).json(review);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid review data", errors: error.errors });
      }
      console.error("Error creating review:", error);
      res.status(500).json({ message: "Failed to create review" });
    }
  });

  // Business dashboard endpoints
  app.get('/api/businesses/:businessId/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const business = await storage.getBusiness(req.params.businessId);
      
      if (!business || business.ownerId !== userId) {
        return res.status(404).json({ message: "Business not found or access denied" });
      }

      // Mock stats for now - these would come from real analytics
      const stats = {
        views: Math.floor(Math.random() * 5000) + 1000,
        pendingAppointments: Math.floor(Math.random() * 10),
        unreadMessages: Math.floor(Math.random() * 5),
        averageRating: (Math.random() * 2 + 3).toFixed(1),
        totalReviews: Math.floor(Math.random() * 50) + 5
      };

      res.json({ stats });
    } catch (error) {
      console.error("Error fetching business stats:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  app.get('/api/businesses/:businessId/appointments', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const business = await storage.getBusiness(req.params.businessId);
      
      if (!business || business.ownerId !== userId) {
        return res.status(404).json({ message: "Business not found or access denied" });
      }

      const appointments = await storage.getAppointmentsByBusiness(req.params.businessId);
      res.json({ appointments });
    } catch (error) {
      console.error("Error fetching appointments:", error);
      res.status(500).json({ message: "Failed to fetch appointments" });
    }
  });

  // Admin panel endpoints
  app.get('/api/admin/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const stats = await storage.getAdminStats();
      res.json({ stats });
    } catch (error) {
      console.error("Error fetching admin stats:", error);
      res.status(500).json({ message: "Failed to fetch admin stats" });
    }
  });

  app.get('/api/admin/businesses/pending', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const businesses = await storage.getPendingBusinesses();
      res.json({ businesses });
    } catch (error) {
      console.error("Error fetching pending businesses:", error);
      res.status(500).json({ message: "Failed to fetch pending businesses" });
    }
  });

  app.post('/api/admin/businesses/:businessId/:action', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { businessId, action } = req.params;
      
      if (action === 'approve') {
        await storage.approveBusiness(businessId);
      } else if (action === 'reject') {
        await storage.rejectBusiness(businessId);
      } else {
        return res.status(400).json({ message: "Invalid action" });
      }

      res.json({ message: "Action completed successfully" });
    } catch (error) {
      console.error("Error processing business action:", error);
      res.status(500).json({ message: "Failed to process action" });
    }
  });

  app.get('/api/admin/businesses', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const businesses = await storage.getAllBusinessesForAdmin();
      res.json({ businesses });
    } catch (error) {
      console.error("Error fetching all businesses:", error);
      res.status(500).json({ message: "Failed to fetch businesses" });
    }
  });

  app.get('/api/admin/users', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const users = await storage.getAllUsers();
      res.json({ users });
    } catch (error) {
      console.error("Error fetching all users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.get('/api/admin/reports', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      // Mock reports for now
      const reports = [
        {
          id: '1',
          type: 'Uygunsuz yorum',
          businessName: 'Test İşletme',
          reporterName: 'Ahmet Y.',
          status: 'pending',
          createdAt: new Date().toISOString()
        }
      ];
      
      res.json({ reports });
    } catch (error) {
      console.error("Error fetching reports:", error);
      res.status(500).json({ message: "Failed to fetch reports" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
