
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "activities": {
                  Row: {
                    "actor_id": string | null,"created_at": string,"entity_id": string | null,"entity_type": string,"id": string,"lead_id": string | null,"message": string,"metadata": NonNullable<Json>,"type": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"created_at"?: string,"entity_id"?: string | null,"entity_type": string,"id"?: string,"lead_id"?: string | null,"message": string,"metadata"?: NonNullable<Json>,"type": string,"workspace_id": string
                  }
                  Update: {
                    "actor_id"?: string | null,"created_at"?: string,"entity_id"?: string | null,"entity_type"?: string,"id"?: string,"lead_id"?: string | null,"message"?: string,"metadata"?: NonNullable<Json>,"type"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "activities_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activities_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activities_workspace_id_lead_id_fkey"
      columns: ["workspace_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["workspace_id","id"]
    }
                  ]
                },"appointments": {
                  Row: {
                    "assigned_to": string | null,"created_at": string,"created_by": string | null,"customer_confirmed_at": string | null,"description": string | null,"ends_at": string,"id": string,"is_demo": boolean,"lead_id": string | null,"location": string | null,"reminder_at": string | null,"reminder_sent_at": string | null,"starts_at": string,"status": string,"title": string,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_to"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_confirmed_at"?: string | null,"description"?: string | null,"ends_at": string,"id"?: string,"is_demo"?: boolean,"lead_id"?: string | null,"location"?: string | null,"reminder_at"?: string | null,"reminder_sent_at"?: string | null,"starts_at": string,"status"?: string,"title": string,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "assigned_to"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_confirmed_at"?: string | null,"description"?: string | null,"ends_at"?: string,"id"?: string,"is_demo"?: boolean,"lead_id"?: string | null,"location"?: string | null,"reminder_at"?: string | null,"reminder_sent_at"?: string | null,"starts_at"?: string,"status"?: string,"title"?: string,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "appointments_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appointments_workspace_id_assigned_to_fkey"
      columns: ["workspace_id","assigned_to"]
isOneToOne: false
      referencedRelation: "workspace_members"
      referencedColumns: ["workspace_id","user_id"]
    },{
      foreignKeyName: "appointments_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appointments_workspace_id_lead_id_fkey"
      columns: ["workspace_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["workspace_id","id"]
    }
                  ]
                },"assistant_settings": {
                  Row: {
                    "ai_disclosure": string,"behavior": string | null,"business_name": string | null,"created_at": string,"emergency_keywords": (string)[],"emergency_rules": string | null,"escalation_phone": string | null,"faqs": NonNullable<Json>,"greeting": string | null,"language": string,"mode": string,"notify_on_emergency": boolean,"record_transcripts": boolean,"updated_at": string,"updated_by": string | null,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_disclosure"?: string,"behavior"?: string | null,"business_name"?: string | null,"created_at"?: string,"emergency_keywords"?: (string)[],"emergency_rules"?: string | null,"escalation_phone"?: string | null,"faqs"?: NonNullable<Json>,"greeting"?: string | null,"language"?: string,"mode"?: string,"notify_on_emergency"?: boolean,"record_transcripts"?: boolean,"updated_at"?: string,"updated_by"?: string | null,"workspace_id": string
                  }
                  Update: {
                    "ai_disclosure"?: string,"behavior"?: string | null,"business_name"?: string | null,"created_at"?: string,"emergency_keywords"?: (string)[],"emergency_rules"?: string | null,"escalation_phone"?: string | null,"faqs"?: NonNullable<Json>,"greeting"?: string | null,"language"?: string,"mode"?: string,"notify_on_emergency"?: boolean,"record_transcripts"?: boolean,"updated_at"?: string,"updated_by"?: string | null,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "assistant_settings_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assistant_settings_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: true
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_logs": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"entity_id": string | null,"entity_type": string | null,"id": string,"metadata": NonNullable<Json>,"workspace_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"entity_id"?: string | null,"entity_type"?: string | null,"id"?: string,"metadata"?: NonNullable<Json>,"workspace_id"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"entity_id"?: string | null,"entity_type"?: string | null,"id"?: string,"metadata"?: NonNullable<Json>,"workspace_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_logs_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "audit_logs_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"callback_tasks": {
                  Row: {
                    "assigned_to": string | null,"call_id": string | null,"completed_at": string | null,"contact_name": string | null,"created_at": string,"created_by": string | null,"due_at": string,"id": string,"is_demo": boolean,"lead_id": string | null,"notes": string | null,"phone": string | null,"priority": string,"reminder_sent_at": string | null,"status": string,"title": string,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_to"?: string | null,"call_id"?: string | null,"completed_at"?: string | null,"contact_name"?: string | null,"created_at"?: string,"created_by"?: string | null,"due_at": string,"id"?: string,"is_demo"?: boolean,"lead_id"?: string | null,"notes"?: string | null,"phone"?: string | null,"priority"?: string,"reminder_sent_at"?: string | null,"status"?: string,"title": string,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "assigned_to"?: string | null,"call_id"?: string | null,"completed_at"?: string | null,"contact_name"?: string | null,"created_at"?: string,"created_by"?: string | null,"due_at"?: string,"id"?: string,"is_demo"?: boolean,"lead_id"?: string | null,"notes"?: string | null,"phone"?: string | null,"priority"?: string,"reminder_sent_at"?: string | null,"status"?: string,"title"?: string,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "callback_tasks_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "callback_tasks_workspace_id_assigned_to_fkey"
      columns: ["workspace_id","assigned_to"]
isOneToOne: false
      referencedRelation: "workspace_members"
      referencedColumns: ["workspace_id","user_id"]
    },{
      foreignKeyName: "callback_tasks_workspace_id_call_id_fkey"
      columns: ["workspace_id","call_id"]
isOneToOne: false
      referencedRelation: "calls"
      referencedColumns: ["workspace_id","id"]
    },{
      foreignKeyName: "callback_tasks_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "callback_tasks_workspace_id_lead_id_fkey"
      columns: ["workspace_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["workspace_id","id"]
    }
                  ]
                },"calls": {
                  Row: {
                    "ai_extraction": Json | null,"caller_name": string | null,"caller_phone": string | null,"created_at": string,"created_by": string | null,"direction": string,"duration_seconds": number,"external_call_id": string | null,"id": string,"is_demo": boolean,"lead_id": string | null,"needs_review": boolean,"outcome": string,"provider": string | null,"source": string,"started_at": string,"status": string,"summary": string | null,"transcript": string | null,"transcript_consent": boolean,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_extraction"?: Json | null,"caller_name"?: string | null,"caller_phone"?: string | null,"created_at"?: string,"created_by"?: string | null,"direction"?: string,"duration_seconds"?: number,"external_call_id"?: string | null,"id"?: string,"is_demo"?: boolean,"lead_id"?: string | null,"needs_review"?: boolean,"outcome"?: string,"provider"?: string | null,"source"?: string,"started_at"?: string,"status"?: string,"summary"?: string | null,"transcript"?: string | null,"transcript_consent"?: boolean,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "ai_extraction"?: Json | null,"caller_name"?: string | null,"caller_phone"?: string | null,"created_at"?: string,"created_by"?: string | null,"direction"?: string,"duration_seconds"?: number,"external_call_id"?: string | null,"id"?: string,"is_demo"?: boolean,"lead_id"?: string | null,"needs_review"?: boolean,"outcome"?: string,"provider"?: string | null,"source"?: string,"started_at"?: string,"status"?: string,"summary"?: string | null,"transcript"?: string | null,"transcript_consent"?: boolean,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "calls_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "calls_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "calls_workspace_id_lead_id_fkey"
      columns: ["workspace_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["workspace_id","id"]
    }
                  ]
                },"integration_secrets": {
                  Row: {
                    "api_key_encrypted": string | null,"integration_id": string,"updated_at": string,"webhook_secret_encrypted": string | null,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "api_key_encrypted"?: string | null,"integration_id": string,"updated_at"?: string,"webhook_secret_encrypted"?: string | null,"workspace_id": string
                  }
                  Update: {
                    "api_key_encrypted"?: string | null,"integration_id"?: string,"updated_at"?: string,"webhook_secret_encrypted"?: string | null,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "integration_secrets_integration_id_fkey"
      columns: ["integration_id"]
isOneToOne: true
      referencedRelation: "integrations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "integration_secrets_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"integrations": {
                  Row: {
                    "config": NonNullable<Json>,"created_at": string,"id": string,"kind": string,"last_error_at": string | null,"last_error_message": string | null,"last_event_at": string | null,"last_tested_at": string | null,"provider": string,"secret_hint": string | null,"status": string,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "config"?: NonNullable<Json>,"created_at"?: string,"id"?: string,"kind": string,"last_error_at"?: string | null,"last_error_message"?: string | null,"last_event_at"?: string | null,"last_tested_at"?: string | null,"provider"?: string,"secret_hint"?: string | null,"status"?: string,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "config"?: NonNullable<Json>,"created_at"?: string,"id"?: string,"kind"?: string,"last_error_at"?: string | null,"last_error_message"?: string | null,"last_event_at"?: string | null,"last_tested_at"?: string | null,"provider"?: string,"secret_hint"?: string | null,"status"?: string,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "integrations_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"leads": {
                  Row: {
                    "assigned_to": string | null,"city": string | null,"created_at": string,"created_by": string | null,"email": string | null,"id": string,"is_demo": boolean,"name": string,"needs_review": boolean,"phone": string | null,"postal_code": string | null,"problem_description": string | null,"source": string,"status": string,"street": string | null,"trade": string,"uncertain_fields": (string)[],"updated_at": string,"urgency": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_to"?: string | null,"city"?: string | null,"created_at"?: string,"created_by"?: string | null,"email"?: string | null,"id"?: string,"is_demo"?: boolean,"name": string,"needs_review"?: boolean,"phone"?: string | null,"postal_code"?: string | null,"problem_description"?: string | null,"source"?: string,"status"?: string,"street"?: string | null,"trade"?: string,"uncertain_fields"?: (string)[],"updated_at"?: string,"urgency"?: string,"workspace_id": string
                  }
                  Update: {
                    "assigned_to"?: string | null,"city"?: string | null,"created_at"?: string,"created_by"?: string | null,"email"?: string | null,"id"?: string,"is_demo"?: boolean,"name"?: string,"needs_review"?: boolean,"phone"?: string | null,"postal_code"?: string | null,"problem_description"?: string | null,"source"?: string,"status"?: string,"street"?: string | null,"trade"?: string,"uncertain_fields"?: (string)[],"updated_at"?: string,"urgency"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "leads_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "leads_workspace_id_assigned_to_fkey"
      columns: ["workspace_id","assigned_to"]
isOneToOne: false
      referencedRelation: "workspace_members"
      referencedColumns: ["workspace_id","user_id"]
    },{
      foreignKeyName: "leads_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"notification_preferences": {
                  Row: {
                    "email_callbacks_due": boolean,"email_consent_at": string | null,"email_new_inquiry": boolean,"email_urgent": boolean,"updated_at": string,"user_id": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "email_callbacks_due"?: boolean,"email_consent_at"?: string | null,"email_new_inquiry"?: boolean,"email_urgent"?: boolean,"updated_at"?: string,"user_id": string,"workspace_id": string
                  }
                  Update: {
                    "email_callbacks_due"?: boolean,"email_consent_at"?: string | null,"email_new_inquiry"?: boolean,"email_urgent"?: boolean,"updated_at"?: string,"user_id"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notification_preferences_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notification_preferences_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "body": string | null,"created_at": string,"dedupe_key": string | null,"id": string,"link": string | null,"read_at": string | null,"title": string,"type": string,"user_id": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"created_at"?: string,"dedupe_key"?: string | null,"id"?: string,"link"?: string | null,"read_at"?: string | null,"title": string,"type": string,"user_id": string,"workspace_id": string
                  }
                  Update: {
                    "body"?: string | null,"created_at"?: string,"dedupe_key"?: string | null,"id"?: string,"link"?: string | null,"read_at"?: string | null,"title"?: string,"type"?: string,"user_id"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"offers": {
                  Row: {
                    "amount_cents": number,"created_at": string,"created_by": string | null,"currency": string,"customer_name": string,"follow_up_date": string | null,"follow_up_draft": string | null,"id": string,"is_demo": boolean,"last_followed_up_at": string | null,"lead_id": string | null,"notes": string | null,"offer_date": string,"reminder_sent_for": string | null,"status": string,"title": string,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"customer_name": string,"follow_up_date"?: string | null,"follow_up_draft"?: string | null,"id"?: string,"is_demo"?: boolean,"last_followed_up_at"?: string | null,"lead_id"?: string | null,"notes"?: string | null,"offer_date"?: string,"reminder_sent_for"?: string | null,"status"?: string,"title": string,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "amount_cents"?: number,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"customer_name"?: string,"follow_up_date"?: string | null,"follow_up_draft"?: string | null,"id"?: string,"is_demo"?: boolean,"last_followed_up_at"?: string | null,"lead_id"?: string | null,"notes"?: string | null,"offer_date"?: string,"reminder_sent_for"?: string | null,"status"?: string,"title"?: string,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "offers_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "offers_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "offers_workspace_id_lead_id_fkey"
      columns: ["workspace_id","lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["workspace_id","id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"email": string,"full_name": string | null,"id": string,"is_platform_admin": boolean,"phone": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"full_name"?: string | null,"id": string,"is_platform_admin"?: boolean,"phone"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"full_name"?: string | null,"id"?: string,"is_platform_admin"?: boolean,"phone"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"subscriptions": {
                  Row: {
                    "cancel_at_period_end": boolean,"created_at": string,"current_period_end": string | null,"id": string,"livemode": boolean,"plan": string,"status": string,"stripe_customer_id": string | null,"stripe_price_id": string | null,"stripe_subscription_id": string | null,"trial_ends_at": string | null,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cancel_at_period_end"?: boolean,"created_at"?: string,"current_period_end"?: string | null,"id"?: string,"livemode"?: boolean,"plan"?: string,"status"?: string,"stripe_customer_id"?: string | null,"stripe_price_id"?: string | null,"stripe_subscription_id"?: string | null,"trial_ends_at"?: string | null,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "cancel_at_period_end"?: boolean,"created_at"?: string,"current_period_end"?: string | null,"id"?: string,"livemode"?: boolean,"plan"?: string,"status"?: string,"stripe_customer_id"?: string | null,"stripe_price_id"?: string | null,"stripe_subscription_id"?: string | null,"trial_ends_at"?: string | null,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subscriptions_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: true
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"usage_records": {
                  Row: {
                    "id": string,"metric": string,"occurred_at": string,"quantity": number,"source_id": string | null,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"metric": string,"occurred_at"?: string,"quantity"?: number,"source_id"?: string | null,"workspace_id": string
                  }
                  Update: {
                    "id"?: string,"metric"?: string,"occurred_at"?: string,"quantity"?: number,"source_id"?: string | null,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "usage_records_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"webhook_events": {
                  Row: {
                    "attempts": number,"error_message": string | null,"event_id": string,"event_type": string | null,"id": string,"integration_id": string | null,"payload_sha256": string | null,"processed_at": string | null,"provider": string,"received_at": string,"source": string,"status": string,"workspace_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"error_message"?: string | null,"event_id": string,"event_type"?: string | null,"id"?: string,"integration_id"?: string | null,"payload_sha256"?: string | null,"processed_at"?: string | null,"provider": string,"received_at"?: string,"source": string,"status"?: string,"workspace_id"?: string | null
                  }
                  Update: {
                    "attempts"?: number,"error_message"?: string | null,"event_id"?: string,"event_type"?: string | null,"id"?: string,"integration_id"?: string | null,"payload_sha256"?: string | null,"processed_at"?: string | null,"provider"?: string,"received_at"?: string,"source"?: string,"status"?: string,"workspace_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "webhook_events_integration_id_fkey"
      columns: ["integration_id"]
isOneToOne: false
      referencedRelation: "integrations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "webhook_events_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"workspace_invitations": {
                  Row: {
                    "accepted_at": string | null,"created_at": string,"email": string,"expires_at": string,"id": string,"invited_by": string | null,"revoked_at": string | null,"role": string,"token_hash": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"created_at"?: string,"email": string,"expires_at"?: string,"id"?: string,"invited_by"?: string | null,"revoked_at"?: string | null,"role"?: string,"token_hash": string,"workspace_id": string
                  }
                  Update: {
                    "accepted_at"?: string | null,"created_at"?: string,"email"?: string,"expires_at"?: string,"id"?: string,"invited_by"?: string | null,"revoked_at"?: string | null,"role"?: string,"token_hash"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workspace_invitations_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workspace_invitations_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"workspace_members": {
                  Row: {
                    "created_at": string,"id": string,"role": string,"updated_at": string,"user_id": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"role"?: string,"updated_at"?: string,"user_id": string,"workspace_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"role"?: string,"updated_at"?: string,"user_id"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workspace_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workspace_members_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"workspaces": {
                  Row: {
                    "city": string | null,"contact_name": string | null,"created_at": string,"created_by": string | null,"data_retention_days": number,"email": string | null,"id": string,"name": string,"onboarding_completed_at": string | null,"opening_hours": NonNullable<Json>,"phone": string | null,"postal_code": string | null,"street": string | null,"timezone": string,"trade": string,"transcript_retention_days": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "city"?: string | null,"contact_name"?: string | null,"created_at"?: string,"created_by"?: string | null,"data_retention_days"?: number,"email"?: string | null,"id"?: string,"name": string,"onboarding_completed_at"?: string | null,"opening_hours"?: NonNullable<Json>,"phone"?: string | null,"postal_code"?: string | null,"street"?: string | null,"timezone"?: string,"trade"?: string,"transcript_retention_days"?: number,"updated_at"?: string
                  }
                  Update: {
                    "city"?: string | null,"contact_name"?: string | null,"created_at"?: string,"created_by"?: string | null,"data_retention_days"?: number,"email"?: string | null,"id"?: string,"name"?: string,"onboarding_completed_at"?: string | null,"opening_hours"?: NonNullable<Json>,"phone"?: string | null,"postal_code"?: string | null,"street"?: string | null,"timezone"?: string,"trade"?: string,"transcript_retention_days"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_invitation":
{ Args: { "p_token": string }; Returns: string
                           },
"add_activity":
{ Args: { "p_entity_id": string,"p_entity_type": string,"p_lead": string,"p_message": string,"p_metadata"?: Json,"p_type": string,"p_workspace": string }; Returns: undefined
                           },
"create_workspace":
{ Args: { "p_contact_name": string,"p_email": string,"p_name": string,"p_phone": string,"p_timezone"?: string,"p_trade": string }; Returns: string
                           },
"is_workspace_member":
{ Args: { "ws": string }; Returns: boolean
                           },
"is_workspace_owner":
{ Args: { "ws": string }; Returns: boolean
                           },
"label_de":
{ Args: { "kind": string,"val": string }; Returns: string
                           },
"log_audit":
{ Args: { "p_action": string,"p_entity_id"?: string,"p_entity_type"?: string,"p_metadata"?: Json,"p_workspace": string }; Returns: undefined
                           },
"notify_workspace":
{ Args: { "p_body": string,"p_dedupe"?: string,"p_exclude"?: string,"p_link": string,"p_only_user"?: string,"p_title": string,"p_type": string,"p_workspace": string }; Returns: number
                           },
"purge_expired_data":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"run_due_reminders":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"shares_workspace_with":
{ Args: { "other": string }; Returns: boolean
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
