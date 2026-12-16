\# FarosPlatform — Master Architecture \& AI Development Spec



\## 1. Repository Structure (Monorepo)

\- `backend/FarosWeb/` -> `FarosCore` Class Library (XPO Entities, Multi-Tenancy, Sequence Engine, Services)

\- `backend/FarosWeb.WebApi/` -> ASP.NET Core Web API (DevExpress XAF Web API + OData v4 + JWT Auth)

\- `frontend/faros-ui/` -> React + TypeScript + Vite + Tailwind CSS SaaS Client



\## 2. Backend Rules (`FarosCore` \& `FarosWeb.WebApi`)

\- \*\*ORM:\*\* DevExpress XPO. All persistent entities inherit from `CoreEntity` (or `BaseObject`) inside `namespace FarosCore`.

\- \*\*No UI Dependencies:\*\* Never reference Blazor, WinForms, or `ConditionalAppearance` UI editors inside `FarosCore`.

\- \*\*API Exposure:\*\* Persistent XPO classes in `FarosCore` are auto-exposed via reflection in `Startup.cs` under `/api/odata/{EntityName}`.

\- \*\*Serialization Safety:\*\* Always decorate `System.Type`, `FileData`, and circular navigation collections with `\[JsonIgnore]` from `System.Text.Json.Serialization`. Expose `Type` properties via string bridges (e.g., `TargetTypeFullName`).

\- \*\*Multi-Tenancy \& Security:\*\*

&#x20; - `ApplicationTenant` inherits from `Tenant` (`IsAdminTenant`, `IsGoogleDriveActive`, `GoogleBaseFolderId`, `Subscriptions`).

&#x20; - `ApplicationUser` inherits from `PermissionPolicyUser` (`GoogleEmail`, `DrivePermissions`, `FollowedTasks`).

&#x20; - `ITenantContextService` resolves active tenant \& subscribed module codes (`GetActiveModuleCodes()`).



\## 3. API Contracts (OData v4 \& Auth)

\- \*\*Login:\*\* `POST /api/Authentication/Authenticate` -> `{ "userName": "...", "password": "..." }` -> Returns JWT Bearer token.

\- \*\*Headers:\*\* Every authenticated request must send `Authorization: Bearer <token>`.

\- \*\*OData Query Conventions:\*\*

&#x20; - Pagination \& count: `?$top=20\&$skip=0\&$count=true`

&#x20; - Relations: `?$expand=DocumentSequence`

&#x20; - Filtering: `?$filter=EnableAutoNumbering eq true`

\- \*\*Core Endpoints:\*\*

&#x20; - `/api/odata/EntitySetting` (`TargetTypeFullName`, `EnableAutoNumbering`, `DocumentSequence`, `EnableGoogleDrive`, `EnableTaskTracking`)

&#x20; - `/api/odata/DocumentSequence` (`SequenceName`, `TargetTypeFullName`, `TargetProperty`, `CurrentNumber`, `IncludeYear`, `PrefixTemplate`, `SuffixTemplate`, `WrapSuffixInParentheses`)

&#x20; - `/api/odata/ApplicationUser` (`UserName`, `GoogleEmail`, `IsActive`)



\## 4. Frontend Rules (`frontend/faros-ui`)

\- \*\*Stack:\*\* React 18+, TypeScript, Vite, Tailwind CSS, Axios, Lucide Icons, React Router.

\- \*\*Architecture:\*\* Feature-modular (`src/core` for auth/http, `src/layout` for SaaS shell, `src/modules/\*` for domain screens).

\- \*\*UI/UX Standard:\*\* Clean B2B SaaS interface (Sidebar navigation filtered by active tenant modules, Topbar with Tenant badge, paginated OData data tables, slide-over Drawer forms for Create/Edit).

