export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      attachments: {
        Row: {
          created_at: string;
          file_name: string;
          id: string;
          mime_type: string;
          size_bytes: number;
          source: string;
          storage_path: string;
          task_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          file_name: string;
          id?: string;
          mime_type: string;
          size_bytes: number;
          source?: string;
          storage_path: string;
          task_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          file_name?: string;
          id?: string;
          mime_type?: string;
          size_bytes?: number;
          source?: string;
          storage_path?: string;
          task_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "attachments_task_id_user_id_fkey";
            columns: ["task_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      calendar_accounts: {
        Row: {
          created_at: string;
          external_account: string;
          id: string;
          last_synced_at: string | null;
          provider: string;
          status: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          external_account: string;
          id?: string;
          last_synced_at?: string | null;
          provider: string;
          status?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          external_account?: string;
          id?: string;
          last_synced_at?: string | null;
          provider?: string;
          status?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "calendar_accounts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      calendar_events: {
        Row: {
          all_day: boolean;
          calendar_id: string;
          ends_at: string;
          etag: string | null;
          external_id: string;
          html_link: string | null;
          id: string;
          response_status: string | null;
          starts_at: string;
          status: string;
          title: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          all_day?: boolean;
          calendar_id: string;
          ends_at: string;
          etag?: string | null;
          external_id: string;
          html_link?: string | null;
          id?: string;
          response_status?: string | null;
          starts_at: string;
          status?: string;
          title?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          all_day?: boolean;
          calendar_id?: string;
          ends_at?: string;
          etag?: string | null;
          external_id?: string;
          html_link?: string | null;
          id?: string;
          response_status?: string | null;
          starts_at?: string;
          status?: string;
          title?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "calendar_events_calendar_id_user_id_fkey";
            columns: ["calendar_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "calendars";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      calendar_outbox: {
        Row: {
          attempts: number;
          created_at: string;
          id: string;
          last_error: string | null;
          operation: string;
          payload: NonNullable<Json>;
          processed_at: string | null;
          status: string;
          task_id: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          attempts?: number;
          created_at?: string;
          id?: string;
          last_error?: string | null;
          operation: string;
          payload?: NonNullable<Json>;
          processed_at?: string | null;
          status?: string;
          task_id?: string | null;
          user_id: string;
        };
        Update: {
          attempts?: number;
          created_at?: string;
          id?: string;
          last_error?: string | null;
          operation?: string;
          payload?: NonNullable<Json>;
          processed_at?: string | null;
          status?: string;
          task_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "calendar_outbox_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      calendar_secrets: {
        Row: {
          account_id: string;
          vault_secret_id: string;
        };
        ComputedFields: never;
        Insert: {
          account_id: string;
          vault_secret_id: string;
        };
        Update: {
          account_id?: string;
          vault_secret_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "calendar_secrets_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: true;
            referencedRelation: "calendar_accounts";
            referencedColumns: ["id"];
          },
        ];
      };
      calendar_sync_state: {
        Row: {
          calendar_id: string;
          channel_expires_at: string | null;
          channel_id: string | null;
          channel_resource_id: string | null;
          sync_token: string | null;
        };
        ComputedFields: never;
        Insert: {
          calendar_id: string;
          channel_expires_at?: string | null;
          channel_id?: string | null;
          channel_resource_id?: string | null;
          sync_token?: string | null;
        };
        Update: {
          calendar_id?: string;
          channel_expires_at?: string | null;
          channel_id?: string | null;
          channel_resource_id?: string | null;
          sync_token?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "calendar_sync_state_calendar_id_fkey";
            columns: ["calendar_id"];
            isOneToOne: true;
            referencedRelation: "calendars";
            referencedColumns: ["id"];
          },
        ];
      };
      calendars: {
        Row: {
          account_id: string;
          color: string | null;
          external_id: string;
          id: string;
          name: string;
          user_id: string;
          visible: boolean;
          write_back: boolean;
        };
        ComputedFields: never;
        Insert: {
          account_id: string;
          color?: string | null;
          external_id: string;
          id?: string;
          name: string;
          user_id: string;
          visible?: boolean;
          write_back?: boolean;
        };
        Update: {
          account_id?: string;
          color?: string | null;
          external_id?: string;
          id?: string;
          name?: string;
          user_id?: string;
          visible?: boolean;
          write_back?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "calendars_account_id_user_id_fkey";
            columns: ["account_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "calendar_accounts";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      idempotency_keys: {
        Row: {
          created_at: string;
          expires_at: string;
          key: string;
          response: Json | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          expires_at?: string;
          key: string;
          response?: Json | null;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          expires_at?: string;
          key?: string;
          response?: Json | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "idempotency_keys_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      inbound_email_addresses: {
        Row: {
          created_at: string;
          revoked_at: string | null;
          target: string;
          token: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          revoked_at?: string | null;
          target?: string;
          token: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          revoked_at?: string | null;
          target?: string;
          token?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "inbound_email_addresses_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      inbound_email_messages: {
        Row: {
          address_token: string | null;
          created_at: string;
          error: string | null;
          from_email: string | null;
          id: string;
          raw_storage_path: string | null;
          status: string;
          subject: string | null;
          task_id: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          address_token?: string | null;
          created_at?: string;
          error?: string | null;
          from_email?: string | null;
          id?: string;
          raw_storage_path?: string | null;
          status?: string;
          subject?: string | null;
          task_id?: string | null;
          user_id?: string | null;
        };
        Update: {
          address_token?: string | null;
          created_at?: string;
          error?: string | null;
          from_email?: string | null;
          id?: string;
          raw_storage_path?: string | null;
          status?: string;
          subject?: string | null;
          task_id?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "inbound_email_messages_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      labels: {
        Row: {
          color: string;
          created_at: string;
          deleted_at: string | null;
          id: string;
          name: string;
          updated_at: string;
          user_id: string;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          color?: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          name: string;
          updated_at?: string;
          user_id: string;
          version?: number;
        };
        Update: {
          color?: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          name?: string;
          updated_at?: string;
          user_id?: string;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: "labels_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      lists: {
        Row: {
          collapsed: boolean;
          created_at: string;
          deleted_at: string | null;
          emoji: string | null;
          id: string;
          is_brain_dump: boolean;
          name: string;
          position: string;
          updated_at: string;
          user_id: string;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          collapsed?: boolean;
          created_at?: string;
          deleted_at?: string | null;
          emoji?: string | null;
          id?: string;
          is_brain_dump?: boolean;
          name: string;
          position: string;
          updated_at?: string;
          user_id: string;
          version?: number;
        };
        Update: {
          collapsed?: boolean;
          created_at?: string;
          deleted_at?: string | null;
          emoji?: string | null;
          id?: string;
          is_brain_dump?: boolean;
          name?: string;
          position?: string;
          updated_at?: string;
          user_id?: string;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: "lists_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          full_name: string | null;
          id: string;
          last_rollover_date: string | null;
          locale: string;
          timezone: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          full_name?: string | null;
          id: string;
          last_rollover_date?: string | null;
          locale?: string;
          timezone?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          full_name?: string | null;
          id?: string;
          last_rollover_date?: string | null;
          locale?: string;
          timezone?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      recurrence_rules: {
        Row: {
          at_time: string | null;
          created_at: string;
          duration_minutes: number | null;
          ends_on: string | null;
          id: string;
          materialized_until: string | null;
          rrule: string;
          starts_on: string;
          stopped_at: string | null;
          template_payload: NonNullable<Json>;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          at_time?: string | null;
          created_at?: string;
          duration_minutes?: number | null;
          ends_on?: string | null;
          id?: string;
          materialized_until?: string | null;
          rrule: string;
          starts_on: string;
          stopped_at?: string | null;
          template_payload: NonNullable<Json>;
          user_id: string;
        };
        Update: {
          at_time?: string | null;
          created_at?: string;
          duration_minutes?: number | null;
          ends_on?: string | null;
          id?: string;
          materialized_until?: string | null;
          rrule?: string;
          starts_on?: string;
          stopped_at?: string | null;
          template_payload?: NonNullable<Json>;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "recurrence_rules_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      subtasks: {
        Row: {
          completed_at: string | null;
          created_at: string;
          deleted_at: string | null;
          id: string;
          position: string;
          task_id: string;
          title: string;
          updated_at: string;
          user_id: string;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          completed_at?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          position: string;
          task_id: string;
          title: string;
          updated_at?: string;
          user_id: string;
          version?: number;
        };
        Update: {
          completed_at?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          position?: string;
          task_id?: string;
          title?: string;
          updated_at?: string;
          user_id?: string;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: "subtasks_task_id_user_id_fkey";
            columns: ["task_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      task_calendar_links: {
        Row: {
          calendar_id: string;
          etag: string | null;
          external_event_id: string;
          task_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          calendar_id: string;
          etag?: string | null;
          external_event_id: string;
          task_id: string;
          user_id: string;
        };
        Update: {
          calendar_id?: string;
          etag?: string | null;
          external_event_id?: string;
          task_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "task_calendar_links_calendar_id_user_id_fkey";
            columns: ["calendar_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "calendars";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "task_calendar_links_task_id_user_id_fkey";
            columns: ["task_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      task_templates: {
        Row: {
          created_at: string;
          deleted_at: string | null;
          estimated_minutes: number | null;
          id: string;
          label_id: string | null;
          name: string;
          notes: string | null;
          position: string;
          priority: number;
          subtasks: NonNullable<Json>;
          title: string;
          updated_at: string;
          user_id: string;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          deleted_at?: string | null;
          estimated_minutes?: number | null;
          id?: string;
          label_id?: string | null;
          name: string;
          notes?: string | null;
          position: string;
          priority?: number;
          subtasks?: NonNullable<Json>;
          title: string;
          updated_at?: string;
          user_id: string;
          version?: number;
        };
        Update: {
          created_at?: string;
          deleted_at?: string | null;
          estimated_minutes?: number | null;
          id?: string;
          label_id?: string | null;
          name?: string;
          notes?: string | null;
          position?: string;
          priority?: number;
          subtasks?: NonNullable<Json>;
          title?: string;
          updated_at?: string;
          user_id?: string;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: "task_templates_label_id_user_id_fkey";
            columns: ["label_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "labels";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "task_templates_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      tasks: {
        Row: {
          actual_seconds: number;
          completed_at: string | null;
          created_at: string;
          deleted_at: string | null;
          due_at: string | null;
          estimated_minutes: number | null;
          id: string;
          label_id: string | null;
          list_id: string | null;
          notes: string | null;
          origin_list_id: string | null;
          position: string;
          priority: number;
          recurrence_instance_date: string | null;
          recurrence_rule_id: string | null;
          scheduled_date: string | null;
          scheduled_duration_minutes: number | null;
          scheduled_start: string | null;
          source: string;
          source_ref: string | null;
          title: string;
          updated_at: string;
          user_id: string;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          actual_seconds?: number;
          completed_at?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          due_at?: string | null;
          estimated_minutes?: number | null;
          id?: string;
          label_id?: string | null;
          list_id?: string | null;
          notes?: string | null;
          origin_list_id?: string | null;
          position: string;
          priority?: number;
          recurrence_instance_date?: string | null;
          recurrence_rule_id?: string | null;
          scheduled_date?: string | null;
          scheduled_duration_minutes?: number | null;
          scheduled_start?: string | null;
          source?: string;
          source_ref?: string | null;
          title: string;
          updated_at?: string;
          user_id: string;
          version?: number;
        };
        Update: {
          actual_seconds?: number;
          completed_at?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          due_at?: string | null;
          estimated_minutes?: number | null;
          id?: string;
          label_id?: string | null;
          list_id?: string | null;
          notes?: string | null;
          origin_list_id?: string | null;
          position?: string;
          priority?: number;
          recurrence_instance_date?: string | null;
          recurrence_rule_id?: string | null;
          scheduled_date?: string | null;
          scheduled_duration_minutes?: number | null;
          scheduled_start?: string | null;
          source?: string;
          source_ref?: string | null;
          title?: string;
          updated_at?: string;
          user_id?: string;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: "tasks_label_fk";
            columns: ["label_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "labels";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "tasks_list_fk";
            columns: ["list_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "lists";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "tasks_rule_fk";
            columns: ["recurrence_rule_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "recurrence_rules";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "tasks_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      time_entries: {
        Row: {
          ended_at: string | null;
          id: string;
          kind: string;
          planned_seconds: number | null;
          started_at: string;
          task_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          ended_at?: string | null;
          id?: string;
          kind: string;
          planned_seconds?: number | null;
          started_at?: string;
          task_id: string;
          user_id: string;
        };
        Update: {
          ended_at?: string | null;
          id?: string;
          kind?: string;
          planned_seconds?: number | null;
          started_at?: string;
          task_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "time_entries_task_id_user_id_fkey";
            columns: ["task_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      user_settings: {
        Row: {
          card_density: string;
          complete_parent_on_all_subtasks: boolean;
          default_estimated_minutes: number | null;
          detect_label_in_title: boolean;
          fill_actual_from_estimate: boolean;
          first_visible_hour: number;
          hide_declined_events: boolean;
          hide_weekends: boolean;
          lists_display: string;
          move_completed_to_bottom: boolean;
          new_task_position: string;
          notifications: NonNullable<Json>;
          pomodoro: NonNullable<Json>;
          power_features: NonNullable<Json>;
          rollover_enabled: boolean;
          rollover_position: string;
          rollover_recurring: boolean;
          snap_minutes: number;
          start_page: string;
          theme: string;
          time_format: string;
          updated_at: string;
          user_id: string;
          week_start: number;
          workday_excluded_label_ids: string[];
          workday_threshold_minutes: number | null;
        };
        ComputedFields: never;
        Insert: {
          card_density?: string;
          complete_parent_on_all_subtasks?: boolean;
          default_estimated_minutes?: number | null;
          detect_label_in_title?: boolean;
          fill_actual_from_estimate?: boolean;
          first_visible_hour?: number;
          hide_declined_events?: boolean;
          hide_weekends?: boolean;
          lists_display?: string;
          move_completed_to_bottom?: boolean;
          new_task_position?: string;
          notifications?: NonNullable<Json>;
          pomodoro?: NonNullable<Json>;
          power_features?: NonNullable<Json>;
          rollover_enabled?: boolean;
          rollover_position?: string;
          rollover_recurring?: boolean;
          snap_minutes?: number;
          start_page?: string;
          theme?: string;
          time_format?: string;
          updated_at?: string;
          user_id: string;
          week_start?: number;
          workday_excluded_label_ids?: string[];
          workday_threshold_minutes?: number | null;
        };
        Update: {
          card_density?: string;
          complete_parent_on_all_subtasks?: boolean;
          default_estimated_minutes?: number | null;
          detect_label_in_title?: boolean;
          fill_actual_from_estimate?: boolean;
          first_visible_hour?: number;
          hide_declined_events?: boolean;
          hide_weekends?: boolean;
          lists_display?: string;
          move_completed_to_bottom?: boolean;
          new_task_position?: string;
          notifications?: NonNullable<Json>;
          pomodoro?: NonNullable<Json>;
          power_features?: NonNullable<Json>;
          rollover_enabled?: boolean;
          rollover_position?: string;
          rollover_recurring?: boolean;
          snap_minutes?: number;
          start_page?: string;
          theme?: string;
          time_format?: string;
          updated_at?: string;
          user_id?: string;
          week_start?: number;
          workday_excluded_label_ids?: string[];
          workday_threshold_minutes?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "user_settings_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      analytics_braindump_age: {
        Args: Record<PropertyKey, never>;
        Returns: {
          avg_age_days: number;
          oldest_age_days: number;
          task_count: number;
        }[];
      };
      analytics_est_vs_actual: {
        Args: { p_from?: string; p_to?: string };
        Returns: {
          actual_seconds: number;
          completed_count: number;
          estimated_minutes: number;
        }[];
      };
      analytics_time_by_label: {
        Args: { p_from?: string; p_to?: string };
        Returns: {
          color: string;
          label_id: string;
          label_name: string;
          task_count: number;
          total_seconds: number;
        }[];
      };
      apply_rollover: {
        Args: { p_local_date: string; p_moves: Json; p_user_id: string };
        Returns: number;
      };
      bulk_update_tasks: {
        Args: { p_ids: string[]; p_patch: Json };
        Returns: number;
      };
      complete_task: {
        Args: { p_task_id: string };
        Returns: {
          actual_seconds: number;
          completed_at: string | null;
          created_at: string;
          deleted_at: string | null;
          due_at: string | null;
          estimated_minutes: number | null;
          id: string;
          label_id: string | null;
          list_id: string | null;
          notes: string | null;
          origin_list_id: string | null;
          position: string;
          priority: number;
          recurrence_instance_date: string | null;
          recurrence_rule_id: string | null;
          scheduled_date: string | null;
          scheduled_duration_minutes: number | null;
          scheduled_start: string | null;
          source: string;
          source_ref: string | null;
          title: string;
          updated_at: string;
          user_id: string;
          version: number;
        };
        SetofOptions: {
          from: "*";
          to: "tasks";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      delete_recurrence: { Args: { p_rule_id: string }; Returns: undefined };
      instantiate_template: {
        Args: {
          p_date?: string;
          p_position?: string;
          p_start?: string;
          p_template_id: string;
        };
        Returns: {
          actual_seconds: number;
          completed_at: string | null;
          created_at: string;
          deleted_at: string | null;
          due_at: string | null;
          estimated_minutes: number | null;
          id: string;
          label_id: string | null;
          list_id: string | null;
          notes: string | null;
          origin_list_id: string | null;
          position: string;
          priority: number;
          recurrence_instance_date: string | null;
          recurrence_rule_id: string | null;
          scheduled_date: string | null;
          scheduled_duration_minutes: number | null;
          scheduled_start: string | null;
          source: string;
          source_ref: string | null;
          title: string;
          updated_at: string;
          user_id: string;
          version: number;
        };
        SetofOptions: {
          from: "*";
          to: "tasks";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      search_tasks: {
        Args: { p_q: string };
        Returns: {
          actual_seconds: number;
          completed_at: string | null;
          created_at: string;
          deleted_at: string | null;
          due_at: string | null;
          estimated_minutes: number | null;
          id: string;
          label_id: string | null;
          list_id: string | null;
          notes: string | null;
          origin_list_id: string | null;
          position: string;
          priority: number;
          recurrence_instance_date: string | null;
          recurrence_rule_id: string | null;
          scheduled_date: string | null;
          scheduled_duration_minutes: number | null;
          scheduled_start: string | null;
          source: string;
          source_ref: string | null;
          title: string;
          updated_at: string;
          user_id: string;
          version: number;
        }[];
        SetofOptions: {
          from: "*";
          to: "tasks";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      start_timer: {
        Args: {
          p_kind?: string;
          p_planned_seconds?: number;
          p_task_id: string;
        };
        Returns: {
          ended_at: string | null;
          id: string;
          kind: string;
          planned_seconds: number | null;
          started_at: string;
          task_id: string;
          user_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "time_entries";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      stop_recurrence: { Args: { p_rule_id: string }; Returns: undefined };
      stop_timer: {
        Args: Record<PropertyKey, never>;
        Returns: {
          ended_at: string | null;
          id: string;
          kind: string;
          planned_seconds: number | null;
          started_at: string;
          task_id: string;
          user_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "time_entries";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      update_incomplete_recurrences: {
        Args: { p_task_id: string };
        Returns: number;
      };
      users_due_for_rollover: {
        Args: Record<PropertyKey, never>;
        Returns: {
          local_date: string;
          tz: string;
          user_id: string;
        }[];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
