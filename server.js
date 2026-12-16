import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import jwt from 'jsonwebtoken';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const JWT_SECRET =
  process.env.JWT_ISSUER_SIGNING_KEY || crypto.randomBytes(32).toString('hex');

const app = express();
app.use(express.json());

// CORS matching Startup.cs ("AllowReactApp")
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

// ============================================================================
// In-Memory Data Store (migrated from FarosCORE + Updater.cs + FolderSeedRegistry)
// ============================================================================
const nowIso = () => new Date().toISOString();

const tenants = [
  {
    Oid: '10000000-0000-0000-0000-000000000001',
    Name: 'company1.com',
    IsAdminTenant: false,
    IsGoogleDriveActive: true,
    GoogleBaseFolderId: 'mock-root-company1',
  },
  {
    Oid: '10000000-0000-0000-0000-000000000002',
    Name: 'company2.com',
    IsAdminTenant: false,
    IsGoogleDriveActive: false,
    GoogleBaseFolderId: 'mock-root-company2',
  },
];

const users = [
  {
    Oid: '20000000-0000-0000-0000-000000000001',
    UserName: 'Admin',
    GoogleEmail: 'admin@farossystems.com',
    IsActive: true,
    Roles: ['Administrators'],
    TenantName: null,
  },
  {
    Oid: '20000000-0000-0000-0000-000000000002',
    UserName: 'Admin@company1.com',
    GoogleEmail: 'admin@company1.com',
    IsActive: true,
    Roles: ['Administrators'],
    TenantName: 'company1.com',
  },
  {
    Oid: '20000000-0000-0000-0000-000000000003',
    UserName: 'User@company1.com',
    GoogleEmail: 'user@company1.com',
    IsActive: true,
    Roles: ['Default'],
    TenantName: 'company1.com',
  },
  {
    Oid: '20000000-0000-0000-0000-000000000004',
    UserName: 'Admin@company2.com',
    GoogleEmail: 'admin@company2.com',
    IsActive: true,
    Roles: ['Administrators'],
    TenantName: 'company2.com',
  },
  {
    Oid: '20000000-0000-0000-0000-000000000005',
    UserName: 'User@company2.com',
    GoogleEmail: 'user@company2.com',
    IsActive: true,
    Roles: ['Default'],
    TenantName: 'company2.com',
  },
];

const moduleDefinitions = [
  {
    Oid: '30000000-0000-0000-0000-000000000001',
    ModuleCode: 'CORE',
    Name: 'Faros CORE',
    Description: 'Multi-tenancy, Document Sequence Engine, Entity Settings, and Drive Folder Registry',
  },
];

const googleFolders = [
  {
    Oid: '40000000-0000-0000-0000-000000000001',
    Name: 'company1.com [ROOT]',
    GoogleDriveFolderId: 'mock-root-company1',
    ParentGoogleDriveFolderId: null,
    FullPath: '/company1.com [ROOT]',
    SystemKey: 'ROOT',
    IsSystemFolder: true,
    ParentFolderOid: null,
    IsActive: true,
    IsDeleted: false,
    CreatedOn: nowIso(),
  },
  {
    Oid: '40000000-0000-0000-0000-000000000002',
    Name: 'TEMPLATES',
    GoogleDriveFolderId: 'mock-folder-templates',
    ParentGoogleDriveFolderId: 'mock-root-company1',
    FullPath: '/company1.com [ROOT]/TEMPLATES',
    SystemKey: 'TEMPLATES',
    IsSystemFolder: true,
    ParentFolderOid: '40000000-0000-0000-0000-000000000001',
    IsActive: true,
    IsDeleted: false,
    CreatedOn: nowIso(),
  },
  {
    Oid: '40000000-0000-0000-0000-000000000003',
    Name: 'DOCUMENTS',
    GoogleDriveFolderId: 'mock-folder-documents',
    ParentGoogleDriveFolderId: 'mock-root-company1',
    FullPath: '/company1.com [ROOT]/DOCUMENTS',
    SystemKey: 'DOCUMENTS',
    IsSystemFolder: true,
    ParentFolderOid: '40000000-0000-0000-0000-000000000001',
    IsActive: true,
    IsDeleted: false,
    CreatedOn: nowIso(),
  },
  {
    Oid: '40000000-0000-0000-0000-000000000004',
    Name: 'EXPORTS',
    GoogleDriveFolderId: 'mock-folder-exports',
    ParentGoogleDriveFolderId: 'mock-root-company1',
    FullPath: '/company1.com [ROOT]/EXPORTS',
    SystemKey: 'EXPORTS',
    IsSystemFolder: true,
    ParentFolderOid: '40000000-0000-0000-0000-000000000001',
    IsActive: true,
    IsDeleted: false,
    CreatedOn: nowIso(),
  },
  {
    Oid: '40000000-0000-0000-0000-000000000005',
    Name: 'TEMP',
    GoogleDriveFolderId: 'mock-folder-temp',
    ParentGoogleDriveFolderId: 'mock-root-company1',
    FullPath: '/company1.com [ROOT]/TEMP',
    SystemKey: 'TEMP',
    IsSystemFolder: true,
    ParentFolderOid: '40000000-0000-0000-0000-000000000001',
    IsActive: true,
    IsDeleted: false,
    CreatedOn: nowIso(),
  },
];

const documentSequences = [
  {
    Oid: '50000000-0000-0000-0000-000000000001',
    SequenceName: 'Folder Sequence',
    TargetTypeFullName: 'FarosCORE.GoogleFolders',
    TargetProperty: 'RefCode',
    CurrentNumber: 1,
    IncludeYear: true,
    PrefixTemplate: 'FLD',
    SuffixTemplate: '',
    WrapSuffixInParentheses: true,
    DynamicPrefixField: '',
    DynamicSuffixField: '',
    SecurityHashLength: 4,
    IsActive: true,
    IsDeleted: false,
    CreatedOn: nowIso(),
  },
];

const entitySettings = [
  {
    Oid: '60000000-0000-0000-0000-000000000001',
    TargetTypeFullName: 'FarosCORE.GoogleFolders',
    EnableAutoNumbering: true,
    DocumentSequenceOid: '50000000-0000-0000-0000-000000000001',
    EnableGoogleDrive: true,
    DefaultGoogleFolderOid: '40000000-0000-0000-0000-000000000003',
    EnableTaskTracking: false,
    HasDynamicContent: false,
    MappedRazorComponent: '',
    IsActive: true,
    IsDeleted: false,
    CreatedOn: nowIso(),
  },
];

const userFolderPermissions = [
  {
    Oid: '70000000-0000-0000-0000-000000000001',
    UserOid: '20000000-0000-0000-0000-000000000002',
    FolderOid: '40000000-0000-0000-0000-000000000003',
    Role: 'Writer',
    IsActive: true,
    IsDeleted: false,
    CreatedOn: nowIso(),
  },
];

const entityCollections = new Map([
  ['ApplicationTenant', tenants],
  ['ApplicationUser', users],
  ['ModuleDefinition', moduleDefinitions],
  ['GoogleFolders', googleFolders],
  ['DocumentSequence', documentSequences],
  ['EntitySetting', entitySettings],
  ['UserFolderPermission', userFolderPermissions],
]);

// ============================================================================
// Authentication (POST /api/Authentication/Authenticate)
// ============================================================================
app.post('/api/Authentication/Authenticate', (req, res) => {
  const { userName, password } = req.body || {};
  if (!userName || typeof userName !== 'string') {
    return res.status(401).json({ error: 'User name is required.' });
  }

  const user = users.find(
    (u) => u.UserName.toLowerCase() === userName.toLowerCase() && u.IsActive
  );

  // Updater.cs seeds test users with empty password ""
  if (!user || (password !== undefined && password !== '' && password !== null)) {
    return res.status(401).json({ error: 'Authentication failed.' });
  }

  const token = jwt.sign(
    {
      sub: user.Oid,
      unique_name: user.UserName,
      email: user.GoogleEmail,
      tenant: user.TenantName,
      roles: user.Roles,
    },
    JWT_SECRET,
    { expiresIn: '2d' }
  );

  res.type('text/plain').send(token);
});

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Bearer token required.' });
  }
  const token = authHeader.slice(7).trim();
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
}

// ============================================================================
// OData v4 Query Helpers & Endpoints (/api/odata/:entity)
// ============================================================================
function applyODataFilter(items, filterExpr) {
  if (!filterExpr || typeof filterExpr !== 'string') return items;
  const match = filterExpr.trim().match(/^(\w+)\s+(eq|ne)\s+(.+)$/i);
  if (!match) return items;

  const [, field, op, rawVal] = match;
  let targetVal = rawVal.trim();
  if (targetVal === 'true') targetVal = true;
  else if (targetVal === 'false') targetVal = false;
  else if (targetVal === 'null') targetVal = null;
  else if (/^'.*'$/.test(targetVal)) targetVal = targetVal.slice(1, -1);
  else if (!Number.isNaN(Number(targetVal))) targetVal = Number(targetVal);

  return items.filter((item) => {
    const val = item[field];
    return op.toLowerCase() === 'eq' ? val === targetVal : val !== targetVal;
  });
}

function applyODataExpand(entityName, item, expandParam) {
  if (!expandParam) return item;
  const clone = { ...item };
  const expands = expandParam.split(',').map((s) => s.trim());
  if (entityName === 'EntitySetting' && expands.includes('DocumentSequence')) {
    clone.DocumentSequence =
      documentSequences.find((d) => d.Oid === item.DocumentSequenceOid) || null;
  }
  if (entityName === 'EntitySetting' && expands.includes('DefaultGoogleFolder')) {
    clone.DefaultGoogleFolder =
      googleFolders.find((f) => f.Oid === item.DefaultGoogleFolderOid) || null;
  }
  if (entityName === 'UserFolderPermission') {
    if (expands.includes('User')) {
      clone.User = users.find((u) => u.Oid === item.UserOid) || null;
    }
    if (expands.includes('Folder')) {
      clone.Folder = googleFolders.find((f) => f.Oid === item.FolderOid) || null;
    }
  }
  return clone;
}

app.get('/api/odata/:entity', requireAuth, (req, res) => {
  const { entity } = req.params;
  const collection = entityCollections.get(entity);
  if (!collection) {
    return res.status(404).json({ error: `Entity set '${entity}' not found.` });
  }

  let results = collection.filter((item) => !item.IsDeleted);
  if (typeof req.query.$filter === 'string') {
    results = applyODataFilter(results, req.query.$filter);
  }

  const totalCount = results.length;
  const skip = Math.max(0, Number(req.query.$skip) || 0);
  const top = req.query.$top !== undefined ? Math.max(0, Number(req.query.$top)) : results.length;
  results = results.slice(skip, skip + top);

  if (typeof req.query.$expand === 'string') {
    results = results.map((item) => applyODataExpand(entity, item, req.query.$expand));
  }

  const payload = {
    '@odata.context': `/api/odata/$metadata#${entity}`,
    value: results,
  };
  if (req.query.$count === 'true') {
    payload['@odata.count'] = totalCount;
  }
  res.json(payload);
});

app.get('/api/odata/:entity\\(:id\\)', requireAuth, (req, res) => {
  const { entity, id } = req.params;
  const collection = entityCollections.get(entity);
  if (!collection) {
    return res.status(404).json({ error: `Entity set '${entity}' not found.` });
  }
  const cleanId = id.replace(/^'|'$/g, '');
  const item = collection.find((x) => x.Oid === cleanId && !x.IsDeleted);
  if (!item) {
    return res.status(404).json({ error: 'Record not found.' });
  }
  const expanded =
    typeof req.query.$expand === 'string'
      ? applyODataExpand(entity, item, req.query.$expand)
      : item;
  res.json(expanded);
});

function normalizeEntityPayload(entityName, body) {
  const data = { ...(body || {}) };
  if (entityName === 'EntitySetting') {
    if (data['DocumentSequence@odata.bind']) {
      const m = String(data['DocumentSequence@odata.bind']).match(/\(([^)]+)\)/);
      if (m) data.DocumentSequenceOid = m[1].replace(/^'|'$/g, '');
      delete data['DocumentSequence@odata.bind'];
    } else if (data.DocumentSequence && typeof data.DocumentSequence === 'object') {
      data.DocumentSequenceOid = data.DocumentSequence.Oid || null;
      delete data.DocumentSequence;
    }
  }
  return data;
}

app.post('/api/odata/:entity', requireAuth, (req, res) => {
  const { entity } = req.params;
  const collection = entityCollections.get(entity);
  if (!collection) {
    return res.status(404).json({ error: `Entity set '${entity}' not found.` });
  }

  const normalized = normalizeEntityPayload(entity, req.body);
  const newItem = {
    ...normalized,
    Oid: crypto.randomUUID(),
    IsActive: normalized?.IsActive ?? true,
    IsDeleted: false,
    CreatedOn: nowIso(),
  };

  collection.push(newItem);
  const responseItem =
    typeof req.query.$expand === 'string'
      ? applyODataExpand(entity, newItem, req.query.$expand)
      : newItem;
  res.status(201).json(responseItem);
});

app.patch('/api/odata/:entity\\(:id\\)', requireAuth, (req, res) => {
  const { entity, id } = req.params;
  const collection = entityCollections.get(entity);
  if (!collection) {
    return res.status(404).json({ error: `Entity set '${entity}' not found.` });
  }
  const cleanId = id.replace(/^'|'$/g, '');
  const idx = collection.findIndex((x) => x.Oid === cleanId && !x.IsDeleted);
  if (idx === -1) {
    return res.status(404).json({ error: 'Record not found.' });
  }

  const normalized = normalizeEntityPayload(entity, req.body);
  collection[idx] = {
    ...collection[idx],
    ...normalized,
    Oid: collection[idx].Oid,
    ModifiedOn: nowIso(),
  };
  const responseItem =
    typeof req.query.$expand === 'string'
      ? applyODataExpand(entity, collection[idx], req.query.$expand)
      : collection[idx];
  res.json(responseItem);
});

app.delete('/api/odata/:entity\\(:id\\)', requireAuth, (req, res) => {
  const { entity, id } = req.params;
  const collection = entityCollections.get(entity);
  if (!collection) {
    return res.status(404).json({ error: `Entity set '${entity}' not found.` });
  }
  const cleanId = id.replace(/^'|'$/g, '');
  const item = collection.find((x) => x.Oid === cleanId && !x.IsDeleted);
  if (!item) {
    return res.status(404).json({ error: 'Record not found.' });
  }
  item.IsDeleted = true;
  item.ModifiedOn = nowIso();
  res.sendStatus(204);
});

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'FarosPlatform API (Node.js Migration)',
    entities: Array.from(entityCollections.keys()),
  });
});

// ============================================================================
// Static Frontend Serving (frontend/faros-ui/dist) + SPA Fallback
// ============================================================================
const frontendDistDir = path.join(__dirname, 'frontend', 'faros-ui', 'dist');
if (fs.existsSync(frontendDistDir)) {
  app.use(express.static(frontendDistDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(frontendDistDir, 'index.html'));
  });
}

app.listen(PORT, HOST, () => {
  console.log(`FarosPlatform listening on http://${HOST}:${PORT}`);
});
