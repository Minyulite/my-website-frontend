import type { z } from 'zod';
import type { portfolioSchema } from '../../shared/portfolio.js';

export type Portfolio = z.infer<typeof portfolioSchema>;
export type Database = {
  public: {
    Tables: {
      portfolio: {
        Row: { id: number; content: Portfolio; version: number; updated_at: string };
        Insert: { id: number; content: Portfolio; version?: number; updated_at?: string };
        Update: { content?: Portfolio; version?: number };
        Relationships: [];
      };
      admins: {
        Row: { user_id: string };
        Insert: { user_id: string };
        Update: { user_id?: string };
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
  };
};
