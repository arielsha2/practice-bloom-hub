export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: string | null
        }
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: string | null
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: string | null
        }
        Relationships: []
      }
      bot_configurations: {
        Row: {
          bot_key: string
          color: string | null
          created_at: string | null
          description_en: string | null
          description_he: string | null
          icon: string | null
          id: string
          is_active: boolean | null
          max_tokens: number | null
          model: string | null
          name_en: string
          name_he: string
          system_prompt: string
          temperature: number | null
          updated_at: string | null
          welcome_message_en: string | null
          welcome_message_he: string | null
        }
        Insert: {
          bot_key: string
          color?: string | null
          created_at?: string | null
          description_en?: string | null
          description_he?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          max_tokens?: number | null
          model?: string | null
          name_en: string
          name_he: string
          system_prompt: string
          temperature?: number | null
          updated_at?: string | null
          welcome_message_en?: string | null
          welcome_message_he?: string | null
        }
        Update: {
          bot_key?: string
          color?: string | null
          created_at?: string | null
          description_en?: string | null
          description_he?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          max_tokens?: number | null
          model?: string | null
          name_en?: string
          name_he?: string
          system_prompt?: string
          temperature?: number | null
          updated_at?: string | null
          welcome_message_en?: string | null
          welcome_message_he?: string | null
        }
        Relationships: []
      }
      bot_conversations: {
        Row: {
          bot_key: string
          created_at: string | null
          id: string
          last_message_at: string | null
          title: string | null
          user_id: string
        }
        Insert: {
          bot_key: string
          created_at?: string | null
          id?: string
          last_message_at?: string | null
          title?: string | null
          user_id: string
        }
        Update: {
          bot_key?: string
          created_at?: string | null
          id?: string
          last_message_at?: string | null
          title?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bot_conversations_bot_key_fkey"
            columns: ["bot_key"]
            isOneToOne: false
            referencedRelation: "bot_configurations"
            referencedColumns: ["bot_key"]
          },
        ]
      }
      bot_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string | null
          id: string
          role: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string | null
          id?: string
          role: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string | null
          id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "bot_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "bot_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_user_memory: {
        Row: {
          bot_key: string
          created_at: string | null
          created_by: string | null
          id: string
          key: string
          updated_at: string | null
          user_id: string
          value: string
        }
        Insert: {
          bot_key: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          key: string
          updated_at?: string | null
          user_id: string
          value: string
        }
        Update: {
          bot_key?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          key?: string
          updated_at?: string | null
          user_id?: string
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "bot_user_memory_bot_key_fkey"
            columns: ["bot_key"]
            isOneToOne: false
            referencedRelation: "bot_configurations"
            referencedColumns: ["bot_key"]
          },
        ]
      }
      challenge_page_views: {
        Row: {
          already_registered: boolean
          challenge_key: string
          created_at: string
          id: string
          source: string | null
          visitor_id: string
        }
        Insert: {
          already_registered?: boolean
          challenge_key: string
          created_at?: string
          id?: string
          source?: string | null
          visitor_id: string
        }
        Update: {
          already_registered?: boolean
          challenge_key?: string
          created_at?: string
          id?: string
          source?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      challenge_registrations: {
        Row: {
          challenge_key: string
          created_at: string
          email: string
          full_name: string
          id: string
          marketing_consent: boolean
          phone: string | null
          source: string | null
        }
        Insert: {
          challenge_key: string
          created_at?: string
          email: string
          full_name: string
          id?: string
          marketing_consent?: boolean
          phone?: string | null
          source?: string | null
        }
        Update: {
          challenge_key?: string
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          marketing_consent?: boolean
          phone?: string | null
          source?: string | null
        }
        Relationships: []
      }
      challenge_tool_feedback: {
        Row: {
          created_at: string
          deliverable_id: string | null
          id: string
          renewed: string | null
          tool: string
          updated_at: string
          user_id: string
          wish: string | null
        }
        Insert: {
          created_at?: string
          deliverable_id?: string | null
          id?: string
          renewed?: string | null
          tool: string
          updated_at?: string
          user_id: string
          wish?: string | null
        }
        Update: {
          created_at?: string
          deliverable_id?: string | null
          id?: string
          renewed?: string | null
          tool?: string
          updated_at?: string
          user_id?: string
          wish?: string | null
        }
        Relationships: []
      }
      challenge_tool_funnel: {
        Row: {
          created_at: string
          id: string
          source: string | null
          step: string
          tool: string
          visitor_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          source?: string | null
          step: string
          tool: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          source?: string | null
          step?: string
          tool?: string
          visitor_id?: string
        }
        Relationships: []
      }
      coaching_appointment_series: {
        Row: {
          client_id: string | null
          created_at: string
          duration_min: number
          end_date: string | null
          id: string
          interval_weeks: number
          start_date: string
          start_time: string
          title: string | null
          updated_at: string
        }
        Insert: {
          client_id?: string | null
          created_at?: string
          duration_min?: number
          end_date?: string | null
          id?: string
          interval_weeks?: number
          start_date: string
          start_time: string
          title?: string | null
          updated_at?: string
        }
        Update: {
          client_id?: string | null
          created_at?: string
          duration_min?: number
          end_date?: string | null
          id?: string
          interval_weeks?: number
          start_date?: string
          start_time?: string
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      coaching_appointments: {
        Row: {
          appt_date: string
          client_id: string | null
          created_at: string
          duration_min: number
          id: string
          original_date: string | null
          series_id: string | null
          session_id: string | null
          start_time: string
          status: string
          summary: string | null
          title: string | null
          updated_at: string
        }
        Insert: {
          appt_date: string
          client_id?: string | null
          created_at?: string
          duration_min?: number
          id?: string
          original_date?: string | null
          series_id?: string | null
          session_id?: string | null
          start_time: string
          status?: string
          summary?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          appt_date?: string
          client_id?: string | null
          created_at?: string
          duration_min?: number
          id?: string
          original_date?: string | null
          series_id?: string | null
          session_id?: string | null
          start_time?: string
          status?: string
          summary?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      coaching_clients: {
        Row: {
          city: string | null
          created_at: string
          drive_folder_url: string | null
          email: string | null
          full_name: string
          id: string
          notes: string | null
          phone: string | null
          profession: string | null
          source: string | null
          status: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          city?: string | null
          created_at?: string
          drive_folder_url?: string | null
          email?: string | null
          full_name: string
          id?: string
          notes?: string | null
          phone?: string | null
          profession?: string | null
          source?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          city?: string | null
          created_at?: string
          drive_folder_url?: string | null
          email?: string | null
          full_name?: string
          id?: string
          notes?: string | null
          phone?: string | null
          profession?: string | null
          source?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      coaching_clinic_snapshots: {
        Row: {
          client_id: string
          created_at: string
          id: string
          main_blocker: string | null
          niche: string | null
          notes: string | null
          referral_sources: string | null
          session_fee: number | null
          snapshot_date: string
          weekly_clients: number | null
        }
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          main_blocker?: string | null
          niche?: string | null
          notes?: string | null
          referral_sources?: string | null
          session_fee?: number | null
          snapshot_date?: string
          weekly_clients?: number | null
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          main_blocker?: string | null
          niche?: string | null
          notes?: string | null
          referral_sources?: string | null
          session_fee?: number | null
          snapshot_date?: string
          weekly_clients?: number | null
        }
        Relationships: []
      }
      coaching_packages: {
        Row: {
          client_id: string
          created_at: string
          currency: string
          end_decision: string | null
          end_decision_note: string | null
          id: string
          sessions_included: number
          start_date: string | null
          status: string
          title: string
          total_price: number | null
        }
        Insert: {
          client_id: string
          created_at?: string
          currency?: string
          end_decision?: string | null
          end_decision_note?: string | null
          id?: string
          sessions_included: number
          start_date?: string | null
          status?: string
          title?: string
          total_price?: number | null
        }
        Update: {
          client_id?: string
          created_at?: string
          currency?: string
          end_decision?: string | null
          end_decision_note?: string | null
          id?: string
          sessions_included?: number
          start_date?: string | null
          status?: string
          title?: string
          total_price?: number | null
        }
        Relationships: []
      }
      coaching_payments: {
        Row: {
          amount: number
          client_id: string
          created_at: string
          currency: string
          due_date: string | null
          id: string
          method: string | null
          note: string | null
          package_id: string | null
          paid_date: string | null
          receipt_issued: boolean
          receipt_number: string | null
          status: string
        }
        Insert: {
          amount: number
          client_id: string
          created_at?: string
          currency?: string
          due_date?: string | null
          id?: string
          method?: string | null
          note?: string | null
          package_id?: string | null
          paid_date?: string | null
          receipt_issued?: boolean
          receipt_number?: string | null
          status?: string
        }
        Update: {
          amount?: number
          client_id?: string
          created_at?: string
          currency?: string
          due_date?: string | null
          id?: string
          method?: string | null
          note?: string | null
          package_id?: string | null
          paid_date?: string | null
          receipt_issued?: boolean
          receipt_number?: string | null
          status?: string
        }
        Relationships: []
      }
      coaching_sessions: {
        Row: {
          client_id: string
          created_at: string
          id: string
          insights: string | null
          main_topics: string | null
          package_id: string | null
          recorded: boolean
          recording_url: string | null
          session_date: string
          status: string
          uploaded_to_drive: boolean
        }
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          insights?: string | null
          main_topics?: string | null
          package_id?: string | null
          recorded?: boolean
          recording_url?: string | null
          session_date: string
          status?: string
          uploaded_to_drive?: boolean
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          insights?: string | null
          main_topics?: string | null
          package_id?: string | null
          recorded?: boolean
          recording_url?: string | null
          session_date?: string
          status?: string
          uploaded_to_drive?: boolean
        }
        Relationships: []
      }
      coaching_tasks: {
        Row: {
          client_id: string
          created_at: string
          done: boolean
          done_at: string | null
          due_date: string | null
          id: string
          note: string | null
          session_id: string | null
          title: string
        }
        Insert: {
          client_id: string
          created_at?: string
          done?: boolean
          done_at?: string | null
          due_date?: string | null
          id?: string
          note?: string | null
          session_id?: string | null
          title: string
        }
        Update: {
          client_id?: string
          created_at?: string
          done?: boolean
          done_at?: string | null
          due_date?: string | null
          id?: string
          note?: string | null
          session_id?: string | null
          title?: string
        }
        Relationships: []
      }
      cohorts: {
        Row: {
          created_at: string | null
          end_date: string | null
          id: string
          is_active: boolean | null
          name_en: string
          name_he: string
          start_date: string | null
        }
        Insert: {
          created_at?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          name_en: string
          name_he: string
          start_date?: string | null
        }
        Update: {
          created_at?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          name_en?: string
          name_he?: string
          start_date?: string | null
        }
        Relationships: []
      }
      content_categories: {
        Row: {
          created_at: string | null
          display_order: number | null
          id: string
          name_en: string
          name_he: string
          slug: string
        }
        Insert: {
          created_at?: string | null
          display_order?: number | null
          id?: string
          name_en: string
          name_he: string
          slug: string
        }
        Update: {
          created_at?: string | null
          display_order?: number | null
          id?: string
          name_en?: string
          name_he?: string
          slug?: string
        }
        Relationships: []
      }
      content_tag_links: {
        Row: {
          content_id: string
          created_at: string | null
          tag_id: string
        }
        Insert: {
          content_id: string
          created_at?: string | null
          tag_id: string
        }
        Update: {
          content_id?: string
          created_at?: string | null
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_tag_links_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "contents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_tag_links_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "content_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      content_tags: {
        Row: {
          created_at: string | null
          id: string
          name_en: string
          name_he: string
          slug: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          name_en: string
          name_he: string
          slug: string
        }
        Update: {
          created_at?: string | null
          id?: string
          name_en?: string
          name_he?: string
          slug?: string
        }
        Relationships: []
      }
      contents: {
        Row: {
          category_id: string | null
          content: string
          created_at: string | null
          excerpt: string | null
          featured_image_url: string | null
          id: string
          is_published: boolean | null
          language: string
          metadata: Json | null
          original_id: string | null
          published_at: string | null
          scheduled_publish_at: string | null
          source: string | null
          slug: string | null
          status: string | null
          title: string
          updated_at: string
        }
        Insert: {
          category_id?: string | null
          content: string
          created_at?: string | null
          excerpt?: string | null
          featured_image_url?: string | null
          id?: string
          is_published?: boolean | null
          language?: string
          metadata?: Json | null
          original_id?: string | null
          published_at?: string | null
          scheduled_publish_at?: string | null
          source?: string | null
          slug?: string | null
          status?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          content?: string
          created_at?: string | null
          excerpt?: string | null
          featured_image_url?: string | null
          id?: string
          is_published?: boolean | null
          language?: string
          metadata?: Json | null
          original_id?: string | null
          published_at?: string | null
          scheduled_publish_at?: string | null
          source?: string | null
          slug?: string | null
          status?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contents_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "content_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          cohort_id: string | null
          course_key: string
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name_en: string
          name_he: string
        }
        Insert: {
          cohort_id?: string | null
          course_key: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name_en: string
          name_he: string
        }
        Update: {
          cohort_id?: string | null
          course_key?: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name_en?: string
          name_he?: string
        }
        Relationships: [
          {
            foreignKeyName: "courses_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "cohorts"
            referencedColumns: ["id"]
          },
        ]
      }
      diagnosis_feedback: {
        Row: {
          created_at: string
          email: string | null
          feedback_text: string | null
          id: string
          language: string | null
          rating: string
          recommended_tool: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          feedback_text?: string | null
          id?: string
          language?: string | null
          rating: string
          recommended_tool?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          feedback_text?: string | null
          id?: string
          language?: string | null
          rating?: string
          recommended_tool?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      diagnosis_lead_signals: {
        Row: {
          avg_user_message_words: number
          composite_score_v1: number
          computed_at: string
          conversation_id: string | null
          email: string | null
          emotional_intensity_count: number
          id: string
          numbers_mentioned_count: number
          urgency_phrase_count: number
          user_id: string
          user_message_count: number
        }
        Insert: {
          avg_user_message_words?: number
          composite_score_v1?: number
          computed_at?: string
          conversation_id?: string | null
          email?: string | null
          emotional_intensity_count?: number
          id?: string
          numbers_mentioned_count?: number
          urgency_phrase_count?: number
          user_id: string
          user_message_count?: number
        }
        Update: {
          avg_user_message_words?: number
          composite_score_v1?: number
          computed_at?: string
          conversation_id?: string | null
          email?: string | null
          emotional_intensity_count?: number
          id?: string
          numbers_mentioned_count?: number
          urgency_phrase_count?: number
          user_id?: string
          user_message_count?: number
        }
        Relationships: []
      }
      deliverable_events: {
        Row: {
          created_at: string
          deliverable_id: string | null
          id: string
          kind: string
          tool: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          deliverable_id?: string | null
          id?: string
          kind: string
          tool?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          deliverable_id?: string | null
          id?: string
          kind?: string
          tool?: string | null
          user_id?: string
        }
        Relationships: []
      }
      diagnosis_consult_clicks: {
        Row: {
          clicked_at: string
          email: string | null
          full_name: string | null
          id: string
          kind: string
          language: string | null
          recommended_tool: string | null
          user_id: string
        }
        Insert: {
          clicked_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          kind: string
          language?: string | null
          recommended_tool?: string | null
          user_id: string
        }
        Update: {
          clicked_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          kind?: string
          language?: string | null
          recommended_tool?: string | null
          user_id?: string
        }
        Relationships: []
      }
      diagnosis_purchase_intents: {
        Row: {
          clicked_at: string
          email: string | null
          full_name: string | null
          id: string
          language: string | null
          purchase_type: string
          recommended_tool: string
          user_id: string
        }
        Insert: {
          clicked_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          language?: string | null
          purchase_type: string
          recommended_tool: string
          user_id: string
        }
        Update: {
          clicked_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          language?: string | null
          purchase_type?: string
          recommended_tool?: string
          user_id?: string
        }
        Relationships: []
      }
      diagnosis_results: {
        Row: {
          area_scores: Json
          conversation_id: string | null
          created_at: string
          id: string
          overall: number | null
          report: Json
          rubric_version: number
          user_id: string
        }
        Insert: {
          area_scores?: Json
          conversation_id?: string | null
          created_at?: string
          id?: string
          overall?: number | null
          report: Json
          rubric_version: number
          user_id: string
        }
        Update: {
          area_scores?: Json
          conversation_id?: string | null
          created_at?: string
          id?: string
          overall?: number | null
          report?: Json
          rubric_version?: number
          user_id?: string
        }
        Relationships: []
      }
      expert_feedback: {
        Row: {
          body: string
          submission_id: string
          updated_at: string
        }
        Insert: {
          body: string
          submission_id: string
          updated_at?: string
        }
        Update: {
          body?: string
          submission_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      expert_lessons: {
        Row: {
          chapters: Json
          created_at: string
          id: string
          is_published: boolean
          lesson_date: string | null
          lesson_number: number
          practice: string | null
          summary: string | null
          title: string
          video_url: string | null
        }
        Insert: {
          chapters?: Json
          created_at?: string
          id?: string
          is_published?: boolean
          lesson_date?: string | null
          lesson_number: number
          practice?: string | null
          summary?: string | null
          title: string
          video_url?: string | null
        }
        Update: {
          chapters?: Json
          created_at?: string
          id?: string
          is_published?: boolean
          lesson_date?: string | null
          lesson_number?: number
          practice?: string | null
          summary?: string | null
          title?: string
          video_url?: string | null
        }
        Relationships: []
      }
      expert_submissions: {
        Row: {
          answer: string
          created_at: string
          files: Json
          id: string
          lesson_id: string
          submitted_at: string | null
          task: string
          user_id: string
        }
        Insert: {
          answer?: string
          created_at?: string
          files?: Json
          id?: string
          lesson_id: string
          submitted_at?: string | null
          task: string
          user_id?: string
        }
        Update: {
          answer?: string
          created_at?: string
          files?: Json
          id?: string
          lesson_id?: string
          submitted_at?: string | null
          task?: string
          user_id?: string
        }
        Relationships: []
      }
      leads: {
        Row: {
          created_at: string | null
          email: string
          id: string
          name: string
          phone: string
          source: string | null
        }
        Insert: {
          created_at?: string | null
          email: string
          id?: string
          name: string
          phone: string
          source?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string
          id?: string
          name?: string
          phone?: string
          source?: string | null
        }
        Relationships: []
      }
      lesson_media_links: {
        Row: {
          created_at: string | null
          display_order: number | null
          id: string
          lesson_id: string
          media_id: string
        }
        Insert: {
          created_at?: string | null
          display_order?: number | null
          id?: string
          lesson_id: string
          media_id: string
        }
        Update: {
          created_at?: string | null
          display_order?: number | null
          id?: string
          lesson_id?: string
          media_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_media_links_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_media_links_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "media_library"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_resources: {
        Row: {
          created_at: string | null
          file_path: string | null
          id: string
          lesson_id: string
          source: string | null
          title: string
          type: string
          url: string | null
        }
        Insert: {
          created_at?: string | null
          file_path?: string | null
          id?: string
          lesson_id: string
          source?: string | null
          title: string
          type: string
          url?: string | null
        }
        Update: {
          created_at?: string | null
          file_path?: string | null
          id?: string
          lesson_id?: string
          source?: string | null
          title?: string
          type?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lesson_resources_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lessons: {
        Row: {
          course_key: string | null
          created_at: string | null
          description: string | null
          id: string
          order_index: number | null
          title: string
        }
        Insert: {
          course_key?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          order_index?: number | null
          title: string
        }
        Update: {
          course_key?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          order_index?: number | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "lessons_course_key_fkey"
            columns: ["course_key"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["course_key"]
          },
        ]
      }
      media_folder_assignments: {
        Row: {
          created_at: string | null
          folder_id: string
          id: string
          media_id: string
        }
        Insert: {
          created_at?: string | null
          folder_id: string
          id?: string
          media_id: string
        }
        Update: {
          created_at?: string | null
          folder_id?: string
          id?: string
          media_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "media_folder_assignments_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "media_folders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_folder_assignments_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "media_library"
            referencedColumns: ["id"]
          },
        ]
      }
      media_folders: {
        Row: {
          created_at: string | null
          id: string
          name: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          name: string
        }
        Update: {
          created_at?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      media_library: {
        Row: {
          created_at: string | null
          description: string | null
          duration_seconds: number | null
          external_id: string | null
          file_format: string | null
          file_path: string | null
          folder: string | null
          id: string
          intended_use: Database["public"]["Enums"]["intended_use"] | null
          media_kind: Database["public"]["Enums"]["media_kind"]
          source: string | null
          tags: string[] | null
          thumbnail_url: string | null
          title: string
          updated_at: string | null
          url: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          duration_seconds?: number | null
          external_id?: string | null
          file_format?: string | null
          file_path?: string | null
          folder?: string | null
          id?: string
          intended_use?: Database["public"]["Enums"]["intended_use"] | null
          media_kind: Database["public"]["Enums"]["media_kind"]
          source?: string | null
          tags?: string[] | null
          thumbnail_url?: string | null
          title: string
          updated_at?: string | null
          url?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          duration_seconds?: number | null
          external_id?: string | null
          file_format?: string | null
          file_path?: string | null
          folder?: string | null
          id?: string
          intended_use?: Database["public"]["Enums"]["intended_use"] | null
          media_kind?: Database["public"]["Enums"]["media_kind"]
          source?: string | null
          tags?: string[] | null
          thumbnail_url?: string | null
          title?: string
          updated_at?: string | null
          url?: string | null
        }
        Relationships: []
      }
      mentor_ai_settings: {
        Row: {
          id: string
          max_tokens: number
          model: string
          system_prompt_en: string
          system_prompt_he: string
          temperature: number
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          id?: string
          max_tokens?: number
          model?: string
          system_prompt_en: string
          system_prompt_he: string
          temperature?: number
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          id?: string
          max_tokens?: number
          model?: string
          system_prompt_en?: string
          system_prompt_he?: string
          temperature?: number
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: []
      }
      mentor_ai_settings_history: {
        Row: {
          changed_by: string | null
          created_at: string | null
          id: string
          max_tokens: number
          model: string
          system_prompt_en: string
          system_prompt_he: string
          temperature: number
        }
        Insert: {
          changed_by?: string | null
          created_at?: string | null
          id?: string
          max_tokens: number
          model: string
          system_prompt_en: string
          system_prompt_he: string
          temperature: number
        }
        Update: {
          changed_by?: string | null
          created_at?: string | null
          id?: string
          max_tokens?: number
          model?: string
          system_prompt_en?: string
          system_prompt_he?: string
          temperature?: number
        }
        Relationships: []
      }
      mentor_conversations: {
        Row: {
          id: string
          insight_count: number
          language: string
          messages: Json
          messages_archive: Json | null
          session_id: string
          stage: string | null
          started_at: string
          updated_at: string
          user_id: string
        }
        Insert: {
          id?: string
          insight_count?: number
          language?: string
          messages?: Json
          messages_archive?: Json | null
          session_id?: string
          stage?: string | null
          started_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          id?: string
          insight_count?: number
          language?: string
          messages?: Json
          messages_archive?: Json | null
          session_id?: string
          stage?: string | null
          started_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mentor_handoff_events: {
        Row: {
          bot_key: string
          conversation_id: string | null
          created_at: string
          id: string
          source: string
          status: string
          user_id: string
        }
        Insert: {
          bot_key: string
          conversation_id?: string | null
          created_at?: string
          id?: string
          source: string
          status: string
          user_id: string
        }
        Update: {
          bot_key?: string
          conversation_id?: string | null
          created_at?: string
          id?: string
          source?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      mentor_provider_events: {
        Row: {
          created_at: string
          error_message: string | null
          fallback_used: boolean
          id: string
          provider: string
          status_code: number | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          fallback_used?: boolean
          id?: string
          provider: string
          status_code?: number | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          error_message?: string | null
          fallback_used?: boolean
          id?: string
          provider?: string
          status_code?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      mentor_notebooks: {
        Row: {
          content: string
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          content?: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mentor_testimonials: {
        Row: {
          author: string | null
          body_text: string | null
          created_at: string
          id: string
          image_url: string | null
          is_active: boolean
          kind: string
          language: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          author?: string | null
          body_text?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          kind: string
          language: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          author?: string | null
          body_text?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          kind?: string
          language?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      page_engagement: {
        Row: {
          created_at: string
          detail: string | null
          device: string | null
          email: string | null
          event: string
          id: number
          page: string
          seconds: number | null
          src: string | null
          user_id: string | null
          visitor_id: string
        }
        Insert: {
          created_at?: string
          detail?: string | null
          device?: string | null
          email?: string | null
          event: string
          id?: number
          page: string
          seconds?: number | null
          src?: string | null
          user_id?: string | null
          visitor_id: string
        }
        Update: {
          created_at?: string
          detail?: string | null
          device?: string | null
          email?: string | null
          event?: string
          id?: number
          page?: string
          seconds?: number | null
          src?: string | null
          user_id?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      payment_grant_events: {
        Row: {
          created_at: string
          detail: Json | null
          email_error: string | null
          email_sent: boolean
          id: string
          outcome: string
          payer_email: string | null
          provider: string
          resolved: boolean
          resolved_at: string | null
          resolved_note: string | null
          tool: string | null
          transaction_id: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          detail?: Json | null
          email_error?: string | null
          email_sent?: boolean
          id?: string
          outcome: string
          payer_email?: string | null
          provider: string
          resolved?: boolean
          resolved_at?: string | null
          resolved_note?: string | null
          tool?: string | null
          transaction_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          detail?: Json | null
          email_error?: string | null
          email_sent?: boolean
          id?: string
          outcome?: string
          payer_email?: string | null
          provider?: string
          resolved?: boolean
          resolved_at?: string | null
          resolved_note?: string | null
          tool?: string | null
          transaction_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      plan_changes: {
        Row: {
          changed_at: string
          changed_by: string | null
          id: string
          new_plan: string
          old_plan: string | null
          source: string
          user_id: string
        }
        Insert: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          new_plan: string
          old_plan?: string | null
          source?: string
          user_id: string
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          new_plan?: string
          old_plan?: string | null
          source?: string
          user_id?: string
        }
        Relationships: []
      }
      private_appointment_series: {
        Row: {
          created_at: string
          duration_min: number
          end_date: string | null
          id: string
          interval_weeks: number
          owner_id: string
          patient_id: string
          start_date: string
          start_time: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          duration_min?: number
          end_date?: string | null
          id?: string
          interval_weeks?: number
          owner_id?: string
          patient_id: string
          start_date: string
          start_time: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          duration_min?: number
          end_date?: string | null
          id?: string
          interval_weeks?: number
          owner_id?: string
          patient_id?: string
          start_date?: string
          start_time?: string
          updated_at?: string
        }
        Relationships: []
      }
      private_appointments: {
        Row: {
          appt_date: string
          created_at: string
          duration_min: number
          enc_summary: string | null
          id: string
          original_date: string | null
          owner_id: string
          patient_id: string
          series_id: string | null
          start_time: string
          status: string
          updated_at: string
        }
        Insert: {
          appt_date: string
          created_at?: string
          duration_min?: number
          enc_summary?: string | null
          id?: string
          original_date?: string | null
          owner_id?: string
          patient_id: string
          series_id?: string | null
          start_time: string
          status?: string
          updated_at?: string
        }
        Update: {
          appt_date?: string
          created_at?: string
          duration_min?: number
          enc_summary?: string | null
          id?: string
          original_date?: string | null
          owner_id?: string
          patient_id?: string
          series_id?: string | null
          start_time?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      private_calendar_keys: {
        Row: {
          created_at: string
          kdf_iterations: number
          kdf_salt: string
          owner_id: string
          recovery_salt: string
          updated_at: string
          wrapped_key_password: string
          wrapped_key_recovery: string
        }
        Insert: {
          created_at?: string
          kdf_iterations: number
          kdf_salt: string
          owner_id?: string
          recovery_salt: string
          updated_at?: string
          wrapped_key_password: string
          wrapped_key_recovery: string
        }
        Update: {
          created_at?: string
          kdf_iterations?: number
          kdf_salt?: string
          owner_id?: string
          recovery_salt?: string
          updated_at?: string
          wrapped_key_password?: string
          wrapped_key_recovery?: string
        }
        Relationships: []
      }
      private_patients: {
        Row: {
          active: boolean
          created_at: string
          enc: string
          id: string
          owner_id: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          enc: string
          id?: string
          owner_id?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          enc?: string
          id?: string
          owner_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string | null
          display_name: string | null
          email: string | null
          id: string
          mailing_list_consent: boolean
          mailing_list_consent_at: string | null
          meshulam_transaction_id: string | null
          password_set: boolean
          plan: string
          plan_updated_at: string | null
          trial_reminder_sent_at: string | null
          trial_start_date: string | null
        }
        Insert: {
          created_at?: string | null
          display_name?: string | null
          email?: string | null
          id: string
          mailing_list_consent?: boolean
          mailing_list_consent_at?: string | null
          meshulam_transaction_id?: string | null
          password_set?: boolean
          plan?: string
          plan_updated_at?: string | null
          trial_reminder_sent_at?: string | null
          trial_start_date?: string | null
        }
        Update: {
          created_at?: string | null
          display_name?: string | null
          email?: string | null
          id?: string
          mailing_list_consent?: boolean
          mailing_list_consent_at?: string | null
          meshulam_transaction_id?: string | null
          password_set?: boolean
          plan?: string
          plan_updated_at?: string | null
          trial_reminder_sent_at?: string | null
          trial_start_date?: string | null
        }
        Relationships: []
      }
      promo_settings: {
        Row: {
          countdown_target: string | null
          id: string
          key: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          countdown_target?: string | null
          id?: string
          key: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          countdown_target?: string | null
          id?: string
          key?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      qa_ai_settings: {
        Row: {
          id: string
          max_tokens: number
          model: string
          system_prompt: string
          temperature: number
          updated_at: string | null
        }
        Insert: {
          id?: string
          max_tokens?: number
          model?: string
          system_prompt?: string
          temperature?: number
          updated_at?: string | null
        }
        Update: {
          id?: string
          max_tokens?: number
          model?: string
          system_prompt?: string
          temperature?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      qa_ai_settings_history: {
        Row: {
          changed_by: string | null
          created_at: string | null
          id: string
          max_tokens: number
          model: string
          system_prompt: string
          temperature: number
        }
        Insert: {
          changed_by?: string | null
          created_at?: string | null
          id?: string
          max_tokens: number
          model: string
          system_prompt: string
          temperature: number
        }
        Update: {
          changed_by?: string | null
          created_at?: string | null
          id?: string
          max_tokens?: number
          model?: string
          system_prompt?: string
          temperature?: number
        }
        Relationships: [
          {
            foreignKeyName: "qa_ai_settings_history_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      qa_threads: {
        Row: {
          answer: string | null
          answered_at: string | null
          created_at: string | null
          id: string
          is_public: boolean | null
          lesson_id: string | null
          question: string
          user_id: string
        }
        Insert: {
          answer?: string | null
          answered_at?: string | null
          created_at?: string | null
          id?: string
          is_public?: boolean | null
          lesson_id?: string | null
          question: string
          user_id: string
        }
        Update: {
          answer?: string | null
          answered_at?: string | null
          created_at?: string | null
          id?: string
          is_public?: boolean | null
          lesson_id?: string | null
          question?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "qa_threads_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      signup_otp_codes: {
        Row: {
          attempts: number
          code_hash: string
          consumed_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          last_sent_at: string
        }
        Insert: {
          attempts?: number
          code_hash: string
          consumed_at?: string | null
          created_at?: string
          email: string
          expires_at: string
          id?: string
          last_sent_at?: string
        }
        Update: {
          attempts?: number
          code_hash?: string
          consumed_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          last_sent_at?: string
        }
        Relationships: []
      }
      stuck_point_events: {
        Row: {
          category: string
          created_at: string
          id: string
          stage: string | null
          text: string
          user_id: string
        }
        Insert: {
          category: string
          created_at?: string
          id?: string
          stage?: string | null
          text: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          stage?: string | null
          text?: string
          user_id?: string
        }
        Relationships: []
      }
      student_enrollments: {
        Row: {
          activated_at: string | null
          cohort_id: string | null
          course_key: string | null
          created_at: string | null
          email: string
          enrolled_at: string | null
          full_name: string | null
          id: string
          notes: string | null
          pending_mentor: boolean
          pending_role: string | null
          user_id: string | null
        }
        Insert: {
          activated_at?: string | null
          cohort_id?: string | null
          course_key?: string | null
          created_at?: string | null
          email: string
          enrolled_at?: string | null
          full_name?: string | null
          id?: string
          notes?: string | null
          pending_mentor?: boolean
          pending_role?: string | null
          user_id?: string | null
        }
        Update: {
          activated_at?: string | null
          cohort_id?: string | null
          course_key?: string | null
          created_at?: string | null
          email?: string
          enrolled_at?: string | null
          full_name?: string | null
          id?: string
          notes?: string | null
          pending_mentor?: boolean
          pending_role?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_enrollments_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "cohorts"
            referencedColumns: ["id"]
          },
        ]
      }
      therapist_checkins: {
        Row: {
          answer_numeric: number | null
          answer_value: string | null
          created_at: string | null
          id: string
          question_key: string
          user_id: string | null
        }
        Insert: {
          answer_numeric?: number | null
          answer_value?: string | null
          created_at?: string | null
          id?: string
          question_key: string
          user_id?: string | null
        }
        Update: {
          answer_numeric?: number | null
          answer_value?: string | null
          created_at?: string | null
          id?: string
          question_key?: string
          user_id?: string | null
        }
        Relationships: []
      }
      therapist_deliverables: {
        Row: {
          content: Json
          created_at: string
          edited_content: Json | null
          id: string
          inputs: Json
          tool: string
          updated_at: string
          user_id: string
          version: number
        }
        Insert: {
          content: Json
          created_at?: string
          edited_content?: Json | null
          id?: string
          inputs?: Json
          tool: string
          updated_at?: string
          user_id: string
          version?: number
        }
        Update: {
          content?: Json
          created_at?: string
          edited_content?: Json | null
          id?: string
          inputs?: Json
          tool?: string
          updated_at?: string
          user_id?: string
          version?: number
        }
        Relationships: []
      }
      therapist_journeys: {
        Row: {
          checkin_due: boolean | null
          checkin_question: string | null
          checkin_stage: string | null
          completed_stages: string[]
          connection_bridge_output: Json | null
          contact_finder_output: Json | null
          created_at: string
          health_score: number | null
          id: string
          niche_output: Json | null
          pricing_output: Json | null
          reflection: Json
          score_breakdown: Json | null
          score_history: Json | null
          score_updated_at: string | null
          self_presentation_output: Json | null
          step_number: number
          stuck_points: string[]
          updated_at: string
          user_id: string
        }
        Insert: {
          checkin_due?: boolean | null
          checkin_question?: string | null
          checkin_stage?: string | null
          completed_stages?: string[]
          connection_bridge_output?: Json | null
          contact_finder_output?: Json | null
          created_at?: string
          health_score?: number | null
          id?: string
          niche_output?: Json | null
          pricing_output?: Json | null
          reflection?: Json
          score_breakdown?: Json | null
          score_history?: Json | null
          score_updated_at?: string | null
          self_presentation_output?: Json | null
          step_number?: number
          stuck_points?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          checkin_due?: boolean | null
          checkin_question?: string | null
          checkin_stage?: string | null
          completed_stages?: string[]
          connection_bridge_output?: Json | null
          contact_finder_output?: Json | null
          created_at?: string
          health_score?: number | null
          id?: string
          niche_output?: Json | null
          pricing_output?: Json | null
          reflection?: Json
          score_breakdown?: Json | null
          score_history?: Json | null
          score_updated_at?: string | null
          self_presentation_output?: Json | null
          step_number?: number
          stuck_points?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      therapist_leads: {
        Row: {
          created_at: string
          id: string
          message: string | null
          name: string
          phone: string
          slug: string
          therapist_user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message?: string | null
          name: string
          phone: string
          slug: string
          therapist_user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string | null
          name?: string
          phone?: string
          slug?: string
          therapist_user_id?: string
        }
        Relationships: []
      }
      therapist_profiles: {
        Row: {
          profile: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          profile?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          profile?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      therapist_score_events: {
        Row: {
          created_at: string | null
          event_data: Json | null
          event_type: string
          id: string
          score_delta: number | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          event_data?: Json | null
          event_type: string
          id?: string
          score_delta?: number | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          event_data?: Json | null
          event_type?: string
          id?: string
          score_delta?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      therapist_websites: {
        Row: {
          calendar_link: string | null
          contact_method: string
          content: Json
          created_at: string
          id: string
          is_published: boolean
          slug: string
          updated_at: string
          user_id: string
        }
        Insert: {
          calendar_link?: string | null
          contact_method?: string
          content?: Json
          created_at?: string
          id?: string
          is_published?: boolean
          slug: string
          updated_at?: string
          user_id: string
        }
        Update: {
          calendar_link?: string | null
          contact_method?: string
          content?: Json
          created_at?: string
          id?: string
          is_published?: boolean
          slug?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_ai_keys: {
        Row: {
          created_at: string
          encrypted_key: string
          key_hint: string
          last_error: string | null
          last_validated_at: string | null
          provider: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          encrypted_key: string
          key_hint: string
          last_error?: string | null
          last_validated_at?: string | null
          provider?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          encrypted_key?: string
          key_hint?: string
          last_error?: string | null
          last_validated_at?: string | null
          provider?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_lesson_notes: {
        Row: {
          content: string
          created_at: string | null
          id: string
          lesson_id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          content?: string
          created_at?: string | null
          id?: string
          lesson_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          lesson_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_lesson_notes_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      user_lesson_progress: {
        Row: {
          created_at: string | null
          id: string
          last_position_seconds: number | null
          last_watched_at: string | null
          lesson_id: string
          user_id: string
          video_id: string | null
          watched: boolean | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          last_position_seconds?: number | null
          last_watched_at?: string | null
          lesson_id: string
          user_id: string
          video_id?: string | null
          watched?: boolean | null
        }
        Update: {
          created_at?: string | null
          id?: string
          last_position_seconds?: number | null
          last_watched_at?: string | null
          lesson_id?: string
          user_id?: string
          video_id?: string | null
          watched?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "user_lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_lesson_progress_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "media_library"
            referencedColumns: ["id"]
          },
        ]
      }
      user_tool_access: {
        Row: {
          bot_key: string
          expires_at: string | null
          granted_at: string
          id: string
          source: string
          transaction_id: string | null
          user_id: string
        }
        Insert: {
          bot_key: string
          expires_at?: string | null
          granted_at?: string
          id?: string
          source: string
          transaction_id?: string | null
          user_id: string
        }
        Update: {
          bot_key?: string
          expires_at?: string | null
          granted_at?: string
          id?: string
          source?: string
          transaction_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      qa_threads_safe: {
        Row: {
          answer: string | null
          answered_at: string | null
          created_at: string | null
          id: string | null
          is_my_question: boolean | null
          is_public: boolean | null
          lesson_id: string | null
          question: string | null
          user_id: string | null
        }
        Insert: {
          answer?: string | null
          answered_at?: string | null
          created_at?: string | null
          id?: string | null
          is_my_question?: never
          is_public?: boolean | null
          lesson_id?: string | null
          question?: string | null
          user_id?: never
        }
        Update: {
          answer?: string | null
          answered_at?: string | null
          created_at?: string | null
          id?: string | null
          is_my_question?: never
          is_public?: boolean | null
          lesson_id?: string | null
          question?: string | null
          user_id?: never
        }
        Relationships: [
          {
            foreignKeyName: "qa_threads_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      admin_diagnosis_completers: {
        Args: never
        Returns: {
          clicked_buy: boolean
          display_name: string
          email: string
          finished_on: string
          has_report: boolean
          recommended_tool: string
        }[]
      }
      admin_report_links_for_completers: {
        Args: { p_days?: number }
        Returns: {
          email: string
          token: string
        }[]
      }
      admin_funnel_overview: {
        Args: { p_since?: string; p_until?: string }
        Returns: Json
      }
      admin_list_unconfirmed_user_ids: {
        Args: never
        Returns: {
          user_id: string
        }[]
      }
      get_user_access: {
        Args: { _user_id: string }
        Returns: {
          has_paid: boolean
          plan: string
          trial_active: boolean
          trial_ends_at: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_course_member: { Args: { _user_id: string }; Returns: boolean }
      is_enrolled_in_course: {
        Args: { _course_key: string; _user_id: string }
        Returns: boolean
      }
      is_expert_reviewer: { Args: never; Returns: boolean }
      is_mentor_trial_open: { Args: never; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "user" | "course_member" | "mentor"
      intended_use: "intro" | "practice" | "deepening" | "reference" | "bonus"
      media_kind: "video" | "document" | "presentation" | "audio" | "link"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user", "course_member", "mentor"],
      intended_use: ["intro", "practice", "deepening", "reference", "bonus"],
      media_kind: ["video", "document", "presentation", "audio", "link"],
    },
  },
} as const
