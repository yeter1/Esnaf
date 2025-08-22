import {
  users,
  businesses,
  services,
  campaigns,
  appointments,
  chats,
  messages,
  reviews,
  type User,
  type UpsertUser,
  type Business,
  type Service,
  type Campaign,
  type Appointment,
  type Chat,
  type Message,
  type Review,
  type InsertBusiness,
  type InsertService,
  type InsertCampaign,
  type InsertAppointment,
  type InsertMessage,
  type InsertReview,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, asc, sql, ilike, gte, lte } from "drizzle-orm";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Business operations
  getBusinesses(params: {
    query?: string;
    category?: string;
    dutyFlag?: boolean;
    city?: string;
    district?: string;
    lat?: number;
    lng?: number;
    radiusKm?: number;
    limit?: number;
    offset?: number;
  }): Promise<{ businesses: Business[]; total: number }>;
  getBusiness(id: string): Promise<Business | undefined>;
  getBusinessWithDetails(id: string): Promise<{
    business: Business | undefined;
    services: Service[];
    campaigns: Campaign[];
    reviews: (Review & { userName: string })[];
  }>;
  createBusiness(business: InsertBusiness): Promise<Business>;
  updateBusiness(id: string, business: Partial<InsertBusiness>): Promise<Business | undefined>;
  getBusinessesByOwner(ownerId: string): Promise<Business[]>;
  
  // Service operations
  getServices(businessId: string): Promise<Service[]>;
  createService(service: InsertService): Promise<Service>;
  updateService(id: string, service: Partial<InsertService>): Promise<Service | undefined>;
  deleteService(id: string): Promise<void>;
  
  // Campaign operations
  getCampaigns(businessId: string): Promise<Campaign[]>;
  createCampaign(campaign: InsertCampaign): Promise<Campaign>;
  updateCampaign(id: string, campaign: Partial<InsertCampaign>): Promise<Campaign | undefined>;
  deleteCampaign(id: string): Promise<void>;
  
  // Appointment operations
  getAppointments(params: {
    businessId?: string;
    userId?: string;
    date?: string;
  }): Promise<Appointment[]>;
  createAppointment(appointment: InsertAppointment): Promise<Appointment>;
  updateAppointment(id: string, appointment: Partial<InsertAppointment>): Promise<Appointment | undefined>;
  
  // Messaging operations
  getOrCreateChat(businessId: string, customerId: string): Promise<Chat>;
  getChatsByUser(userId: string, role: 'customer' | 'business'): Promise<Chat[]>;
  getMessages(chatId: string): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  
  // Review operations
  getReviews(businessId: string): Promise<(Review & { userName: string })[]>;
  createReview(review: InsertReview): Promise<Review>;
  
  // Admin operations
  getAdminStats(): Promise<{
    totalBusinesses: number;
    pendingBusinesses: number;
    activeUsers: number;
    pendingReports: number;
  }>;
  getPendingBusinesses(): Promise<Business[]>;
  approveBusiness(businessId: string): Promise<void>;
  rejectBusiness(businessId: string): Promise<void>;
  getAllBusinessesForAdmin(): Promise<Business[]>;
  getAllUsers(): Promise<User[]>;
  
  // Dashboard operations
  getAppointmentsByBusiness(businessId: string): Promise<(Appointment & { customerName: string; serviceName: string })[]>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Business operations
  async getBusinesses(params: {
    query?: string;
    category?: string;
    dutyFlag?: boolean;
    city?: string;
    district?: string;
    lat?: number;
    lng?: number;
    radiusKm?: number;
    limit?: number;
    offset?: number;
  }): Promise<{ businesses: Business[]; total: number }> {
    let query = db.select().from(businesses);
    let countQuery = db.select({ count: sql<number>`count(*)` }).from(businesses);
    
    const conditions = [];
    
    if (params.query) {
      conditions.push(
        sql`(${businesses.name} ILIKE ${'%' + params.query + '%'} OR ${businesses.description} ILIKE ${'%' + params.query + '%'})`
      );
    }
    
    if (params.category && params.category !== 'all') {
      conditions.push(eq(businesses.category, params.category));
    }
    
    if (params.dutyFlag !== undefined) {
      conditions.push(eq(businesses.dutyFlag, params.dutyFlag));
    }
    
    if (params.city) {
      conditions.push(eq(businesses.city, params.city));
    }
    
    if (params.district) {
      conditions.push(eq(businesses.district, params.district));
    }
    
    if (params.lat && params.lng && params.radiusKm) {
      const distanceCondition = sql`(6371 * acos(cos(radians(${params.lat})) * cos(radians(${businesses.lat})) * cos(radians(${businesses.lng}) - radians(${params.lng})) + sin(radians(${params.lat})) * sin(radians(${businesses.lat})))) <= ${params.radiusKm}`;
      conditions.push(distanceCondition);
    }
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions));
      countQuery = countQuery.where(and(...conditions));
    }
    
    if (params.lat && params.lng) {
      query = query.orderBy(
        sql`(6371 * acos(cos(radians(${params.lat})) * cos(radians(${businesses.lat})) * cos(radians(${businesses.lng}) - radians(${params.lng})) + sin(radians(${params.lat})) * sin(radians(${businesses.lat}))))`
      );
    } else {
      query = query.orderBy(desc(businesses.createdAt));
    }
    
    if (params.limit) {
      query = query.limit(params.limit);
    }
    
    if (params.offset) {
      query = query.offset(params.offset);
    }
    
    const [businessesResult, countResult] = await Promise.all([
      query,
      countQuery
    ]);
    
    return {
      businesses: businessesResult,
      total: countResult[0]?.count || 0
    };
  }

  async getBusiness(id: string): Promise<Business | undefined> {
    const [business] = await db.select().from(businesses).where(eq(businesses.id, id));
    return business;
  }

  async getBusinessWithDetails(id: string): Promise<{
    business: Business | undefined;
    services: Service[];
    campaigns: Campaign[];
    reviews: (Review & { userName: string })[];
  }> {
    const [business, servicesResult, campaignsResult, reviewsResult] = await Promise.all([
      this.getBusiness(id),
      this.getServices(id),
      this.getCampaigns(id),
      this.getReviews(id),
    ]);

    return {
      business,
      services: servicesResult,
      campaigns: campaignsResult,
      reviews: reviewsResult,
    };
  }

  async createBusiness(business: InsertBusiness): Promise<Business> {
    const [result] = await db.insert(businesses).values(business).returning();
    return result;
  }

  async updateBusiness(id: string, business: Partial<InsertBusiness>): Promise<Business | undefined> {
    const [result] = await db
      .update(businesses)
      .set(business)
      .where(eq(businesses.id, id))
      .returning();
    return result;
  }

  async getBusinessesByOwner(ownerId: string): Promise<Business[]> {
    return await db.select().from(businesses).where(eq(businesses.ownerId, ownerId));
  }

  // Service operations
  async getServices(businessId: string): Promise<Service[]> {
    return await db.select().from(services).where(eq(services.businessId, businessId));
  }

  async createService(service: InsertService): Promise<Service> {
    const [result] = await db.insert(services).values(service).returning();
    return result;
  }

  async updateService(id: string, service: Partial<InsertService>): Promise<Service | undefined> {
    const [result] = await db
      .update(services)
      .set(service)
      .where(eq(services.id, id))
      .returning();
    return result;
  }

  async deleteService(id: string): Promise<void> {
    await db.delete(services).where(eq(services.id, id));
  }

  // Campaign operations
  async getCampaigns(businessId: string): Promise<Campaign[]> {
    return await db
      .select()
      .from(campaigns)
      .where(
        and(
          eq(campaigns.businessId, businessId),
          eq(campaigns.active, true)
        )
      )
      .orderBy(desc(campaigns.createdAt));
  }

  async createCampaign(campaign: InsertCampaign): Promise<Campaign> {
    const [result] = await db.insert(campaigns).values(campaign).returning();
    return result;
  }

  async updateCampaign(id: string, campaign: Partial<InsertCampaign>): Promise<Campaign | undefined> {
    const [result] = await db
      .update(campaigns)
      .set(campaign)
      .where(eq(campaigns.id, id))
      .returning();
    return result;
  }

  async deleteCampaign(id: string): Promise<void> {
    await db.delete(campaigns).where(eq(campaigns.id, id));
  }

  // Appointment operations
  async getAppointments(params: {
    businessId?: string;
    userId?: string;
    date?: string;
  }): Promise<Appointment[]> {
    const conditions = [];
    
    if (params.businessId) {
      conditions.push(eq(appointments.businessId, params.businessId));
    }
    
    if (params.userId) {
      conditions.push(eq(appointments.userId, params.userId));
    }
    
    if (params.date) {
      const startOfDay = new Date(params.date);
      const endOfDay = new Date(params.date);
      endOfDay.setDate(endOfDay.getDate() + 1);
      
      conditions.push(
        and(
          gte(appointments.slotAt, startOfDay),
          lte(appointments.slotAt, endOfDay)
        )
      );
    }
    
    let query = db.select().from(appointments);
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }
    
    return await query.orderBy(asc(appointments.slotAt));
  }

  async createAppointment(appointment: InsertAppointment): Promise<Appointment> {
    const [result] = await db.insert(appointments).values(appointment).returning();
    return result;
  }

  async updateAppointment(id: string, appointment: Partial<InsertAppointment>): Promise<Appointment | undefined> {
    const [result] = await db
      .update(appointments)
      .set(appointment)
      .where(eq(appointments.id, id))
      .returning();
    return result;
  }

  // Messaging operations
  async getOrCreateChat(businessId: string, customerId: string): Promise<Chat> {
    const [existingChat] = await db
      .select()
      .from(chats)
      .where(
        and(
          eq(chats.businessId, businessId),
          eq(chats.customerId, customerId)
        )
      );

    if (existingChat) {
      return existingChat;
    }

    const [newChat] = await db
      .insert(chats)
      .values({ businessId, customerId })
      .returning();

    return newChat;
  }

  async getChatsByUser(userId: string, role: 'customer' | 'business'): Promise<Chat[]> {
    if (role === 'customer') {
      return await db.select().from(chats).where(eq(chats.customerId, userId));
    } else {
      return await db.select().from(chats).where(eq(chats.businessId, userId));
    }
  }

  async getMessages(chatId: string): Promise<Message[]> {
    return await db
      .select()
      .from(messages)
      .where(eq(messages.chatId, chatId))
      .orderBy(asc(messages.createdAt));
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const [result] = await db.insert(messages).values(message).returning();
    return result;
  }

  // Review operations
  async getReviews(businessId: string): Promise<(Review & { userName: string })[]> {
    const result = await db
      .select({
        id: reviews.id,
        businessId: reviews.businessId,
        userId: reviews.userId,
        rating: reviews.rating,
        comment: reviews.comment,
        createdAt: reviews.createdAt,
        userName: sql<string>`COALESCE(${users.firstName} || ' ' || ${users.lastName}, ${users.email})`,
      })
      .from(reviews)
      .innerJoin(users, eq(reviews.userId, users.id))
      .where(eq(reviews.businessId, businessId))
      .orderBy(desc(reviews.createdAt))
      .limit(10);

    return result;
  }

  async createReview(review: InsertReview): Promise<Review> {
    const [result] = await db.insert(reviews).values(review).returning();
    return result;
  }

  // Admin operations
  async getAdminStats(): Promise<{
    totalBusinesses: number;
    pendingBusinesses: number;
    activeUsers: number;
    pendingReports: number;
  }> {
    const [totalBusinessesResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(businesses);
    
    const [pendingBusinessesResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(businesses)
      .where(eq(businesses.verified, false));
    
    const [activeUsersResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(users);

    return {
      totalBusinesses: totalBusinessesResult?.count || 0,
      pendingBusinesses: pendingBusinessesResult?.count || 0,
      activeUsers: activeUsersResult?.count || 0,
      pendingReports: 0 // Mock for now
    };
  }

  async getPendingBusinesses(): Promise<Business[]> {
    return await db
      .select()
      .from(businesses)
      .where(eq(businesses.verified, false))
      .orderBy(desc(businesses.createdAt));
  }

  async approveBusiness(businessId: string): Promise<void> {
    await db
      .update(businesses)
      .set({ verified: true })
      .where(eq(businesses.id, businessId));
  }

  async rejectBusiness(businessId: string): Promise<void> {
    await db
      .delete(businesses)
      .where(eq(businesses.id, businessId));
  }

  async getAllBusinessesForAdmin(): Promise<Business[]> {
    return await db
      .select()
      .from(businesses)
      .orderBy(desc(businesses.createdAt));
  }

  async getAllUsers(): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .orderBy(desc(users.createdAt));
  }

  // Dashboard operations
  async getAppointmentsByBusiness(businessId: string): Promise<(Appointment & { customerName: string; serviceName: string })[]> {
    const result = await db
      .select({
        id: appointments.id,
        businessId: appointments.businessId,
        userId: appointments.userId,
        serviceId: appointments.serviceId,
        slotAt: appointments.slotAt,
        status: appointments.status,
        notes: appointments.notes,
        createdAt: appointments.createdAt,
        customerName: sql<string>`COALESCE(${users.firstName} || ' ' || ${users.lastName}, ${users.email})`,
        serviceName: sql<string>`COALESCE(${services.name}, 'Genel Hizmet')`
      })
      .from(appointments)
      .leftJoin(users, eq(appointments.userId, users.id))
      .leftJoin(services, eq(appointments.serviceId, services.id))
      .where(eq(appointments.businessId, businessId))
      .orderBy(desc(appointments.slotAt));

    return result.map(row => ({
      ...row,
      customerName: row.customerName || 'Bilinmeyen',
      serviceName: row.serviceName || 'Genel Hizmet'
    }));
  }
}

export const storage = new DatabaseStorage();
