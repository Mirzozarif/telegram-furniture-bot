import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";

// Import database functions
import type { } from "./db";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  leads: router({
    list: publicProcedure.query(async () => {
      const { getAllLeads } = await import("./db");
      return await getAllLeads(100, 0);
    }),
    getByStatus: publicProcedure
      .input((val: any) => val as { status: string })
      .query(async ({ input }) => {
        const { getLeadsByStatus } = await import("./db");
        return await getLeadsByStatus(input.status as any, 50);
      }),
    updateStatus: publicProcedure
      .input((val: any) => val as { telegramUserId: number; status: string })
      .mutation(async ({ input }) => {
        const { updateLead } = await import("./db");
        await updateLead(input.telegramUserId, { status: input.status as any });
        return { success: true };
      }),
    updateStatusById: publicProcedure
      .input((val: any) => val as { id: number; status: string })
      .mutation(async ({ input }) => {
        const { updateLeadById } = await import("./db");
        await updateLeadById(input.id, { status: input.status as any });
        return { success: true };
      }),
    getById: publicProcedure
      .input((val: any) => val as { id: number })
      .query(async ({ input }) => {
        const { getLeadById } = await import("./db");
        return await getLeadById(input.id);
      }),
  }),

  conversations: router({
    getHistory: publicProcedure
      .input((val: any) => val as { leadId: number })
      .query(async ({ input }) => {
        const { getConversationHistory } = await import("./db");
        return await getConversationHistory(input.leadId, 100);
      }),
  }),

  botConfig: router({
    getAll: publicProcedure.query(async () => {
      const { getAllBotConfigs } = await import("./db");
      return await getAllBotConfigs();
    }),
    get: publicProcedure
      .input((val: any) => val as { key: string })
      .query(async ({ input }) => {
        const { getBotConfig } = await import("./db");
        return await getBotConfig(input.key);
      }),
    set: publicProcedure
      .input((val: any) => val as { key: string; value: string; description?: string })
      .mutation(async ({ input }) => {
        const { setBotConfig } = await import("./db");
        await setBotConfig(input.key, input.value, input.description);
        return { success: true };
      }),
  }),

  monitoredChannels: router({
    list: publicProcedure.query(async () => {
      const { getMonitoredChannels } = await import("./db");
      return await getMonitoredChannels(true);
    }),
    add: publicProcedure
      .input((val: any) => val as { channelUsername: string; channelName: string; channelUrl?: string; country?: string; category?: string })
      .mutation(async ({ input }) => {
        const { addMonitoredChannel } = await import("./db");
        await addMonitoredChannel(input.channelUsername, input.channelName, input.channelUrl, input.country, input.category);
        return { success: true };
      }),
    delete: publicProcedure
      .input((val: any) => val as { id: number })
      .mutation(async ({ input }) => {
        const { deleteMonitoredChannel } = await import("./db");
        await deleteMonitoredChannel(input.id);
        return { success: true };
      }),
    update: publicProcedure
      .input((val: any) => val as { id: number; isActive?: boolean; channelName?: string; channelUrl?: string; country?: string; category?: string })
      .mutation(async ({ input }) => {
        const { updateMonitoredChannel } = await import("./db");
        const { id, ...updates } = input;
        await updateMonitoredChannel(id, updates);
        return { success: true };
      }),
  }),

  trends: router({
    recent: publicProcedure.query(async () => {
      const { getRecentTrends } = await import("./db");
      return await getRecentTrends(50);
    }),
  }),

  notifications: router({
    unread: publicProcedure.query(async () => {
      const { getUnreadNotifications } = await import("./db");
      return await getUnreadNotifications(50);
    }),
    markAsRead: publicProcedure
      .input((val: any) => val as { notificationId: number })
      .mutation(async ({ input }) => {
        const { markNotificationAsRead } = await import("./db");
        await markNotificationAsRead(input.notificationId);
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
