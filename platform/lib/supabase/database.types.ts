
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "appeals": {
                  Row: {
                    "body": string,"clip_id": string,"clipper_id": string,"created_at": string,"decided_at": string | null,"decided_by": string | null,"decision_note": string | null,"evidence_file_id": string | null,"id": string,"owed": number,"owed_paid": number,"owed_paid_at": string | null,"owed_txn_id": string | null,"review_id": string | null,"status": Database["public"]['Enums']["appeal_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"clip_id": string,"clipper_id": string,"created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"decision_note"?: string | null,"evidence_file_id"?: string | null,"id"?: string,"owed"?: number,"owed_paid"?: number,"owed_paid_at"?: string | null,"owed_txn_id"?: string | null,"review_id"?: string | null,"status"?: Database["public"]['Enums']["appeal_status"]
                  }
                  Update: {
                    "body"?: string,"clip_id"?: string,"clipper_id"?: string,"created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"decision_note"?: string | null,"evidence_file_id"?: string | null,"id"?: string,"owed"?: number,"owed_paid"?: number,"owed_paid_at"?: string | null,"owed_txn_id"?: string | null,"review_id"?: string | null,"status"?: Database["public"]['Enums']["appeal_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "appeals_clip_id_fkey"
      columns: ["clip_id"]
isOneToOne: false
      referencedRelation: "clips"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appeals_clipper_id_fkey"
      columns: ["clipper_id"]
isOneToOne: false
      referencedRelation: "clipper_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "appeals_decided_by_fkey"
      columns: ["decided_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appeals_evidence_file_id_fkey"
      columns: ["evidence_file_id"]
isOneToOne: false
      referencedRelation: "files"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appeals_owed_txn_id_fkey"
      columns: ["owed_txn_id"]
isOneToOne: false
      referencedRelation: "ledger_transactions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appeals_review_id_fkey"
      columns: ["review_id"]
isOneToOne: false
      referencedRelation: "clip_reviews"
      referencedColumns: ["id"]
    }
                  ]
                },"audience_proofs": {
                  Row: {
                    "clip_id": string,"decided_at": string | null,"decided_by": string | null,"decision_note": string | null,"file_id": string,"id": string,"note": string | null,"status": string,"submitted_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "clip_id": string,"decided_at"?: string | null,"decided_by"?: string | null,"decision_note"?: string | null,"file_id": string,"id"?: string,"note"?: string | null,"status"?: string,"submitted_at"?: string
                  }
                  Update: {
                    "clip_id"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"decision_note"?: string | null,"file_id"?: string,"id"?: string,"note"?: string | null,"status"?: string,"submitted_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "audience_proofs_clip_id_fkey"
      columns: ["clip_id"]
isOneToOne: false
      referencedRelation: "clips"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "audience_proofs_decided_by_fkey"
      columns: ["decided_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "audience_proofs_file_id_fkey"
      columns: ["file_id"]
isOneToOne: true
      referencedRelation: "files"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_log": {
                  Row: {
                    "action": string,"actor_id": string | null,"actor_role": string | null,"after": Json | null,"at": string,"before": Json | null,"entity": string,"entity_id": string | null,"id": number,"ip": unknown,"request_id": string | null,"user_agent": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"actor_role"?: string | null,"after"?: Json | null,"at"?: string,"before"?: Json | null,"entity": string,"entity_id"?: string | null,"id"?: never,"ip"?: unknown,"request_id"?: string | null,"user_agent"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"actor_role"?: string | null,"after"?: Json | null,"at"?: string,"before"?: Json | null,"entity"?: string,"entity_id"?: string | null,"id"?: never,"ip"?: unknown,"request_id"?: string | null,"user_agent"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"campaign_assets": {
                  Row: {
                    "added_by": string | null,"campaign_id": string,"created_at": string,"file_id": string | null,"id": string,"kind": Database["public"]['Enums']["asset_kind"],"title": string | null,"url": string | null,"visible_to_clippers": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "added_by"?: string | null,"campaign_id": string,"created_at"?: string,"file_id"?: string | null,"id"?: string,"kind": Database["public"]['Enums']["asset_kind"],"title"?: string | null,"url"?: string | null,"visible_to_clippers"?: boolean
                  }
                  Update: {
                    "added_by"?: string | null,"campaign_id"?: string,"created_at"?: string,"file_id"?: string | null,"id"?: string,"kind"?: Database["public"]['Enums']["asset_kind"],"title"?: string | null,"url"?: string | null,"visible_to_clippers"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "campaign_assets_added_by_fkey"
      columns: ["added_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "campaign_assets_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "campaign_assets_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "clipper_campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "campaign_assets_file_id_fkey"
      columns: ["file_id"]
isOneToOne: true
      referencedRelation: "files"
      referencedColumns: ["id"]
    }
                  ]
                },"campaign_participants": {
                  Row: {
                    "accepted_terms_version": number,"campaign_id": string,"clipper_id": string,"id": string,"joined_at": string,"removal_reason": string | null,"status": Database["public"]['Enums']["participant_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_terms_version": number,"campaign_id": string,"clipper_id": string,"id"?: string,"joined_at"?: string,"removal_reason"?: string | null,"status"?: Database["public"]['Enums']["participant_status"]
                  }
                  Update: {
                    "accepted_terms_version"?: number,"campaign_id"?: string,"clipper_id"?: string,"id"?: string,"joined_at"?: string,"removal_reason"?: string | null,"status"?: Database["public"]['Enums']["participant_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "campaign_participants_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "campaign_participants_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "clipper_campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "campaign_participants_clipper_id_fkey"
      columns: ["clipper_id"]
isOneToOne: false
      referencedRelation: "clipper_profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"campaign_state_events": {
                  Row: {
                    "actor_id": string | null,"at": string,"campaign_id": string,"from_status": Database["public"]['Enums']["campaign_status"] | null,"id": string,"reason": string | null,"to_status": Database["public"]['Enums']["campaign_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"at"?: string,"campaign_id": string,"from_status"?: Database["public"]['Enums']["campaign_status"] | null,"id"?: string,"reason"?: string | null,"to_status": Database["public"]['Enums']["campaign_status"]
                  }
                  Update: {
                    "actor_id"?: string | null,"at"?: string,"campaign_id"?: string,"from_status"?: Database["public"]['Enums']["campaign_status"] | null,"id"?: string,"reason"?: string | null,"to_status"?: Database["public"]['Enums']["campaign_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "campaign_state_events_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "campaign_state_events_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "campaign_state_events_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "clipper_campaigns"
      referencedColumns: ["id"]
    }
                  ]
                },"campaign_stats": {
                  Row: {
                    "approved_views": number,"campaign_id": string,"clippers_count": number,"clips_approved": number,"clips_submitted": number,"remaining": number,"reserved": number,"spent": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "approved_views"?: number,"campaign_id": string,"clippers_count"?: number,"clips_approved"?: number,"clips_submitted"?: number,"remaining"?: number,"reserved"?: number,"spent"?: number,"updated_at"?: string
                  }
                  Update: {
                    "approved_views"?: number,"campaign_id"?: string,"clippers_count"?: number,"clips_approved"?: number,"clips_submitted"?: number,"remaining"?: number,"reserved"?: number,"spent"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "campaign_stats_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: true
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "campaign_stats_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: true
      referencedRelation: "clipper_campaigns"
      referencedColumns: ["id"]
    }
                  ]
                },"campaign_terms_versions": {
                  Row: {
                    "body_ar": string,"body_en": string | null,"campaign_id": string,"change_note": string | null,"id": string,"published_at": string,"published_by": string | null,"requirements": NonNullable<Json>,"terms": NonNullable<Json>,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "body_ar": string,"body_en"?: string | null,"campaign_id": string,"change_note"?: string | null,"id"?: string,"published_at"?: string,"published_by"?: string | null,"requirements"?: NonNullable<Json>,"terms"?: NonNullable<Json>,"version": number
                  }
                  Update: {
                    "body_ar"?: string,"body_en"?: string | null,"campaign_id"?: string,"change_note"?: string | null,"id"?: string,"published_at"?: string,"published_by"?: string | null,"requirements"?: NonNullable<Json>,"terms"?: NonNullable<Json>,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "campaign_terms_versions_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "campaign_terms_versions_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "clipper_campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "campaign_terms_versions_published_by_fkey"
      columns: ["published_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"campaigns": {
                  Row: {
                    "audience_note": string | null,"audience_rule": Json | null,"category": string | null,"client_can_review": boolean,"clip_cap": number | null,"clipper_cap": number | null,"close_submissions_pct": number | null,"code": string,"completed_at": string | null,"completion_reason": string | null,"cover_allowed_by": string | null,"cover_file_id": string | null,"created_at": string,"created_by": string | null,"current_terms_version": number | null,"earning_window_days": number | null,"ends_at": string | null,"fee_amount": number | null,"fee_model": Json | null,"fixed_reward": number | null,"hold_days": number | null,"id": string,"is_demo": boolean,"managed_by": string | null,"min_views": number,"min_views_mode": string | null,"objective": string | null,"org_id": string,"pause_request_note": string | null,"pause_requested_at": string | null,"pause_requested_by": string | null,"platforms": (Database["public"]['Enums']["platform_t"])[],"pricing_model": Database["public"]['Enums']["pricing_t"] | null,"rate_per_1000": number | null,"requested_budget": number | null,"review_reserve_pct": number | null,"rewards_budget": number | null,"settled_at": string | null,"starts_at": string | null,"status": Database["public"]['Enums']["campaign_status"],"status_reason": string | null,"submissions_closed_at": string | null,"title_ar": string,"title_en": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "audience_note"?: string | null,"audience_rule"?: Json | null,"category"?: string | null,"client_can_review"?: boolean,"clip_cap"?: number | null,"clipper_cap"?: number | null,"close_submissions_pct"?: number | null,"code"?: string,"completed_at"?: string | null,"completion_reason"?: string | null,"cover_allowed_by"?: string | null,"cover_file_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"current_terms_version"?: number | null,"earning_window_days"?: number | null,"ends_at"?: string | null,"fee_amount"?: number | null,"fee_model"?: Json | null,"fixed_reward"?: number | null,"hold_days"?: number | null,"id"?: string,"is_demo"?: boolean,"managed_by"?: string | null,"min_views"?: number,"min_views_mode"?: string | null,"objective"?: string | null,"org_id": string,"pause_request_note"?: string | null,"pause_requested_at"?: string | null,"pause_requested_by"?: string | null,"platforms": (Database["public"]['Enums']["platform_t"])[],"pricing_model"?: Database["public"]['Enums']["pricing_t"] | null,"rate_per_1000"?: number | null,"requested_budget"?: number | null,"review_reserve_pct"?: number | null,"rewards_budget"?: number | null,"settled_at"?: string | null,"starts_at"?: string | null,"status"?: Database["public"]['Enums']["campaign_status"],"status_reason"?: string | null,"submissions_closed_at"?: string | null,"title_ar": string,"title_en"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "audience_note"?: string | null,"audience_rule"?: Json | null,"category"?: string | null,"client_can_review"?: boolean,"clip_cap"?: number | null,"clipper_cap"?: number | null,"close_submissions_pct"?: number | null,"code"?: string,"completed_at"?: string | null,"completion_reason"?: string | null,"cover_allowed_by"?: string | null,"cover_file_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"current_terms_version"?: number | null,"earning_window_days"?: number | null,"ends_at"?: string | null,"fee_amount"?: number | null,"fee_model"?: Json | null,"fixed_reward"?: number | null,"hold_days"?: number | null,"id"?: string,"is_demo"?: boolean,"managed_by"?: string | null,"min_views"?: number,"min_views_mode"?: string | null,"objective"?: string | null,"org_id"?: string,"pause_request_note"?: string | null,"pause_requested_at"?: string | null,"pause_requested_by"?: string | null,"platforms"?: (Database["public"]['Enums']["platform_t"])[],"pricing_model"?: Database["public"]['Enums']["pricing_t"] | null,"rate_per_1000"?: number | null,"requested_budget"?: number | null,"review_reserve_pct"?: number | null,"rewards_budget"?: number | null,"settled_at"?: string | null,"starts_at"?: string | null,"status"?: Database["public"]['Enums']["campaign_status"],"status_reason"?: string | null,"submissions_closed_at"?: string | null,"title_ar"?: string,"title_en"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "campaigns_cover_file_id_fkey"
      columns: ["cover_file_id"]
isOneToOne: false
      referencedRelation: "files"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "campaigns_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "campaigns_managed_by_fkey"
      columns: ["managed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "campaigns_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "campaigns_pause_requested_by_fkey"
      columns: ["pause_requested_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"clip_reviews": {
                  Row: {
                    "at": string,"clip_id": string,"decision": Database["public"]['Enums']["review_decision"],"id": string,"note": string | null,"reason_code": string | null,"reviewer_id": string | null,"reviewer_side": Database["public"]['Enums']["review_side"]
                  }
                  ComputedFields: never
                  Insert: {
                    "at"?: string,"clip_id": string,"decision": Database["public"]['Enums']["review_decision"],"id"?: string,"note"?: string | null,"reason_code"?: string | null,"reviewer_id"?: string | null,"reviewer_side": Database["public"]['Enums']["review_side"]
                  }
                  Update: {
                    "at"?: string,"clip_id"?: string,"decision"?: Database["public"]['Enums']["review_decision"],"id"?: string,"note"?: string | null,"reason_code"?: string | null,"reviewer_id"?: string | null,"reviewer_side"?: Database["public"]['Enums']["review_side"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "clip_reviews_clip_id_fkey"
      columns: ["clip_id"]
isOneToOne: false
      referencedRelation: "clips"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "clip_reviews_reason_code_fkey"
      columns: ["reason_code"]
isOneToOne: false
      referencedRelation: "rejection_reasons"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "clip_reviews_reviewer_id_fkey"
      columns: ["reviewer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"clipper_applications": {
                  Row: {
                    "answers": NonNullable<Json>,"created_at": string,"decided_at": string | null,"decided_by": string | null,"decision_note": string | null,"id": string,"sample_links": (string)[],"status": Database["public"]['Enums']["application_status"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answers"?: NonNullable<Json>,"created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"decision_note"?: string | null,"id"?: string,"sample_links"?: (string)[],"status"?: Database["public"]['Enums']["application_status"],"user_id": string
                  }
                  Update: {
                    "answers"?: NonNullable<Json>,"created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"decision_note"?: string | null,"id"?: string,"sample_links"?: (string)[],"status"?: Database["public"]['Enums']["application_status"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "clipper_applications_decided_by_fkey"
      columns: ["decided_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "clipper_applications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "clipper_profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"clipper_profiles": {
                  Row: {
                    "approved_at": string | null,"approved_by": string | null,"bio": string | null,"city": string | null,"country": string | null,"created_at": string,"display_name": string,"status": Database["public"]['Enums']["clipper_status"],"suspension_reason": string | null,"tier": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "approved_at"?: string | null,"approved_by"?: string | null,"bio"?: string | null,"city"?: string | null,"country"?: string | null,"created_at"?: string,"display_name": string,"status"?: Database["public"]['Enums']["clipper_status"],"suspension_reason"?: string | null,"tier"?: string | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "approved_at"?: string | null,"approved_by"?: string | null,"bio"?: string | null,"city"?: string | null,"country"?: string | null,"created_at"?: string,"display_name"?: string,"status"?: Database["public"]['Enums']["clipper_status"],"suspension_reason"?: string | null,"tier"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "clipper_profiles_approved_by_fkey"
      columns: ["approved_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "clipper_profiles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"clipper_stats": {
                  Row: {
                    "approved_views": number,"available": number,"clipper_id": string,"clips_approved": number,"paid_total": number,"pending": number,"updated_at": string,"withdrawing": number
                  }
                  ComputedFields: never
                  Insert: {
                    "approved_views"?: number,"available"?: number,"clipper_id": string,"clips_approved"?: number,"paid_total"?: number,"pending"?: number,"updated_at"?: string,"withdrawing"?: number
                  }
                  Update: {
                    "approved_views"?: number,"available"?: number,"clipper_id"?: string,"clips_approved"?: number,"paid_total"?: number,"pending"?: number,"updated_at"?: string,"withdrawing"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "clipper_stats_clipper_id_fkey"
      columns: ["clipper_id"]
isOneToOne: true
      referencedRelation: "clipper_profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"clips": {
                  Row: {
                    "approved_views": number,"campaign_id": string,"clipper_id": string,"created_at": string,"decided_at": string | null,"fix_deadline": string | null,"id": string,"is_demo": boolean,"last_snapshot_at": string | null,"link_named_account": boolean,"platform": Database["public"]['Enums']["platform_t"],"platform_video_id": string,"published_at": string | null,"resubmission_count": number,"resubmit_note": string | null,"resubmitted_at": string | null,"review_started_at": string | null,"review_started_by": string | null,"social_account_id": string,"status": Database["public"]['Enums']["clip_status"],"submitted_at": string,"terms_version": number,"updated_at": string,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "approved_views"?: number,"campaign_id": string,"clipper_id": string,"created_at"?: string,"decided_at"?: string | null,"fix_deadline"?: string | null,"id"?: string,"is_demo"?: boolean,"last_snapshot_at"?: string | null,"link_named_account"?: boolean,"platform": Database["public"]['Enums']["platform_t"],"platform_video_id": string,"published_at"?: string | null,"resubmission_count"?: number,"resubmit_note"?: string | null,"resubmitted_at"?: string | null,"review_started_at"?: string | null,"review_started_by"?: string | null,"social_account_id": string,"status"?: Database["public"]['Enums']["clip_status"],"submitted_at"?: string,"terms_version": number,"updated_at"?: string,"url": string
                  }
                  Update: {
                    "approved_views"?: number,"campaign_id"?: string,"clipper_id"?: string,"created_at"?: string,"decided_at"?: string | null,"fix_deadline"?: string | null,"id"?: string,"is_demo"?: boolean,"last_snapshot_at"?: string | null,"link_named_account"?: boolean,"platform"?: Database["public"]['Enums']["platform_t"],"platform_video_id"?: string,"published_at"?: string | null,"resubmission_count"?: number,"resubmit_note"?: string | null,"resubmitted_at"?: string | null,"review_started_at"?: string | null,"review_started_by"?: string | null,"social_account_id"?: string,"status"?: Database["public"]['Enums']["clip_status"],"submitted_at"?: string,"terms_version"?: number,"updated_at"?: string,"url"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "clips_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "clips_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "clipper_campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "clips_campaign_id_terms_version_fkey"
      columns: ["campaign_id","terms_version"]
isOneToOne: false
      referencedRelation: "campaign_terms_versions"
      referencedColumns: ["campaign_id","version"]
    },{
      foreignKeyName: "clips_campaign_id_terms_version_fkey"
      columns: ["campaign_id","terms_version"]
isOneToOne: false
      referencedRelation: "clipper_campaign_terms"
      referencedColumns: ["campaign_id","version"]
    },{
      foreignKeyName: "clips_clipper_id_fkey"
      columns: ["clipper_id"]
isOneToOne: false
      referencedRelation: "clipper_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "clips_review_started_by_fkey"
      columns: ["review_started_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "clips_social_account_id_fkey"
      columns: ["social_account_id"]
isOneToOne: false
      referencedRelation: "social_accounts"
      referencedColumns: ["id"]
    }
                  ]
                },"email_deliveries": {
                  Row: {
                    "attempts": number,"claimed_at": string | null,"created_at": string,"last_error": string | null,"notification_id": string,"sent_at": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"claimed_at"?: string | null,"created_at"?: string,"last_error"?: string | null,"notification_id": string,"sent_at"?: string | null,"status"?: string
                  }
                  Update: {
                    "attempts"?: number,"claimed_at"?: string | null,"created_at"?: string,"last_error"?: string | null,"notification_id"?: string,"sent_at"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "email_deliveries_notification_id_fkey"
      columns: ["notification_id"]
isOneToOne: true
      referencedRelation: "notifications"
      referencedColumns: ["id"]
    }
                  ]
                },"erasure_requests": {
                  Row: {
                    "closed_at": string | null,"done_by": string | null,"id": string,"login_closed_at": string | null,"requested_at": string,"status": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "closed_at"?: string | null,"done_by"?: string | null,"id"?: string,"login_closed_at"?: string | null,"requested_at"?: string,"status"?: string,"user_id": string
                  }
                  Update: {
                    "closed_at"?: string | null,"done_by"?: string | null,"id"?: string,"login_closed_at"?: string | null,"requested_at"?: string,"status"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "erasure_requests_done_by_fkey"
      columns: ["done_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "erasure_requests_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"files": {
                  Row: {
                    "bucket": string,"campaign_id": string | null,"created_at": string,"delete_after": string | null,"id": string,"mime": string,"org_id": string | null,"owner_user_id": string | null,"path": string,"purpose": string,"removed_at": string | null,"scan_status": Database["public"]['Enums']["scan_status"],"sha256": string | null,"size_bytes": number
                  }
                  ComputedFields: never
                  Insert: {
                    "bucket": string,"campaign_id"?: string | null,"created_at"?: string,"delete_after"?: string | null,"id"?: string,"mime": string,"org_id"?: string | null,"owner_user_id"?: string | null,"path": string,"purpose": string,"removed_at"?: string | null,"scan_status"?: Database["public"]['Enums']["scan_status"],"sha256"?: string | null,"size_bytes": number
                  }
                  Update: {
                    "bucket"?: string,"campaign_id"?: string | null,"created_at"?: string,"delete_after"?: string | null,"id"?: string,"mime"?: string,"org_id"?: string | null,"owner_user_id"?: string | null,"path"?: string,"purpose"?: string,"removed_at"?: string | null,"scan_status"?: Database["public"]['Enums']["scan_status"],"sha256"?: string | null,"size_bytes"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "files_campaign_fk"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "files_campaign_fk"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "clipper_campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "files_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "files_owner_user_id_fkey"
      columns: ["owner_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"fraud_flags": {
                  Row: {
                    "clip_id": string | null,"clipper_id": string,"created_at": string,"details": NonNullable<Json>,"id": string,"raised_by": string | null,"resolution_note": string | null,"resolved_at": string | null,"resolved_by": string | null,"severity": Database["public"]['Enums']["flag_severity"],"signal": string,"status": Database["public"]['Enums']["flag_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "clip_id"?: string | null,"clipper_id": string,"created_at"?: string,"details"?: NonNullable<Json>,"id"?: string,"raised_by"?: string | null,"resolution_note"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"severity"?: Database["public"]['Enums']["flag_severity"],"signal": string,"status"?: Database["public"]['Enums']["flag_status"]
                  }
                  Update: {
                    "clip_id"?: string | null,"clipper_id"?: string,"created_at"?: string,"details"?: NonNullable<Json>,"id"?: string,"raised_by"?: string | null,"resolution_note"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"severity"?: Database["public"]['Enums']["flag_severity"],"signal"?: string,"status"?: Database["public"]['Enums']["flag_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "fraud_flags_clip_id_fkey"
      columns: ["clip_id"]
isOneToOne: false
      referencedRelation: "clips"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fraud_flags_clipper_id_fkey"
      columns: ["clipper_id"]
isOneToOne: false
      referencedRelation: "clipper_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "fraud_flags_raised_by_fkey"
      columns: ["raised_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fraud_flags_resolved_by_fkey"
      columns: ["resolved_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"funding_records": {
                  Row: {
                    "amount": number,"campaign_id": string,"confirmed_at": string | null,"confirmed_by": string | null,"created_at": string,"id": string,"idempotency_key": string | null,"is_demo": boolean,"is_simulated": boolean,"method": Database["public"]['Enums']["funding_method"],"provider_ref": string | null,"recorded_by": string | null,"status": Database["public"]['Enums']["funding_status"],"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"campaign_id": string,"confirmed_at"?: string | null,"confirmed_by"?: string | null,"created_at"?: string,"id"?: string,"idempotency_key"?: string | null,"is_demo"?: boolean,"is_simulated"?: boolean,"method"?: Database["public"]['Enums']["funding_method"],"provider_ref"?: string | null,"recorded_by"?: string | null,"status"?: Database["public"]['Enums']["funding_status"],"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "amount"?: number,"campaign_id"?: string,"confirmed_at"?: string | null,"confirmed_by"?: string | null,"created_at"?: string,"id"?: string,"idempotency_key"?: string | null,"is_demo"?: boolean,"is_simulated"?: boolean,"method"?: Database["public"]['Enums']["funding_method"],"provider_ref"?: string | null,"recorded_by"?: string | null,"status"?: Database["public"]['Enums']["funding_status"],"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "funding_records_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "funding_records_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "clipper_campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "funding_records_confirmed_by_fkey"
      columns: ["confirmed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "funding_records_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "funding_records_voided_by_fkey"
      columns: ["voided_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"inquiries": {
                  Row: {
                    "created_at": string,"details": NonNullable<Json>,"email": string,"full_name": string,"handled_at": string | null,"handled_by": string | null,"id": string,"kind": Database["public"]['Enums']["inquiry_kind"],"locale": string,"note": string | null,"org_name": string | null,"phone": string | null,"status": Database["public"]['Enums']["inquiry_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"details"?: NonNullable<Json>,"email": string,"full_name": string,"handled_at"?: string | null,"handled_by"?: string | null,"id"?: string,"kind": Database["public"]['Enums']["inquiry_kind"],"locale"?: string,"note"?: string | null,"org_name"?: string | null,"phone"?: string | null,"status"?: Database["public"]['Enums']["inquiry_status"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"details"?: NonNullable<Json>,"email"?: string,"full_name"?: string,"handled_at"?: string | null,"handled_by"?: string | null,"id"?: string,"kind"?: Database["public"]['Enums']["inquiry_kind"],"locale"?: string,"note"?: string | null,"org_name"?: string | null,"phone"?: string | null,"status"?: Database["public"]['Enums']["inquiry_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "inquiries_handled_by_fkey"
      columns: ["handled_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"invitations": {
                  Row: {
                    "accepted_at": string | null,"created_at": string,"email": string,"expires_at": string,"id": string,"invited_by": string,"org_id": string,"permissions": NonNullable<Json>,"roles": (Database["public"]['Enums']["member_role"])[],"token_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"created_at"?: string,"email": string,"expires_at": string,"id"?: string,"invited_by": string,"org_id": string,"permissions"?: NonNullable<Json>,"roles": (Database["public"]['Enums']["member_role"])[],"token_hash": string
                  }
                  Update: {
                    "accepted_at"?: string | null,"created_at"?: string,"email"?: string,"expires_at"?: string,"id"?: string,"invited_by"?: string,"org_id"?: string,"permissions"?: NonNullable<Json>,"roles"?: (Database["public"]['Enums']["member_role"])[],"token_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitations_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invitations_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"invoice_lines": {
                  Row: {
                    "amount": number,"description_ar": string,"description_en": string | null,"id": string,"invoice_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"description_ar": string,"description_en"?: string | null,"id"?: string,"invoice_id": string
                  }
                  Update: {
                    "amount"?: number,"description_ar"?: string,"description_en"?: string | null,"id"?: string,"invoice_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invoice_lines_invoice_id_fkey"
      columns: ["invoice_id"]
isOneToOne: false
      referencedRelation: "invoices"
      referencedColumns: ["id"]
    }
                  ]
                },"invoices": {
                  Row: {
                    "campaign_id": string | null,"created_at": string,"id": string,"is_demo": boolean,"is_simulated": boolean,"is_tax_invoice": boolean,"issued_at": string | null,"kind": Database["public"]['Enums']["invoice_kind"],"number": string,"org_id": string,"pdf_file_id": string | null,"status": Database["public"]['Enums']["invoice_status"],"subtotal": number,"total": number,"vat": number,"vat_base": string | null,"vat_rate": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "campaign_id"?: string | null,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"is_simulated"?: boolean,"is_tax_invoice"?: boolean,"issued_at"?: string | null,"kind": Database["public"]['Enums']["invoice_kind"],"number": string,"org_id": string,"pdf_file_id"?: string | null,"status"?: Database["public"]['Enums']["invoice_status"],"subtotal": number,"total": number,"vat"?: number,"vat_base"?: string | null,"vat_rate"?: number | null
                  }
                  Update: {
                    "campaign_id"?: string | null,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"is_simulated"?: boolean,"is_tax_invoice"?: boolean,"issued_at"?: string | null,"kind"?: Database["public"]['Enums']["invoice_kind"],"number"?: string,"org_id"?: string,"pdf_file_id"?: string | null,"status"?: Database["public"]['Enums']["invoice_status"],"subtotal"?: number,"total"?: number,"vat"?: number,"vat_base"?: string | null,"vat_rate"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "invoices_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invoices_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "clipper_campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invoices_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invoices_pdf_file_id_fkey"
      columns: ["pdf_file_id"]
isOneToOne: false
      referencedRelation: "files"
      referencedColumns: ["id"]
    }
                  ]
                },"jobs": {
                  Row: {
                    "attempts": number,"created_at": string,"id": string,"idempotency_key": string | null,"kind": string,"last_error": string | null,"payload": NonNullable<Json>,"run_at": string,"status": Database["public"]['Enums']["job_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"created_at"?: string,"id"?: string,"idempotency_key"?: string | null,"kind": string,"last_error"?: string | null,"payload"?: NonNullable<Json>,"run_at"?: string,"status"?: Database["public"]['Enums']["job_status"],"updated_at"?: string
                  }
                  Update: {
                    "attempts"?: number,"created_at"?: string,"id"?: string,"idempotency_key"?: string | null,"kind"?: string,"last_error"?: string | null,"payload"?: NonNullable<Json>,"run_at"?: string,"status"?: Database["public"]['Enums']["job_status"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"learning_articles": {
                  Row: {
                    "audience": Database["public"]['Enums']["article_audience"],"body_ar": string,"body_en": string | null,"created_at": string,"id": string,"published": boolean,"slug": string,"sort": number,"title_ar": string,"title_en": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "audience": Database["public"]['Enums']["article_audience"],"body_ar": string,"body_en"?: string | null,"created_at"?: string,"id"?: string,"published"?: boolean,"slug": string,"sort"?: number,"title_ar": string,"title_en"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "audience"?: Database["public"]['Enums']["article_audience"],"body_ar"?: string,"body_en"?: string | null,"created_at"?: string,"id"?: string,"published"?: boolean,"slug"?: string,"sort"?: number,"title_ar"?: string,"title_en"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"ledger_accounts": {
                  Row: {
                    "allow_negative": boolean,"campaign_id": string | null,"clipper_id": string | null,"created_at": string,"currency": string,"id": string,"kind": Database["public"]['Enums']["account_kind"],"org_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "allow_negative"?: boolean,"campaign_id"?: string | null,"clipper_id"?: string | null,"created_at"?: string,"currency"?: string,"id"?: string,"kind": Database["public"]['Enums']["account_kind"],"org_id"?: string | null
                  }
                  Update: {
                    "allow_negative"?: boolean,"campaign_id"?: string | null,"clipper_id"?: string | null,"created_at"?: string,"currency"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["account_kind"],"org_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "ledger_accounts_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ledger_accounts_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "clipper_campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ledger_accounts_clipper_id_fkey"
      columns: ["clipper_id"]
isOneToOne: false
      referencedRelation: "clipper_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "ledger_accounts_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"ledger_balances": {
                  Row: {
                    "account_id": string,"allow_negative": boolean,"balance": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account_id": string,"allow_negative": boolean,"balance"?: number,"updated_at"?: string
                  }
                  Update: {
                    "account_id"?: string,"allow_negative"?: boolean,"balance"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ledger_balances_account_id_fkey"
      columns: ["account_id"]
isOneToOne: true
      referencedRelation: "ledger_accounts"
      referencedColumns: ["id"]
    }
                  ]
                },"ledger_entries": {
                  Row: {
                    "account_id": string,"amount": number,"direction": Database["public"]['Enums']["entry_direction"],"id": number,"txn_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account_id": string,"amount": number,"direction": Database["public"]['Enums']["entry_direction"],"id"?: never,"txn_id": string
                  }
                  Update: {
                    "account_id"?: string,"amount"?: number,"direction"?: Database["public"]['Enums']["entry_direction"],"id"?: never,"txn_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ledger_entries_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "ledger_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ledger_entries_txn_id_fkey"
      columns: ["txn_id"]
isOneToOne: false
      referencedRelation: "ledger_transactions"
      referencedColumns: ["id"]
    }
                  ]
                },"ledger_transactions": {
                  Row: {
                    "actor_id": string | null,"campaign_id": string | null,"clip_id": string | null,"created_at": string,"id": string,"idempotency_key": string,"is_simulated": boolean,"kind": Database["public"]['Enums']["txn_kind"],"memo": string | null,"request_hash": string,"reverses_txn_id": string | null,"withdrawal_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"campaign_id"?: string | null,"clip_id"?: string | null,"created_at"?: string,"id"?: string,"idempotency_key": string,"is_simulated": boolean,"kind": Database["public"]['Enums']["txn_kind"],"memo"?: string | null,"request_hash": string,"reverses_txn_id"?: string | null,"withdrawal_id"?: string | null
                  }
                  Update: {
                    "actor_id"?: string | null,"campaign_id"?: string | null,"clip_id"?: string | null,"created_at"?: string,"id"?: string,"idempotency_key"?: string,"is_simulated"?: boolean,"kind"?: Database["public"]['Enums']["txn_kind"],"memo"?: string | null,"request_hash"?: string,"reverses_txn_id"?: string | null,"withdrawal_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "ledger_transactions_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ledger_transactions_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ledger_transactions_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "clipper_campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ledger_transactions_clip_id_fkey"
      columns: ["clip_id"]
isOneToOne: false
      referencedRelation: "clips"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ledger_transactions_reverses_txn_id_fkey"
      columns: ["reverses_txn_id"]
isOneToOne: false
      referencedRelation: "ledger_transactions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ledger_transactions_withdrawal_fk"
      columns: ["withdrawal_id"]
isOneToOne: false
      referencedRelation: "withdrawals"
      referencedColumns: ["id"]
    }
                  ]
                },"memberships": {
                  Row: {
                    "created_at": string,"id": string,"org_id": string,"permissions": NonNullable<Json>,"roles": (Database["public"]['Enums']["member_role"])[],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"org_id": string,"permissions"?: NonNullable<Json>,"roles": (Database["public"]['Enums']["member_role"])[],"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"org_id"?: string,"permissions"?: NonNullable<Json>,"roles"?: (Database["public"]['Enums']["member_role"])[],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "memberships_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "memberships_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notification_templates": {
                  Row: {
                    "active": boolean,"body_ar": string,"body_en": string | null,"channel": Database["public"]['Enums']["notification_channel"],"key": string,"subject_ar": string,"subject_en": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"body_ar": string,"body_en"?: string | null,"channel"?: Database["public"]['Enums']["notification_channel"],"key": string,"subject_ar": string,"subject_en"?: string | null
                  }
                  Update: {
                    "active"?: boolean,"body_ar"?: string,"body_en"?: string | null,"channel"?: Database["public"]['Enums']["notification_channel"],"key"?: string,"subject_ar"?: string,"subject_en"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"notifications": {
                  Row: {
                    "body_ar": string | null,"body_en": string | null,"created_at": string,"id": string,"kind": string,"link": string | null,"read_at": string | null,"title_ar": string,"title_en": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body_ar"?: string | null,"body_en"?: string | null,"created_at"?: string,"id"?: string,"kind": string,"link"?: string | null,"read_at"?: string | null,"title_ar": string,"title_en"?: string | null,"user_id": string
                  }
                  Update: {
                    "body_ar"?: string | null,"body_en"?: string | null,"created_at"?: string,"id"?: string,"kind"?: string,"link"?: string | null,"read_at"?: string | null,"title_ar"?: string,"title_en"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"organizations": {
                  Row: {
                    "billing_email": string | null,"commercial_reg": string | null,"created_at": string,"id": string,"is_demo": boolean,"name_ar": string,"name_en": string | null,"status": Database["public"]['Enums']["org_status"],"type": Database["public"]['Enums']["org_type"],"updated_at": string,"vat_number": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "billing_email"?: string | null,"commercial_reg"?: string | null,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"name_ar": string,"name_en"?: string | null,"status"?: Database["public"]['Enums']["org_status"],"type": Database["public"]['Enums']["org_type"],"updated_at"?: string,"vat_number"?: string | null
                  }
                  Update: {
                    "billing_email"?: string | null,"commercial_reg"?: string | null,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"name_ar"?: string,"name_en"?: string | null,"status"?: Database["public"]['Enums']["org_status"],"type"?: Database["public"]['Enums']["org_type"],"updated_at"?: string,"vat_number"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"payout_methods": {
                  Row: {
                    "archived_at": string | null,"clipper_id": string,"created_at": string,"decided_at": string | null,"decided_by": string | null,"decision_note": string | null,"holder_name": string,"iban_encrypted": string | null,"iban_last4": string | null,"id": string,"kind": Database["public"]['Enums']["payout_kind"],"usable_from": string,"verified": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"clipper_id": string,"created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"decision_note"?: string | null,"holder_name": string,"iban_encrypted"?: string | null,"iban_last4"?: string | null,"id"?: string,"kind"?: Database["public"]['Enums']["payout_kind"],"usable_from"?: string,"verified"?: boolean
                  }
                  Update: {
                    "archived_at"?: string | null,"clipper_id"?: string,"created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"decision_note"?: string | null,"holder_name"?: string,"iban_encrypted"?: string | null,"iban_last4"?: string | null,"id"?: string,"kind"?: Database["public"]['Enums']["payout_kind"],"usable_from"?: string,"verified"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "payout_methods_clipper_id_fkey"
      columns: ["clipper_id"]
isOneToOne: false
      referencedRelation: "clipper_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "payout_methods_decided_by_fkey"
      columns: ["decided_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"platform_reads": {
                  Row: {
                    "attempts": number,"clip_id": string,"last_error": string | null,"last_ok_at": string | null,"next_at": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"clip_id": string,"last_error"?: string | null,"last_ok_at"?: string | null,"next_at"?: string,"updated_at"?: string
                  }
                  Update: {
                    "attempts"?: number,"clip_id"?: string,"last_error"?: string | null,"last_ok_at"?: string | null,"next_at"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "platform_reads_clip_id_fkey"
      columns: ["clip_id"]
isOneToOne: true
      referencedRelation: "clips"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_file_id": string | null,"created_at": string,"full_name": string,"id": string,"is_demo": boolean,"locale": string,"phone": string | null,"status": Database["public"]['Enums']["user_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_file_id"?: string | null,"created_at"?: string,"full_name": string,"id": string,"is_demo"?: boolean,"locale"?: string,"phone"?: string | null,"status"?: Database["public"]['Enums']["user_status"],"updated_at"?: string
                  }
                  Update: {
                    "avatar_file_id"?: string | null,"created_at"?: string,"full_name"?: string,"id"?: string,"is_demo"?: boolean,"locale"?: string,"phone"?: string | null,"status"?: Database["public"]['Enums']["user_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_avatar_file_fk"
      columns: ["avatar_file_id"]
isOneToOne: false
      referencedRelation: "files"
      referencedColumns: ["id"]
    }
                  ]
                },"rate_limit_events": {
                  Row: {
                    "at": string,"bucket": string,"id": number,"subject_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "at"?: string,"bucket": string,"id"?: never,"subject_hash": string
                  }
                  Update: {
                    "at"?: string,"bucket"?: string,"id"?: never,"subject_hash"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reconciliation_runs": {
                  Row: {
                    "at": string,"id": number,"ok": boolean | null,"problems": NonNullable<Json>,"run_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "at"?: string,"id"?: never,"ok"?: never,"problems"?: NonNullable<Json>,"run_by"?: string | null
                  }
                  Update: {
                    "at"?: string,"id"?: never,"ok"?: never,"problems"?: NonNullable<Json>,"run_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "reconciliation_runs_run_by_fkey"
      columns: ["run_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"referrals": {
                  Row: {
                    "created_at": string,"id": string,"referred_clipper_id": string,"referrer_clipper_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"referred_clipper_id": string,"referrer_clipper_id": string,"status"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"referred_clipper_id"?: string,"referrer_clipper_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "referrals_referred_clipper_id_fkey"
      columns: ["referred_clipper_id"]
isOneToOne: true
      referencedRelation: "clipper_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "referrals_referrer_clipper_id_fkey"
      columns: ["referrer_clipper_id"]
isOneToOne: false
      referencedRelation: "clipper_profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"refunds": {
                  Row: {
                    "amount": number,"cancel_note": string | null,"cancelled_at": string | null,"cancelled_by": string | null,"completed_at": string | null,"completed_by": string | null,"created_at": string,"id": string,"idempotency_key": string,"is_simulated": boolean,"kind": string,"org_id": string,"prepared_by": string,"reason": string,"reference": string | null,"status": string,"txn_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"cancel_note"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"completed_at"?: string | null,"completed_by"?: string | null,"created_at"?: string,"id"?: string,"idempotency_key": string,"is_simulated": boolean,"kind": string,"org_id": string,"prepared_by": string,"reason": string,"reference"?: string | null,"status"?: string,"txn_id"?: string | null
                  }
                  Update: {
                    "amount"?: number,"cancel_note"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"completed_at"?: string | null,"completed_by"?: string | null,"created_at"?: string,"id"?: string,"idempotency_key"?: string,"is_simulated"?: boolean,"kind"?: string,"org_id"?: string,"prepared_by"?: string,"reason"?: string,"reference"?: string | null,"status"?: string,"txn_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "refunds_cancelled_by_fkey"
      columns: ["cancelled_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "refunds_completed_by_fkey"
      columns: ["completed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "refunds_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "refunds_prepared_by_fkey"
      columns: ["prepared_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "refunds_txn_id_fkey"
      columns: ["txn_id"]
isOneToOne: false
      referencedRelation: "ledger_transactions"
      referencedColumns: ["id"]
    }
                  ]
                },"rejection_reasons": {
                  Row: {
                    "active": boolean,"code": string,"kind": Database["public"]['Enums']["reason_kind"],"label_ar": string,"label_en": string,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"code": string,"kind": Database["public"]['Enums']["reason_kind"],"label_ar": string,"label_en": string,"sort"?: number
                  }
                  Update: {
                    "active"?: boolean,"code"?: string,"kind"?: Database["public"]['Enums']["reason_kind"],"label_ar"?: string,"label_en"?: string,"sort"?: number
                  }
                  Relationships: [
                    
                  ]
                },"reward_accruals": {
                  Row: {
                    "accrued": number,"clip_id": string,"last_snapshot_id": string | null,"released": number,"reserved": number,"reversed": number,"uncovered": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accrued"?: number,"clip_id": string,"last_snapshot_id"?: string | null,"released"?: number,"reserved"?: number,"reversed"?: number,"uncovered"?: number,"updated_at"?: string
                  }
                  Update: {
                    "accrued"?: number,"clip_id"?: string,"last_snapshot_id"?: string | null,"released"?: number,"reserved"?: number,"reversed"?: number,"uncovered"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reward_accruals_clip_id_fkey"
      columns: ["clip_id"]
isOneToOne: true
      referencedRelation: "clips"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reward_accruals_last_snapshot_id_fkey"
      columns: ["last_snapshot_id"]
isOneToOne: false
      referencedRelation: "view_snapshots"
      referencedColumns: ["id"]
    }
                  ]
                },"reward_holds": {
                  Row: {
                    "accrual_txn_id": string,"amount": number,"campaign_id": string,"clip_id": string,"clipper_id": string,"created_at": string,"id": string,"is_simulated": boolean,"release_at": string,"release_txn_id": string | null,"released_at": string | null,"reversal_id": string | null,"snapshot_id": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accrual_txn_id": string,"amount": number,"campaign_id": string,"clip_id": string,"clipper_id": string,"created_at"?: string,"id"?: string,"is_simulated": boolean,"release_at": string,"release_txn_id"?: string | null,"released_at"?: string | null,"reversal_id"?: string | null,"snapshot_id"?: string | null,"status"?: string
                  }
                  Update: {
                    "accrual_txn_id"?: string,"amount"?: number,"campaign_id"?: string,"clip_id"?: string,"clipper_id"?: string,"created_at"?: string,"id"?: string,"is_simulated"?: boolean,"release_at"?: string,"release_txn_id"?: string | null,"released_at"?: string | null,"reversal_id"?: string | null,"snapshot_id"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reward_holds_accrual_txn_id_fkey"
      columns: ["accrual_txn_id"]
isOneToOne: true
      referencedRelation: "ledger_transactions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reward_holds_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reward_holds_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "clipper_campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reward_holds_clip_id_fkey"
      columns: ["clip_id"]
isOneToOne: false
      referencedRelation: "clips"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reward_holds_clipper_id_fkey"
      columns: ["clipper_id"]
isOneToOne: false
      referencedRelation: "clipper_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "reward_holds_release_txn_id_fkey"
      columns: ["release_txn_id"]
isOneToOne: true
      referencedRelation: "ledger_transactions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reward_holds_reversal_fk"
      columns: ["reversal_id"]
isOneToOne: false
      referencedRelation: "reward_reversals"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reward_holds_snapshot_id_fkey"
      columns: ["snapshot_id"]
isOneToOne: false
      referencedRelation: "view_snapshots"
      referencedColumns: ["id"]
    }
                  ]
                },"reward_reversals": {
                  Row: {
                    "at": string,"campaign_id": string,"clip_id": string,"clipper_id": string,"flag_id": string,"from_available": number,"from_pending": number,"id": string,"idempotency_key": string,"is_simulated": boolean,"note": string,"reason_code": string,"reversed_by": string,"shortfall": number,"swept_txn_id": string | null,"txn_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "at"?: string,"campaign_id": string,"clip_id": string,"clipper_id": string,"flag_id": string,"from_available": number,"from_pending": number,"id"?: string,"idempotency_key": string,"is_simulated": boolean,"note": string,"reason_code": string,"reversed_by": string,"shortfall": number,"swept_txn_id"?: string | null,"txn_id"?: string | null
                  }
                  Update: {
                    "at"?: string,"campaign_id"?: string,"clip_id"?: string,"clipper_id"?: string,"flag_id"?: string,"from_available"?: number,"from_pending"?: number,"id"?: string,"idempotency_key"?: string,"is_simulated"?: boolean,"note"?: string,"reason_code"?: string,"reversed_by"?: string,"shortfall"?: number,"swept_txn_id"?: string | null,"txn_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "reward_reversals_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reward_reversals_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "clipper_campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reward_reversals_clip_id_fkey"
      columns: ["clip_id"]
isOneToOne: false
      referencedRelation: "clips"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reward_reversals_clipper_id_fkey"
      columns: ["clipper_id"]
isOneToOne: false
      referencedRelation: "clipper_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "reward_reversals_flag_id_fkey"
      columns: ["flag_id"]
isOneToOne: true
      referencedRelation: "fraud_flags"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reward_reversals_reason_code_fkey"
      columns: ["reason_code"]
isOneToOne: false
      referencedRelation: "rejection_reasons"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "reward_reversals_reversed_by_fkey"
      columns: ["reversed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reward_reversals_swept_txn_id_fkey"
      columns: ["swept_txn_id"]
isOneToOne: false
      referencedRelation: "ledger_transactions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reward_reversals_txn_id_fkey"
      columns: ["txn_id"]
isOneToOne: false
      referencedRelation: "ledger_transactions"
      referencedColumns: ["id"]
    }
                  ]
                },"session_activity": {
                  Row: {
                    "created_at": string,"last_seen_at": string,"session_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"last_seen_at"?: string,"session_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"last_seen_at"?: string,"session_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"settings": {
                  Row: {
                    "key": string,"updated_at": string,"updated_by": string | null,"value": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "key": string,"updated_at"?: string,"updated_by"?: string | null,"value": NonNullable<Json>
                  }
                  Update: {
                    "key"?: string,"updated_at"?: string,"updated_by"?: string | null,"value"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "settings_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"social_accounts": {
                  Row: {
                    "check_note": string | null,"check_requested_at": string | null,"checked_at": string | null,"clipper_id": string,"created_at": string,"handle": string,"id": string,"oauth_token_ref": string | null,"platform": Database["public"]['Enums']["platform_t"],"platform_user_id": string | null,"updated_at": string,"verification": Database["public"]['Enums']["verification_t"],"verification_code": string | null,"verified_at": string | null,"verified_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "check_note"?: string | null,"check_requested_at"?: string | null,"checked_at"?: string | null,"clipper_id": string,"created_at"?: string,"handle": string,"id"?: string,"oauth_token_ref"?: string | null,"platform": Database["public"]['Enums']["platform_t"],"platform_user_id"?: string | null,"updated_at"?: string,"verification"?: Database["public"]['Enums']["verification_t"],"verification_code"?: string | null,"verified_at"?: string | null,"verified_by"?: string | null
                  }
                  Update: {
                    "check_note"?: string | null,"check_requested_at"?: string | null,"checked_at"?: string | null,"clipper_id"?: string,"created_at"?: string,"handle"?: string,"id"?: string,"oauth_token_ref"?: string | null,"platform"?: Database["public"]['Enums']["platform_t"],"platform_user_id"?: string | null,"updated_at"?: string,"verification"?: Database["public"]['Enums']["verification_t"],"verification_code"?: string | null,"verified_at"?: string | null,"verified_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "social_accounts_clipper_id_fkey"
      columns: ["clipper_id"]
isOneToOne: false
      referencedRelation: "clipper_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "social_accounts_verified_by_fkey"
      columns: ["verified_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"support_tickets": {
                  Row: {
                    "assigned_to": string | null,"campaign_id": string | null,"category": string,"clip_id": string | null,"created_at": string,"first_response_at": string | null,"id": string,"opened_by": string,"org_id": string | null,"status": Database["public"]['Enums']["ticket_status"],"subject": string,"updated_at": string,"waiting_since": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_to"?: string | null,"campaign_id"?: string | null,"category": string,"clip_id"?: string | null,"created_at"?: string,"first_response_at"?: string | null,"id"?: string,"opened_by": string,"org_id"?: string | null,"status"?: Database["public"]['Enums']["ticket_status"],"subject": string,"updated_at"?: string,"waiting_since"?: string | null
                  }
                  Update: {
                    "assigned_to"?: string | null,"campaign_id"?: string | null,"category"?: string,"clip_id"?: string | null,"created_at"?: string,"first_response_at"?: string | null,"id"?: string,"opened_by"?: string,"org_id"?: string | null,"status"?: Database["public"]['Enums']["ticket_status"],"subject"?: string,"updated_at"?: string,"waiting_since"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "support_tickets_assigned_to_fkey"
      columns: ["assigned_to"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "support_tickets_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "support_tickets_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "clipper_campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "support_tickets_clip_id_fkey"
      columns: ["clip_id"]
isOneToOne: false
      referencedRelation: "clips"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "support_tickets_opened_by_fkey"
      columns: ["opened_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "support_tickets_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"ticket_messages": {
                  Row: {
                    "at": string,"author_id": string,"body": string,"file_id": string | null,"id": string,"internal": boolean,"ticket_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "at"?: string,"author_id": string,"body": string,"file_id"?: string | null,"id"?: string,"internal"?: boolean,"ticket_id": string
                  }
                  Update: {
                    "at"?: string,"author_id"?: string,"body"?: string,"file_id"?: string | null,"id"?: string,"internal"?: boolean,"ticket_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ticket_messages_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ticket_messages_file_id_fkey"
      columns: ["file_id"]
isOneToOne: false
      referencedRelation: "files"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ticket_messages_ticket_id_fkey"
      columns: ["ticket_id"]
isOneToOne: false
      referencedRelation: "support_tickets"
      referencedColumns: ["id"]
    }
                  ]
                },"view_snapshots": {
                  Row: {
                    "approved_at": string | null,"approved_by": string | null,"captured_at": string,"clip_id": string,"counted": boolean | null,"created_at": string,"evidence_file_id": string | null,"id": string,"note": string | null,"recorded_by": string | null,"source": Database["public"]['Enums']["snapshot_source"],"status": Database["public"]['Enums']["snapshot_status"],"views": number
                  }
                  ComputedFields: never
                  Insert: {
                    "approved_at"?: string | null,"approved_by"?: string | null,"captured_at": string,"clip_id": string,"counted"?: boolean | null,"created_at"?: string,"evidence_file_id"?: string | null,"id"?: string,"note"?: string | null,"recorded_by"?: string | null,"source": Database["public"]['Enums']["snapshot_source"],"status"?: Database["public"]['Enums']["snapshot_status"],"views": number
                  }
                  Update: {
                    "approved_at"?: string | null,"approved_by"?: string | null,"captured_at"?: string,"clip_id"?: string,"counted"?: boolean | null,"created_at"?: string,"evidence_file_id"?: string | null,"id"?: string,"note"?: string | null,"recorded_by"?: string | null,"source"?: Database["public"]['Enums']["snapshot_source"],"status"?: Database["public"]['Enums']["snapshot_status"],"views"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "view_snapshots_approved_by_fkey"
      columns: ["approved_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "view_snapshots_clip_id_fkey"
      columns: ["clip_id"]
isOneToOne: false
      referencedRelation: "clips"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "view_snapshots_evidence_file_id_fkey"
      columns: ["evidence_file_id"]
isOneToOne: false
      referencedRelation: "files"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "view_snapshots_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"withdrawals": {
                  Row: {
                    "amount": number,"approved_at": string | null,"approved_by": string | null,"clipper_id": string,"created_at": string,"id": string,"idempotency_key": string | null,"is_demo": boolean,"is_simulated": boolean,"paid_at": string | null,"paid_by": string | null,"payout_method_id": string,"prepared_by": string | null,"provider_ref": string | null,"rejection_note": string | null,"status": Database["public"]['Enums']["withdrawal_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"approved_at"?: string | null,"approved_by"?: string | null,"clipper_id": string,"created_at"?: string,"id"?: string,"idempotency_key"?: string | null,"is_demo"?: boolean,"is_simulated"?: boolean,"paid_at"?: string | null,"paid_by"?: string | null,"payout_method_id": string,"prepared_by"?: string | null,"provider_ref"?: string | null,"rejection_note"?: string | null,"status"?: Database["public"]['Enums']["withdrawal_status"],"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"approved_at"?: string | null,"approved_by"?: string | null,"clipper_id"?: string,"created_at"?: string,"id"?: string,"idempotency_key"?: string | null,"is_demo"?: boolean,"is_simulated"?: boolean,"paid_at"?: string | null,"paid_by"?: string | null,"payout_method_id"?: string,"prepared_by"?: string | null,"provider_ref"?: string | null,"rejection_note"?: string | null,"status"?: Database["public"]['Enums']["withdrawal_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "withdrawals_approved_by_fkey"
      columns: ["approved_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "withdrawals_clipper_id_fkey"
      columns: ["clipper_id"]
isOneToOne: false
      referencedRelation: "clipper_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "withdrawals_paid_by_fkey"
      columns: ["paid_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "withdrawals_payout_method_id_fkey"
      columns: ["payout_method_id"]
isOneToOne: false
      referencedRelation: "payout_methods"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "withdrawals_prepared_by_fkey"
      columns: ["prepared_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "clipper_campaign_terms": {
                  Row: {
                    "body_ar": string,"body_en": string | null,"campaign_id": string,"change_note": string | null,"published_at": string,"requirements": NonNullable<Json>,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                           "body_ar"?: string | null,"body_en"?: string | null,"campaign_id"?: string | null,"change_note"?: string | null,"published_at"?: string | null,"requirements"?: Json | null,"version"?: number | null
                         }
                        Update: {
                           "body_ar"?: string | null,"body_en"?: string | null,"campaign_id"?: string | null,"change_note"?: string | null,"published_at"?: string | null,"requirements"?: Json | null,"version"?: number | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "campaign_terms_versions_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "campaign_terms_versions_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "clipper_campaigns"
      referencedColumns: ["id"]
    }
                  ]
                },"clipper_campaigns": {
                  Row: {
                    "accepted_terms_version": number | null,"audience_note": string | null,"audience_rule": Json | null,"brand_name_ar": string,"brand_name_en": string | null,"budget_remaining_pct": number | null,"category": string | null,"clip_cap": number | null,"clipper_cap": number | null,"code": string,"cover_file_id": string | null,"current_terms_version": number | null,"earning_window_days": number | null,"ends_at": string | null,"fixed_reward": number | null,"hold_days": number | null,"id": string,"is_demo": boolean,"joined": boolean,"min_views": number,"min_views_mode": string,"objective": string | null,"participation": Database["public"]['Enums']["participant_status"] | null,"platforms": (Database["public"]['Enums']["platform_t"])[],"pricing_model": Database["public"]['Enums']["pricing_t"] | null,"rate_per_1000": number | null,"starts_at": string | null,"status": Database["public"]['Enums']["campaign_status"],"submissions_closed_at": string | null,"title_ar": string,"title_en": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "campaigns_cover_file_id_fkey"
      columns: ["cover_file_id"]
isOneToOne: false
      referencedRelation: "files"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "adjustable_accounts":
{ Args: Record<PropertyKey, never>; Returns: {
              "account_id": string,"balance": number,"kind": Database["public"]['Enums']["account_kind"],"owner_ar": string,"owner_en": string
            }[]
                           },
"appeals_queue":
{ Args: { "p_show"?: string }; Returns: {
              "against": string,"appeal_id": string,"body": string,"campaign_code": string,"campaign_id": string,"campaign_settled": boolean,"campaign_title_ar": string,"campaign_title_en": string,"can_decide": boolean,"clip_id": string,"clip_status": Database["public"]['Enums']["clip_status"],"clipper_name": string,"created_at": string,"decided_at": string,"decided_at_original": string,"decided_by_name": string,"decided_by_original": string,"decision_note": string,"decision_note_original": string,"handle": string,"is_simulated": boolean,"owed": number,"owed_due": number,"owed_paid": number,"own_decision": boolean,"platform": Database["public"]['Enums']["platform_t"],"reason_code": string,"reason_label_ar": string,"reason_label_en": string,"status": Database["public"]['Enums']["appeal_status"],"url": string
            }[]
                           },
"audit_entries":
{ Args: { "p_actor"?: string,"p_before"?: number,"p_entity"?: string,"p_from"?: string,"p_group"?: string,"p_to"?: string }; Returns: {
              "action": string,"actor_id": string,"actor_name": string,"actor_role": string,"after": Json,"at": string,"before": Json,"entity": string,"entity_id": string,"id": number,"ip": string
            }[]
                           },
"brand_clips":
{ Args: { "p_campaign"?: string,"p_org": string,"p_show"?: string }; Returns: {
              "awaiting_opinion": boolean,"campaign_id": string,"campaign_title_ar": string,"campaign_title_en": string,"client_can_review": boolean,"clip_id": string,"decided_at": string,"handle": string,"opinion": Database["public"]['Enums']["review_decision"],"platform": Database["public"]['Enums']["platform_t"],"reason_code": string,"status": Database["public"]['Enums']["clip_status"],"submitted_at": string,"url": string,"waiting_since": string
            }[]
                           },
"brand_performance":
{ Args: { "p_campaign"?: string,"p_org": string }; Returns: Json
                           },
"campaign_content":
{ Args: { "p_campaign": string }; Returns: {
              "added_by_name": string,"added_by_side": string,"created_at": string,"file_id": string,"id": string,"kind": Database["public"]['Enums']["asset_kind"],"mime": string,"size_bytes": number,"title": string,"url": string,"visible_to_clippers": boolean
            }[]
                           },
"campaign_cover":
{ Args: { "p_file": string }; Returns: Json
                           },
"campaign_funding":
{ Args: { "p_campaign": string }; Returns: Json
                           },
"campaign_managers":
{ Args: Record<PropertyKey, never>; Returns: {
              "full_name": string,"user_id": string
            }[]
                           },
"campaign_participants_list":
{ Args: { "p_campaign": string }; Returns: {
              "accepted_terms_version": number,"clipper_id": string,"clipper_status": Database["public"]['Enums']["clipper_status"],"display_name": string,"joined_at": string,"status": Database["public"]['Enums']["participant_status"]
            }[]
                           },
"campaign_report":
{ Args: { "p_campaign": string }; Returns: Json
                           },
"campaign_reports_list":
{ Args: { "p_org"?: string }; Returns: {
              "budget": number,"campaign_id": string,"client_ar": string,"client_en": string,"code": string,"ends_at": string,"figure": Json,"is_simulated": boolean,"settled_at": string,"spent": number,"status": Database["public"]['Enums']["campaign_status"],"title_ar": string,"title_en": string
            }[]
                           },
"campaign_timeline":
{ Args: { "p_campaign": string }; Returns: {
              "actor_name": string,"actor_side": string,"amount": number,"at": string,"content_kind": Database["public"]['Enums']["asset_kind"],"from_status": Database["public"]['Enums']["campaign_status"],"kind": string,"on_behalf": boolean,"reason": string,"simulated": boolean,"subject": string,"terms_version": number,"to_status": Database["public"]['Enums']["campaign_status"]
            }[]
                           },
"campaign_views_by_day":
{ Args: { "p_campaign": string }; Returns: Json
                           },
"client_billing":
{ Args: { "p_org": string }; Returns: Json
                           },
"clients_refundable":
{ Args: Record<PropertyKey, never>; Returns: {
              "client_ar": string,"client_en": string,"is_simulated": boolean,"open_refund": boolean,"org_id": string,"refundable": number
            }[]
                           },
"clip_audience":
{ Args: { "p_clip": string }; Returns: Json
                           },
"clip_counts":
{ Args: { "p_campaign"?: string,"p_org"?: string,"p_side": string }; Returns: Json
                           },
"clip_detail":
{ Args: { "p_clip": string }; Returns: Json
                           },
"clip_figures":
{ Args: { "p_clips": (string)[],"p_side": string }; Returns: {
              "clip_id": string,"earned": number,"figure": Json,"is_simulated": boolean
            }[]
                           },
"clip_review_queue":
{ Args: { "p_campaign"?: string,"p_limit"?: number,"p_offset"?: number,"p_platform"?: Database["public"]['Enums']["platform_t"],"p_show"?: string }; Returns: {
              "campaign_code": string,"campaign_id": string,"campaign_title_ar": string,"campaign_title_en": string,"client_can_review": boolean,"clip_id": string,"clipper_name": string,"decided_at": string,"fix_deadline": string,"handle": string,"opinion": Database["public"]['Enums']["review_decision"],"platform": Database["public"]['Enums']["platform_t"],"reason_code": string,"resubmission_count": number,"review_started_at": string,"review_started_by_me": boolean,"review_started_by_name": string,"status": Database["public"]['Enums']["clip_status"],"submitted_at": string,"url": string,"waiting_since": string
            }[]
                           },
"clip_reward_detail":
{ Args: { "p_clip": string }; Returns: Json
                           },
"clipper_application_options":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"clipper_applications_list":
{ Args: { "p_status"?: Database["public"]['Enums']["application_status"] }; Returns: {
              "answers": Json,"bio": string,"city": string,"country": string,"created_at": string,"decided_at": string,"decision_note": string,"display_name": string,"email": string,"full_name": string,"id": string,"sample_links": (string)[],"status": Database["public"]['Enums']["application_status"],"user_id": string
            }[]
                           },
"clipper_clip_results":
{ Args: { "p_clip": string }; Returns: Json
                           },
"clipper_clips":
{ Args: { "p_campaign"?: string,"p_show"?: string }; Returns: {
              "campaign_id": string,"campaign_title_ar": string,"campaign_title_en": string,"clip_id": string,"decided_at": string,"fix_deadline": string,"handle": string,"platform": Database["public"]['Enums']["platform_t"],"reason_code": string,"status": Database["public"]['Enums']["clip_status"],"submitted_at": string,"url": string,"waiting_since": string
            }[]
                           },
"clipper_file":
{ Args: { "p_clipper": string }; Returns: Json
                           },
"clipper_overview":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"clipper_rewards":
{ Args: { "p_show"?: string }; Returns: {
              "amount": number,"campaign_id": string,"campaign_title_ar": string,"campaign_title_en": string,"captured_at": string,"clip_id": string,"clip_status": Database["public"]['Enums']["clip_status"],"created_at": string,"hold_id": string,"is_simulated": boolean,"platform": Database["public"]['Enums']["platform_t"],"release_at": string,"released_at": string,"source": Database["public"]['Enums']["snapshot_source"],"status": string,"views": number
            }[]
                           },
"clipper_withdrawals":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"clips_due_reading":
{ Args: { "p_campaign"?: string,"p_limit"?: number,"p_offset"?: number }; Returns: {
              "approved_reading_at": string,"approved_views": number,"campaign_code": string,"campaign_id": string,"campaign_title_ar": string,"campaign_title_en": string,"clip_id": string,"clipper_name": string,"handle": string,"last_recorded_at": string,"platform": Database["public"]['Enums']["platform_t"],"status": Database["public"]['Enums']["clip_status"],"submitted_at": string,"url": string,"waiting_readings": number,"window_ends_at": string
            }[]
                           },
"cmd_accept_invite":
{ Args: { "p_full_name"?: string,"p_token": string }; Returns: Json
                           },
"cmd_account_erase":
{ Args: { "p_request": string }; Returns: string
                           },
"cmd_appeal_decide":
{ Args: { "p_appeal": string,"p_note": string,"p_outcome": string }; Returns: Json
                           },
"cmd_appeal_open":
{ Args: { "p_body": string,"p_clip": string }; Returns: string
                           },
"cmd_appeal_pay_owed":
{ Args: { "p_appeal": string }; Returns: number
                           },
"cmd_appeal_withdraw":
{ Args: { "p_appeal": string }; Returns: undefined
                           },
"cmd_article_publish":
{ Args: { "p_id": string,"p_published": boolean }; Returns: undefined
                           },
"cmd_article_save":
{ Args: { "p_audience": Database["public"]['Enums']["article_audience"],"p_body_ar": string,"p_body_en": string,"p_id": string,"p_sort": number,"p_title_ar": string,"p_title_en": string }; Returns: string
                           },
"cmd_audience_proof_decide":
{ Args: { "p_accepted": boolean,"p_note": string,"p_proof": string }; Returns: undefined
                           },
"cmd_audience_proof_submit":
{ Args: { "p_clip": string,"p_note": string,"p_path": string }; Returns: string
                           },
"cmd_campaign_activate":
{ Args: { "p_campaign": string }; Returns: undefined
                           },
"cmd_campaign_add_asset":
{ Args: { "p_campaign": string,"p_kind": Database["public"]['Enums']["asset_kind"],"p_path": string,"p_title": string }; Returns: string
                           },
"cmd_campaign_add_link":
{ Args: { "p_campaign": string,"p_kind": Database["public"]['Enums']["asset_kind"],"p_title": string,"p_url": string }; Returns: string
                           },
"cmd_campaign_approve":
{ Args: { "p_campaign": string }; Returns: undefined
                           },
"cmd_campaign_assign_manager":
{ Args: { "p_campaign": string,"p_manager": string }; Returns: undefined
                           },
"cmd_campaign_cancel":
{ Args: { "p_campaign": string,"p_reason": string }; Returns: undefined
                           },
"cmd_campaign_complete":
{ Args: { "p_campaign": string }; Returns: undefined
                           },
"cmd_campaign_create_draft":
{ Args: { "p_audience_note": string,"p_category": string,"p_objective": string,"p_org_id": string,"p_platforms": (Database["public"]['Enums']["platform_t"])[],"p_requested_budget": number,"p_title_ar": string,"p_title_en": string }; Returns: string
                           },
"cmd_campaign_dismiss_pause_request":
{ Args: { "p_campaign": string }; Returns: undefined
                           },
"cmd_campaign_join":
{ Args: { "p_campaign": string,"p_terms_version": number }; Returns: undefined
                           },
"cmd_campaign_leave":
{ Args: { "p_campaign": string }; Returns: undefined
                           },
"cmd_campaign_pause":
{ Args: { "p_campaign": string,"p_reason": string }; Returns: undefined
                           },
"cmd_campaign_prepare_upload":
{ Args: { "p_campaign": string,"p_mime": string,"p_size": number }; Returns: Json
                           },
"cmd_campaign_publish_terms":
{ Args: { "p_body_ar": string,"p_body_en": string,"p_campaign": string,"p_change_note"?: string,"p_changes"?: Json,"p_requirements": Json }; Returns: number
                           },
"cmd_campaign_remove_asset":
{ Args: { "p_asset": string }; Returns: Json
                           },
"cmd_campaign_remove_participant":
{ Args: { "p_campaign": string,"p_clipper": string,"p_reason": string }; Returns: undefined
                           },
"cmd_campaign_request_pause":
{ Args: { "p_campaign": string,"p_reason": string }; Returns: undefined
                           },
"cmd_campaign_resume":
{ Args: { "p_campaign": string }; Returns: undefined
                           },
"cmd_campaign_return":
{ Args: { "p_campaign": string,"p_note": string }; Returns: undefined
                           },
"cmd_campaign_set_asset_visibility":
{ Args: { "p_asset": string,"p_visible": boolean }; Returns: undefined
                           },
"cmd_campaign_set_cover":
{ Args: { "p_allowed_by": string,"p_asset": string,"p_campaign": string }; Returns: undefined
                           },
"cmd_campaign_set_terms":
{ Args: { "p_campaign": string,"p_terms": Json }; Returns: Json
                           },
"cmd_campaign_settle":
{ Args: { "p_campaign": string }; Returns: Json
                           },
"cmd_campaign_submit":
{ Args: { "p_campaign": string }; Returns: undefined
                           },
"cmd_campaign_update_draft":
{ Args: { "p_audience_note": string,"p_campaign": string,"p_category": string,"p_objective": string,"p_platforms": (Database["public"]['Enums']["platform_t"])[],"p_requested_budget": number,"p_title_ar": string,"p_title_en": string }; Returns: undefined
                           },
"cmd_client_create":
{ Args: { "p_billing_email": string,"p_commercial_reg": string,"p_name_ar": string,"p_name_en": string,"p_vat_number": string }; Returns: string
                           },
"cmd_client_set_status":
{ Args: { "p_org_id": string,"p_reason": string,"p_status": Database["public"]['Enums']["org_status"] }; Returns: undefined
                           },
"cmd_client_update":
{ Args: { "p_billing_email": string,"p_commercial_reg": string,"p_name_ar": string,"p_name_en": string,"p_org_id": string,"p_vat_number": string }; Returns: undefined
                           },
"cmd_clip_client_review":
{ Args: { "p_clip": string,"p_decision": Database["public"]['Enums']["review_decision"],"p_note"?: string,"p_reason_code"?: string }; Returns: undefined
                           },
"cmd_clip_reinstate":
{ Args: { "p_clip": string,"p_note": string }; Returns: undefined
                           },
"cmd_clip_resubmit":
{ Args: { "p_clip": string,"p_note"?: string }; Returns: undefined
                           },
"cmd_clip_reverse":
{ Args: { "p_flag": string,"p_idempotency_key": string,"p_note": string,"p_reason_code": string }; Returns: Json
                           },
"cmd_clip_review":
{ Args: { "p_clip": string,"p_decision": Database["public"]['Enums']["review_decision"],"p_note"?: string,"p_reason_code"?: string }; Returns: undefined
                           },
"cmd_clip_start_review":
{ Args: { "p_clip": string }; Returns: undefined
                           },
"cmd_clip_submit":
{ Args: { "p_campaign": string,"p_social_account": string,"p_url": string }; Returns: Json
                           },
"cmd_clip_suspend":
{ Args: { "p_clip": string,"p_note": string }; Returns: undefined
                           },
"cmd_clipper_ban":
{ Args: { "p_clipper": string,"p_reason": string }; Returns: undefined
                           },
"cmd_clipper_decide_application":
{ Args: { "p_application": string,"p_decision": string,"p_note"?: string }; Returns: undefined
                           },
"cmd_clipper_reinstate":
{ Args: { "p_clipper": string }; Returns: undefined
                           },
"cmd_clipper_suspend":
{ Args: { "p_clipper": string,"p_reason": string }; Returns: undefined
                           },
"cmd_clipper_unban":
{ Args: { "p_clipper": string,"p_reason": string }; Returns: undefined
                           },
"cmd_complete_signup":
{ Args: { "p_full_name": string,"p_kind": string,"p_locale"?: string,"p_org_name"?: string }; Returns: Json
                           },
"cmd_email_done":
{ Args: { "p_error"?: string,"p_notification": string,"p_sent": boolean }; Returns: undefined
                           },
"cmd_emails_claim":
{ Args: { "p_limit": number }; Returns: {
              "body": string,"email": string,"link": string,"locale": string,"notification_id": string,"subject": string
            }[]
                           },
"cmd_erasure_cancel":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"cmd_erasure_request":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"cmd_file_attest":
{ Args: { "p_bucket": string,"p_mime": string,"p_path": string,"p_size": number }; Returns: undefined
                           },
"cmd_file_open":
{ Args: { "p_file": string }; Returns: Json
                           },
"cmd_file_release":
{ Args: { "p_bucket": string,"p_path": string }; Returns: boolean
                           },
"cmd_fraud_flag_escalate":
{ Args: { "p_flag": string,"p_note": string,"p_severity": Database["public"]['Enums']["flag_severity"] }; Returns: undefined
                           },
"cmd_fraud_flag_raise":
{ Args: { "p_clip": string,"p_note": string,"p_severity": Database["public"]['Enums']["flag_severity"],"p_signal": string }; Returns: Json
                           },
"cmd_fraud_flag_resolve":
{ Args: { "p_flag": string,"p_note": string,"p_outcome": string }; Returns: undefined
                           },
"cmd_funding_confirm":
{ Args: { "p_campaign": string }; Returns: Json
                           },
"cmd_funding_record":
{ Args: { "p_amount": number,"p_campaign": string,"p_idempotency_key": string,"p_method": Database["public"]['Enums']["funding_method"],"p_provider_ref": string }; Returns: string
                           },
"cmd_funding_void":
{ Args: { "p_reason": string,"p_record": string }; Returns: undefined
                           },
"cmd_invite_member":
{ Args: { "p_email": string,"p_org_id": string,"p_permissions"?: Json,"p_roles": (Database["public"]['Enums']["member_role"])[] }; Returns: Json
                           },
"cmd_ledger_adjust":
{ Args: { "p_account": string,"p_add": boolean,"p_amount": number,"p_idempotency_key": string,"p_reason": string }; Returns: string
                           },
"cmd_ledger_export":
{ Args: { "p_from": string,"p_to": string }; Returns: Json
                           },
"cmd_login_closed":
{ Args: { "p_user": string }; Returns: boolean
                           },
"cmd_notifications_read":
{ Args: { "p_id"?: string,"p_panel"?: string }; Returns: string
                           },
"cmd_payout_method_add":
{ Args: { "p_holder_name": string }; Returns: string
                           },
"cmd_payout_method_decide":
{ Args: { "p_method": string,"p_note": string,"p_verified": boolean }; Returns: undefined
                           },
"cmd_platform_read_done":
{ Args: { "p_clip": string,"p_owner_ok": boolean,"p_problem": string,"p_views": number }; Returns: string
                           },
"cmd_platform_reads_claim":
{ Args: { "p_limit": number,"p_platform": Database["public"]['Enums']["platform_t"] }; Returns: {
              "clip_id": string,"handle": string,"video_id": string
            }[]
                           },
"cmd_proof_removed":
{ Args: { "p_file": string }; Returns: boolean
                           },
"cmd_rate_limit":
{ Args: { "p_bucket": string,"p_subject": string }; Returns: Json
                           },
"cmd_reconcile":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"cmd_refund_cancel":
{ Args: { "p_reason": string,"p_refund": string }; Returns: undefined
                           },
"cmd_refund_complete":
{ Args: { "p_reference": string,"p_refund": string }; Returns: undefined
                           },
"cmd_refund_request":
{ Args: { "p_amount": number,"p_idempotency_key": string,"p_kind": string,"p_org": string,"p_reason": string }; Returns: string
                           },
"cmd_rejection_reason_save":
{ Args: { "p_active": boolean,"p_code": string,"p_kind": Database["public"]['Enums']["reason_kind"],"p_label_ar": string,"p_label_en": string,"p_sort": number }; Returns: undefined
                           },
"cmd_remove_member":
{ Args: { "p_membership_id": string }; Returns: undefined
                           },
"cmd_revoke_invite":
{ Args: { "p_invitation_id": string }; Returns: undefined
                           },
"cmd_run_due_campaigns":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"cmd_run_due_clips":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"cmd_run_due_rewards":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"cmd_run_reconciliation":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"cmd_setting_update":
{ Args: { "p_key": string,"p_value": Json }; Returns: undefined
                           },
"cmd_social_account_add":
{ Args: { "p_consent_version": string,"p_handle": string,"p_platform": Database["public"]['Enums']["platform_t"] }; Returns: Json
                           },
"cmd_social_account_remove":
{ Args: { "p_account": string }; Returns: undefined
                           },
"cmd_social_account_request_check":
{ Args: { "p_account": string }; Returns: undefined
                           },
"cmd_social_account_verify":
{ Args: { "p_account": string,"p_note"?: string,"p_verified": boolean }; Returns: undefined
                           },
"cmd_submit_clipper_application":
{ Args: { "p_accounts": Json,"p_age_confirmed": boolean,"p_bio": string,"p_city": string,"p_country": string,"p_display_name": string,"p_sample_links": (string)[],"p_terms_accepted": boolean }; Returns: string
                           },
"cmd_submit_inquiry":
{ Args: { "p_details": Json,"p_email": string,"p_full_name": string,"p_kind": string,"p_locale"?: string,"p_org_name": string,"p_phone": string }; Returns: string
                           },
"cmd_template_reset":
{ Args: { "p_channel": Database["public"]['Enums']["notification_channel"],"p_kind": string }; Returns: undefined
                           },
"cmd_template_save":
{ Args: { "p_active": boolean,"p_body_ar": string,"p_body_en": string,"p_channel": Database["public"]['Enums']["notification_channel"],"p_kind": string,"p_subject_ar": string,"p_subject_en": string }; Returns: undefined
                           },
"cmd_ticket_assign":
{ Args: { "p_member": string,"p_ticket": string }; Returns: undefined
                           },
"cmd_ticket_open":
{ Args: { "p_body": string,"p_campaign"?: string,"p_category": string,"p_org": string,"p_subject": string }; Returns: string
                           },
"cmd_ticket_reply":
{ Args: { "p_body": string,"p_internal"?: boolean,"p_ticket": string }; Returns: string
                           },
"cmd_ticket_set_status":
{ Args: { "p_status": Database["public"]['Enums']["ticket_status"],"p_ticket": string }; Returns: undefined
                           },
"cmd_update_inquiry":
{ Args: { "p_id": string,"p_note"?: string,"p_status": string }; Returns: undefined
                           },
"cmd_update_member":
{ Args: { "p_membership_id": string,"p_permissions"?: Json,"p_roles": (Database["public"]['Enums']["member_role"])[] }; Returns: undefined
                           },
"cmd_update_profile":
{ Args: { "p_full_name": string,"p_locale": string,"p_phone"?: string }; Returns: Json
                           },
"cmd_view_proof_prepare":
{ Args: { "p_clip": string,"p_mime": string,"p_size": number }; Returns: Json
                           },
"cmd_view_reading_approve":
{ Args: { "p_note"?: string,"p_snapshot": string }; Returns: Json
                           },
"cmd_view_reading_record":
{ Args: { "p_captured_at": string,"p_clip": string,"p_path": string,"p_views": number }; Returns: Json
                           },
"cmd_view_reading_reject":
{ Args: { "p_note": string,"p_snapshot": string }; Returns: Json
                           },
"cmd_withdrawal_approve":
{ Args: { "p_withdrawal": string }; Returns: undefined
                           },
"cmd_withdrawal_cancel":
{ Args: { "p_withdrawal": string }; Returns: undefined
                           },
"cmd_withdrawal_pay":
{ Args: { "p_reference": string,"p_withdrawal": string }; Returns: undefined
                           },
"cmd_withdrawal_reject":
{ Args: { "p_reason": string,"p_withdrawal": string }; Returns: undefined
                           },
"cmd_withdrawal_request":
{ Args: { "p_amount": number,"p_idempotency_key": string,"p_method": string }; Returns: string
                           },
"erasure_requests_list":
{ Args: Record<PropertyKey, never>; Returns: {
              "blocks": (string)[],"clients": (string)[],"clipper": boolean,"closed_at": string,"email": string,"full_name": string,"login_closed": boolean,"request_id": string,"requested_at": string,"status": string,"user_id": string
            }[]
                           },
"expired_proofs":
{ Args: Record<PropertyKey, never>; Returns: {
              "bucket": string,"file_id": string,"path": string
            }[]
                           },
"finance_summary":
{ Args: { "p_from": string,"p_to": string }; Returns: Json
                           },
"fraud_flags_queue":
{ Args: { "p_campaign"?: string,"p_show"?: string }; Returns: {
              "at_stake": number,"campaign_code": string,"campaign_id": string,"campaign_title_ar": string,"campaign_title_en": string,"clip_id": string,"clip_status": Database["public"]['Enums']["clip_status"],"clipper_name": string,"created_at": string,"details": Json,"flag_id": string,"handle": string,"is_simulated": boolean,"platform": Database["public"]['Enums']["platform_t"],"raised_by_me": boolean,"raised_by_name": string,"resolution_note": string,"resolved_at": string,"resolved_by_name": string,"severity": Database["public"]['Enums']["flag_severity"],"signal": string,"status": Database["public"]['Enums']["flag_status"],"url": string
            }[]
                           },
"invite_preview":
{ Args: { "p_token": string }; Returns: Json
                           },
"invoice_detail":
{ Args: { "p_invoice": string }; Returns: Json
                           },
"ledger_list":
{ Args: { "p_campaign"?: string,"p_from"?: string,"p_kind"?: Database["public"]['Enums']["txn_kind"],"p_page"?: number,"p_to"?: string }; Returns: {
              "actor_name": string,"amount": number,"campaign_code": string,"campaign_id": string,"clip_id": string,"created_at": string,"entries": Json,"is_simulated": boolean,"kind": Database["public"]['Enums']["txn_kind"],"memo": string,"total": number,"txn_id": string
            }[]
                           },
"ledger_overview":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"my_erasure":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"my_notifications":
{ Args: { "p_page"?: number,"p_panel": string,"p_unread"?: boolean }; Returns: {
              "body_ar": string,"body_en": string,"created_at": string,"id": string,"kind": string,"link": string,"read_at": string,"title_ar": string,"title_en": string
            }[]
                           },
"my_social_accounts":
{ Args: Record<PropertyKey, never>; Returns: {
              "account_id": string,"check_note": string,"check_requested_at": string,"checked_at": string,"created_at": string,"handle": string,"in_use": boolean,"platform": Database["public"]['Enums']["platform_t"],"profile_url": string,"state": string,"verification_code": string,"verified_at": string
            }[]
                           },
"my_tickets":
{ Args: { "p_org"?: string }; Returns: {
              "category": string,"created_at": string,"last_at": string,"last_from_agency": boolean,"status": Database["public"]['Enums']["ticket_status"],"subject": string,"ticket_id": string
            }[]
                           },
"my_unread":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"notification_templates_list":
{ Args: Record<PropertyKey, never>; Returns: {
              "active": boolean,"body_ar": string,"body_en": string,"channel": Database["public"]['Enums']["notification_channel"],"has_code": boolean,"kind": string,"panel": string,"subject_ar": string,"subject_en": string
            }[]
                           },
"open_campaigns":
{ Args: { "p_code"?: string }; Returns: {
              "budget_remaining_pct": number,"category": string,"code": string,"cover_file_id": string,"fixed_reward": number,"id": string,"is_demo": boolean,"min_views": number,"min_views_mode": string,"platforms": (Database["public"]['Enums']["platform_t"])[],"pricing_model": Database["public"]['Enums']["pricing_t"],"rate_per_1000": number,"title_ar": string,"title_en": string
            }[]
                           },
"operations_overview":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"payout_methods_queue":
{ Args: Record<PropertyKey, never>; Returns: {
              "clipper_id": string,"clipper_name": string,"created_at": string,"full_name": string,"holder_name": string,"iban_last4": string,"kind": Database["public"]['Enums']["payout_kind"],"method_id": string,"replaces": boolean
            }[]
                           },
"platform_sync_status":
{ Args: Record<PropertyKey, never>; Returns: {
              "automatic": boolean,"clips": number,"failing": number,"last_ok_at": string,"platform": Database["public"]['Enums']["platform_t"]
            }[]
                           },
"refunds_queue":
{ Args: Record<PropertyKey, never>; Returns: {
              "amount": number,"cancel_note": string,"client_ar": string,"client_en": string,"completed_at": string,"completed_by_name": string,"created_at": string,"dual_control": boolean,"is_simulated": boolean,"kind": string,"org_id": string,"prepared_by_me": boolean,"prepared_by_name": string,"reason": string,"reference": string,"refund_id": string,"status": string
            }[]
                           },
"reward_holds_list":
{ Args: { "p_campaign"?: string,"p_limit"?: number,"p_offset"?: number,"p_show"?: string }; Returns: {
              "amount": number,"blocked": string,"campaign_code": string,"campaign_id": string,"campaign_title_ar": string,"campaign_title_en": string,"captured_at": string,"clip_id": string,"clipper_name": string,"created_at": string,"handle": string,"hold_id": string,"is_simulated": boolean,"platform": Database["public"]['Enums']["platform_t"],"release_at": string,"released_at": string,"source": Database["public"]['Enums']["snapshot_source"],"status": string,"url": string,"views": number
            }[]
                           },
"reward_totals":
{ Args: { "p_campaign"?: string }; Returns: Json
                           },
"session_context":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"settings_list":
{ Args: Record<PropertyKey, never>; Returns: {
              "key": string,"kind": string,"rule": Json,"updated_at": string,"updated_by_name": string,"value": Json
            }[]
                           },
"signup_options":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"social_accounts_queue":
{ Args: Record<PropertyKey, never>; Returns: {
              "account_id": string,"check_requested_at": string,"clipper_accounts": number,"clipper_name": string,"handle": string,"platform": Database["public"]['Enums']["platform_t"],"profile_url": string,"verification_code": string
            }[]
                           },
"support_staff":
{ Args: Record<PropertyKey, never>; Returns: {
              "full_name": string,"user_id": string
            }[]
                           },
"team_members":
{ Args: { "p_org_id": string }; Returns: {
              "email": string,"full_name": string,"joined_at": string,"membership_id": string,"permissions": Json,"roles": (Database["public"]['Enums']["member_role"])[],"user_id": string
            }[]
                           },
"ticket_detail":
{ Args: { "p_ticket": string }; Returns: Json
                           },
"tickets_queue":
{ Args: { "p_mine"?: boolean,"p_show"?: string }; Returns: {
              "assigned_name": string,"assigned_to_me": boolean,"category": string,"client_ar": string,"client_en": string,"created_at": string,"last_at": string,"status": Database["public"]['Enums']["ticket_status"],"subject": string,"ticket_id": string,"waiting_since": string,"writer_name": string
            }[]
                           },
"upload_orphans":
{ Args: { "p_older_than"?: string }; Returns: {
              "bucket": string,"path": string
            }[]
                           },
"upload_rules":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"view_reading_counts":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"view_readings_queue":
{ Args: { "p_campaign"?: string,"p_limit"?: number,"p_offset"?: number,"p_show"?: string }; Returns: {
              "approved_views": number,"campaign_code": string,"campaign_id": string,"campaign_title_ar": string,"campaign_title_en": string,"can_decide": boolean,"captured_at": string,"clip_id": string,"clip_status": Database["public"]['Enums']["clip_status"],"clipper_name": string,"counted": boolean,"decided_at": string,"decided_by_name": string,"handle": string,"in_window": boolean,"note": string,"platform": Database["public"]['Enums']["platform_t"],"proof_file_id": string,"proof_mime": string,"proof_size": number,"recorded_at": string,"recorded_by_me": boolean,"recorded_by_name": string,"snapshot_id": string,"source": Database["public"]['Enums']["snapshot_source"],"status": Database["public"]['Enums']["snapshot_status"],"url": string,"views": number,"window_ends_at": string
            }[]
                           },
"withdrawals_queue":
{ Args: { "p_show"?: string }; Returns: {
              "amount": number,"approved_at": string,"approved_by_me": boolean,"approved_by_name": string,"blocked": string,"clipper_id": string,"clipper_name": string,"conflict": boolean,"created_at": string,"dual_control": boolean,"full_name": string,"holder_name": string,"iban_last4": string,"is_simulated": boolean,"method_kind": Database["public"]['Enums']["payout_kind"],"note": string,"paid_at": string,"paid_by_name": string,"reference": string,"status": Database["public"]['Enums']["withdrawal_status"],"withdrawal_id": string
            }[]
                           }
          }
          Enums: {
            "account_kind": "client_funding"|"campaign_budget"|"campaign_reserved"|"clipper_pending"|"clipper_available"|"clipper_withdrawing"|"agency_fees"|"vat_payable"|"client_refundable"|"payout_clearing"|"external"|"adjustments","appeal_status": "open"|"upheld"|"overturned"|"withdrawn","application_status": "pending"|"approved"|"rejected","article_audience": "clipper"|"brand","asset_kind": "raw"|"brief"|"brand"|"other","campaign_status": "draft"|"in_review"|"approved"|"active"|"paused"|"completed"|"cancelled"|"settled","clip_status": "submitted"|"in_review"|"needs_changes"|"approved"|"rejected"|"suspended"|"reversed","clipper_status": "applied"|"approved"|"suspended"|"banned","entry_direction": "debit"|"credit","flag_severity": "low"|"medium"|"high","flag_status": "open"|"cleared"|"confirmed","funding_method": "simulated"|"bank_transfer"|"provider","funding_status": "pending"|"confirmed"|"failed","inquiry_kind": "campaign"|"contact","inquiry_status": "new"|"in_progress"|"closed","invoice_kind": "fee"|"budget"|"credit_note"|"campaign","invoice_status": "draft"|"issued"|"paid"|"void","job_status": "queued"|"running"|"done"|"failed","member_role": "agency_owner"|"campaign_manager"|"reviewer"|"finance"|"community"|"brand_owner"|"brand_member","notification_channel": "in_app"|"email","org_status": "active"|"suspended","org_type": "agency"|"brand","participant_status": "joined"|"left"|"removed","payout_kind": "simulated"|"iban","platform_t": "tiktok"|"instagram"|"youtube"|"snapchat"|"x","pricing_t": "cpm"|"fixed"|"hybrid","reason_kind": "fixable"|"reject"|"fraud","review_decision": "approve"|"request_changes"|"reject"|"suspend"|"reinstate","review_side": "agency"|"brand","scan_status": "pending"|"clean"|"blocked","snapshot_source": "api"|"manual","snapshot_status": "recorded"|"approved"|"rejected","ticket_status": "open"|"pending"|"resolved"|"closed","txn_kind": "funding_recorded"|"campaign_funded"|"reward_reserved"|"reserve_released"|"reward_accrued"|"reward_released"|"reward_reversed"|"withdrawal_requested"|"withdrawal_paid"|"withdrawal_rejected"|"campaign_settled"|"refund_paid"|"manual_adjustment"|"funding_voided"|"withdrawal_cancelled"|"balance_carried"|"appeal_settled","user_status": "active"|"suspended"|"deactivated","verification_t": "unverified"|"manual"|"oauth","withdrawal_status": "requested"|"approved"|"paid"|"rejected"|"cancelled"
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
  "public": {
          Enums: {
            "account_kind": ["client_funding", "campaign_budget", "campaign_reserved", "clipper_pending", "clipper_available", "clipper_withdrawing", "agency_fees", "vat_payable", "client_refundable", "payout_clearing", "external", "adjustments"],"appeal_status": ["open", "upheld", "overturned", "withdrawn"],"application_status": ["pending", "approved", "rejected"],"article_audience": ["clipper", "brand"],"asset_kind": ["raw", "brief", "brand", "other"],"campaign_status": ["draft", "in_review", "approved", "active", "paused", "completed", "cancelled", "settled"],"clip_status": ["submitted", "in_review", "needs_changes", "approved", "rejected", "suspended", "reversed"],"clipper_status": ["applied", "approved", "suspended", "banned"],"entry_direction": ["debit", "credit"],"flag_severity": ["low", "medium", "high"],"flag_status": ["open", "cleared", "confirmed"],"funding_method": ["simulated", "bank_transfer", "provider"],"funding_status": ["pending", "confirmed", "failed"],"inquiry_kind": ["campaign", "contact"],"inquiry_status": ["new", "in_progress", "closed"],"invoice_kind": ["fee", "budget", "credit_note", "campaign"],"invoice_status": ["draft", "issued", "paid", "void"],"job_status": ["queued", "running", "done", "failed"],"member_role": ["agency_owner", "campaign_manager", "reviewer", "finance", "community", "brand_owner", "brand_member"],"notification_channel": ["in_app", "email"],"org_status": ["active", "suspended"],"org_type": ["agency", "brand"],"participant_status": ["joined", "left", "removed"],"payout_kind": ["simulated", "iban"],"platform_t": ["tiktok", "instagram", "youtube", "snapchat", "x"],"pricing_t": ["cpm", "fixed", "hybrid"],"reason_kind": ["fixable", "reject", "fraud"],"review_decision": ["approve", "request_changes", "reject", "suspend", "reinstate"],"review_side": ["agency", "brand"],"scan_status": ["pending", "clean", "blocked"],"snapshot_source": ["api", "manual"],"snapshot_status": ["recorded", "approved", "rejected"],"ticket_status": ["open", "pending", "resolved", "closed"],"txn_kind": ["funding_recorded", "campaign_funded", "reward_reserved", "reserve_released", "reward_accrued", "reward_released", "reward_reversed", "withdrawal_requested", "withdrawal_paid", "withdrawal_rejected", "campaign_settled", "refund_paid", "manual_adjustment", "funding_voided", "withdrawal_cancelled", "balance_carried", "appeal_settled"],"user_status": ["active", "suspended", "deactivated"],"verification_t": ["unverified", "manual", "oauth"],"withdrawal_status": ["requested", "approved", "paid", "rejected", "cancelled"]
          }
        }
} as const
