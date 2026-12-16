export interface ODataResponse<T> {
  '@odata.context'?: string;
  '@odata.count'?: number;
  value: T[];
}

export type SecurityHashLength = 0 | 4 | 6 | 8;

export interface CoreEntityBase {
  Oid: string;
  RefCode?: string | null;
  IsActive: boolean;
  IsDeleted?: boolean;
  CreatedOn?: string;
  ModifiedOn?: string | null;
}

export interface DocumentSequence extends CoreEntityBase {
  SequenceName: string;
  TargetTypeFullName: string;
  TargetProperty: string;
  CurrentNumber: number;
  IncludeYear: boolean;
  PrefixTemplate?: string | null;
  SuffixTemplate?: string | null;
  WrapSuffixInParentheses: boolean;
  DynamicPrefixField?: string | null;
  DynamicSuffixField?: string | null;
  SecurityHashLength: SecurityHashLength;
}

export interface DocumentSequencePayload {
  SequenceName: string;
  TargetTypeFullName: string;
  TargetProperty: string;
  CurrentNumber: number;
  IncludeYear: boolean;
  PrefixTemplate?: string;
  SuffixTemplate?: string;
  WrapSuffixInParentheses: boolean;
  DynamicPrefixField?: string;
  DynamicSuffixField?: string;
  SecurityHashLength: SecurityHashLength;
  IsActive?: boolean;
}

export interface EntitySetting extends CoreEntityBase {
  TargetTypeFullName: string;
  EnableAutoNumbering: boolean;
  DocumentSequenceOid?: string | null;
  DocumentSequence?: DocumentSequence | null;
  EnableGoogleDrive: boolean;
  DefaultGoogleFolderOid?: string | null;
  EnableTaskTracking: boolean;
  HasDynamicContent: boolean;
  MappedRazorComponent?: string | null;
}

export interface EntitySettingPayload {
  TargetTypeFullName: string;
  EnableAutoNumbering: boolean;
  DocumentSequenceOid?: string | null;
  'DocumentSequence@odata.bind'?: string;
  EnableGoogleDrive: boolean;
  EnableTaskTracking: boolean;
  HasDynamicContent: boolean;
  MappedRazorComponent?: string;
  IsActive?: boolean;
}

export interface ApplicationUser {
  Oid: string;
  UserName: string;
  GoogleEmail?: string | null;
  IsActive: boolean;
  TenantName?: string | null;
  Roles?: string[];
}

export interface ApplicationTenant {
  Oid: string;
  Name: string;
  IsAdminTenant: boolean;
  IsGoogleDriveActive: boolean;
  GoogleBaseFolderId?: string | null;
}
