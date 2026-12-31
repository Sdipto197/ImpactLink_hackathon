const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Helper: SHA-256 hash password (simple built-in crypto, zero extra deps)
function hashPassword(password) {
  return crypto.createHash('sha256').update(String(password)).digest('hex');
}

// Default seed data stored in persistent JSON arrays
const DEFAULT_DB = {
  users: [
    {
      id: 'usr-admin-1',
      name: 'System Admin',
      email: 'admin@impactlink.org',
      passwordHash: hashPassword('Admin@2026'),
      role: 'Admin',
      orgName: 'ImpactLink HQ',
      createdAt: new Date().toISOString()
    },
    {
      id: 'usr-ngo-1',
      name: 'HopeBridge Lead',
      email: 'lead@hopebridge.org.bd',
      passwordHash: hashPassword('Ngo@2026'),
      role: 'NGO Lead',
      orgName: 'HopeBridge Foundation',
      createdAt: new Date().toISOString()
    }
  ],
  sessions: [],
  ngos: [
    {
      id: 'ngo-1',
      name: 'HopeBridge Foundation',
      initials: 'HB',
      regNumber: 'NGO-BD-2019-4421',
      type: 'Humanitarian & Relief',
      district: 'Dhaka',
      focusAreas: ['Education', 'Emergency Relief', 'Clean Water'],
      verified: true,
      status: 'Verified',
      activeCampaigns: 6,
      volunteers: 184,
      email: 'contact@hopebridge.org.bd',
      phone: '+880 1711-234567',
      description: 'Coordinating community resilience programs, clean water access, and rapid flood response across Dhaka and Sylhet.'
    },
    {
      id: 'ngo-2',
      name: 'Sylhet Aid Collective',
      initials: 'SA',
      regNumber: 'NGO-BD-2021-8810',
      type: 'Disaster Response',
      district: 'Sylhet',
      focusAreas: ['Emergency Relief', 'Food Security', 'Shelter'],
      verified: true,
      status: 'Verified',
      activeCampaigns: 4,
      volunteers: 142,
      email: 'ops@sylhetaid.org',
      phone: '+880 1812-334455',
      description: 'Grassroots disaster response network operating rescue boats, dry food distribution, and temporary shelters.'
    },
    {
      id: 'ngo-3',
      name: 'CoastalCare Initiative',
      initials: 'CC',
      regNumber: 'NGO-BD-2018-1192',
      type: 'Healthcare & Climate',
      district: "Cox's Bazar",
      focusAreas: ['Healthcare', 'Climate Action', 'Clean Water'],
      verified: true,
      status: 'Verified',
      activeCampaigns: 5,
      volunteers: 96,
      email: 'hello@coastalcare.org',
      phone: '+880 1911-889900',
      description: 'Deploying mobile medical clinics and cyclone preparedness training for vulnerable coastal communities.'
    },
    {
      id: 'ngo-4',
      name: 'Sundarban Relief Trust',
      initials: 'SR',
      regNumber: 'NGO-BD-2024-9032',
      type: 'Community Welfare',
      district: 'Khulna',
      focusAreas: ['Shelter', 'Food Security', 'Livelihood'],
      verified: false,
      status: 'Pending',
      activeCampaigns: 2,
      volunteers: 45,
      email: 'admin@sundarbantrust.org',
      phone: '+880 1755-667788',
      description: 'Supporting salinity-affected villages in southern Khulna with potable water plants and resilient housing.'
    }
  ],
  campaigns: [
    {
      id: 'cmp-1',
      title: 'Sylhet Monsoon Clean Water Initiative',
      category: 'Clean Water',
      location: 'Sylhet & Sunamganj',
      status: 'Active',
      priority: 'High',
      targetBeneficiaries: 15000,
      reached: 11200,
      startDate: '2026-10-15',
      endDate: '2027-01-30',
      leadOrg: 'HopeBridge Foundation',
      description: 'Providing emergency water purification tablets, portable filters, and safe drinking water tankers.'
    },
    {
      id: 'cmp-2',
      title: 'Winter Blanket Distribution 2026',
      category: 'Shelter',
      location: 'Rajshahi & Rangpur',
      status: 'Active',
      priority: 'Medium',
      targetBeneficiaries: 8000,
      reached: 4600,
      startDate: '2026-12-01',
      endDate: '2027-02-15',
      leadOrg: 'Sylhet Aid Collective',
      description: 'Emergency winterization kits containing high-density blankets, shawls, and children sweaters.'
    }
  ],
  volunteers: [
    { id: 'vol-1', name: 'Nadia Rahman', skills: ['Medical Aid', 'Triage'], experience: '4 years', district: 'Dhaka', availability: 'Available', contact: 'nadia.r@mail.com', status: 'Approved' },
    { id: 'vol-2', name: 'Tanvir Ahmed', skills: ['Logistics', 'Driving', 'Rescue'], experience: '3 years', district: 'Sylhet', availability: 'On Mission', contact: 'tanvir.a@mail.com', status: 'Approved' },
    { id: 'vol-3', name: 'Farhana Karim', skills: ['Coordination', 'Translation'], experience: '5 years', district: "Cox's Bazar", availability: 'Available', contact: 'farhana.k@mail.com', status: 'Approved' }
  ],
  resources: [
    { id: 'res-1', name: 'Emergency Family Ration Packs', category: 'Food', quantity: 2450, unit: 'packs', org: 'Sylhet Aid Collective', status: 'In Stock' },
    { id: 'res-2', name: 'Purified Drinking Water (5L)', category: 'Drinking Water', quantity: 4800, unit: 'bottles', org: 'HopeBridge Foundation', status: 'In Stock' },
    { id: 'res-3', name: 'ORS & Essential Antibiotic Kits', category: 'Medicine', quantity: 320, unit: 'kits', org: 'CoastalCare Initiative', status: 'Low Stock' }
  ],
  emergencies: [
    {
      id: 'emg-1',
      name: 'Sylhet Monsoon Flash Flood Response',
      type: 'Flood',
      district: 'Sylhet',
      severity: 'Critical',
      status: 'Active',
      affectedPop: 85000,
      description: 'Rapidly rising river levels submerged 14 union parishads. Immediate evacuation and safe water distribution are critical.'
    }
  ],
  tasks: [
    { id: 'tsk-1', title: 'Deploy 4 rescue boats to Companiganj', ngo: 'Sylhet Aid Collective', priority: 'Critical', status: 'In Progress' },
    { id: 'tsk-2', title: 'Verify water quality at Shelter #12', ngo: 'HopeBridge Foundation', priority: 'High', status: 'Pending' }
  ]
};

function readDb() {
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(DEFAULT_DB, null, 2), 'utf-8');
    return JSON.parse(JSON.stringify(DEFAULT_DB));
  }
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
  } catch (err) {
    return JSON.parse(JSON.stringify(DEFAULT_DB));
  }
}

function writeDb(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

function getPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    orgName: user.orgName
  };
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  if (!token) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  const db = readDb();
  const session = db.sessions.find((s) => s.token === token);
  if (!session) {
    return res.status(401).json({ error: 'Invalid or expired session. Please log in again.' });
  }
  const user = db.users.find((u) => u.id === session.userId);
  if (!user) {
    return res.status(401).json({ error: 'User not found.' });
  }
  req.user = user;
  req.token = token;
  next();
}

function requireAdmin(req, res, next) {
  if (req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Admin privileges required.' });
  }
  next();
}

// ---------- HEALTH ----------
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'ImpactLink Persistent API v2', timestamp: new Date().toISOString() });
});

// ---------- AUTH ----------
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, orgName, role } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const db = readDb();
  const normalizedEmail = String(email).trim().toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const newUser = {
    id: `usr-${Date.now()}`,
    name: String(name).trim(),
    email: normalizedEmail,
    passwordHash: hashPassword(password),
    role: role === 'Admin' ? 'Admin' : 'NGO Lead',
    orgName: String(orgName || 'Independent Member').trim(),
    createdAt: new Date().toISOString()
  };

  const token = crypto.randomBytes(32).toString('hex');
  db.users.push(newUser);
  db.sessions.push({ token, userId: newUser.id, createdAt: new Date().toISOString() });
  writeDb(db);

  res.status(201).json({ token, user: getPublicUser(newUser) });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const db = readDb();
  const normalizedEmail = String(email).trim().toLowerCase();
  const user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (!user || user.passwordHash !== hashPassword(password)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = crypto.randomBytes(32).toString('hex');
  db.sessions.push({ token, userId: user.id, createdAt: new Date().toISOString() });
  writeDb(db);

  res.json({ token, user: getPublicUser(user) });
});

app.get('/api/auth/me', authenticate, (req, res) => {
  res.json({ user: getPublicUser(req.user) });
});

app.post('/api/auth/logout', authenticate, (req, res) => {
  const db = readDb();
  db.sessions = db.sessions.filter((s) => s.token !== req.token);
  writeDb(db);
  res.json({ message: 'Logged out successfully.' });
});

// ---------- NGOS ----------
app.get('/api/ngos', (req, res) => {
  const db = readDb();
  res.json(db.ngos);
});

app.post('/api/ngos', authenticate, (req, res) => {
  const db = readDb();
  const { name, regNumber, type, district, description, email, phone } = req.body;
  if (!name || !district) return res.status(400).json({ error: 'Organization name and district are required.' });

  const newNgo = {
    id: `ngo-${Date.now()}`,
    name: String(name).trim(),
    initials: String(name).trim().slice(0, 2).toUpperCase(),
    regNumber: regNumber || `NGO-BD-${new Date().getFullYear()}`,
    type: type || 'Community Organization',
    district: String(district).trim(),
    focusAreas: ['Emergency Relief'],
    verified: req.user.role === 'Admin',
    status: req.user.role === 'Admin' ? 'Verified' : 'Pending',
    activeCampaigns: 0,
    volunteers: 1,
    email: email || req.user.email,
    phone: phone || '',
    description: description || ''
  };
  db.ngos.unshift(newNgo);
  writeDb(db);
  res.status(201).json(newNgo);
});

app.patch('/api/ngos/:id/verify', authenticate, requireAdmin, (req, res) => {
  const db = readDb();
  const ngo = db.ngos.find((n) => n.id === req.params.id);
  if (!ngo) return res.status(404).json({ error: 'NGO not found.' });
  const approved = req.body.approved !== false;
  ngo.verified = approved;
  ngo.status = approved ? 'Verified' : 'Rejected';
  writeDb(db);
  res.json(ngo);
});

app.delete('/api/ngos/:id', authenticate, requireAdmin, (req, res) => {
  const db = readDb();
  const before = db.ngos.length;
  db.ngos = db.ngos.filter((n) => n.id !== req.params.id);
  if (db.ngos.length === before) return res.status(404).json({ error: 'NGO not found.' });
  writeDb(db);
  res.json({ deleted: true, id: req.params.id });
});

// ---------- CAMPAIGNS (PERMANENT ADD & REMOVE) ----------
app.get('/api/campaigns', (req, res) => {
  const db = readDb();
  res.json(db.campaigns);
});

app.post('/api/campaigns', authenticate, (req, res) => {
  const { title, category, location, priority, targetBeneficiaries, description } = req.body;
  if (!title || !location) return res.status(400).json({ error: 'Campaign title and location are required.' });

  const db = readDb();
  const newCampaign = {
    id: `cmp-${Date.now()}`,
    title: String(title).trim(),
    category: category || 'Clean Water',
    location: String(location).trim(),
    status: 'Active',
    priority: priority || 'High',
    targetBeneficiaries: Number(targetBeneficiaries) || 1000,
    reached: 0,
    startDate: new Date().toISOString().slice(0, 10),
    endDate: '2027-06-30',
    leadOrg: req.user.orgName || 'ImpactLink HQ',
    description: description || ''
  };
  db.campaigns.unshift(newCampaign);
  writeDb(db);
  res.status(201).json(newCampaign);
});

app.delete('/api/campaigns/:id', authenticate, requireAdmin, (req, res) => {
  const db = readDb();
  const before = db.campaigns.length;
  db.campaigns = db.campaigns.filter((c) => c.id !== req.params.id);
  if (db.campaigns.length === before) return res.status(404).json({ error: 'Campaign not found.' });
  writeDb(db);
  res.json({ deleted: true, id: req.params.id });
});

// ---------- VOLUNTEERS ----------
app.get('/api/volunteers', (req, res) => {
  const db = readDb();
  res.json(db.volunteers);
});

app.post('/api/volunteers', authenticate, (req, res) => {
  const { name, district, experience, contact, skills } = req.body;
  if (!name || !district) return res.status(400).json({ error: 'Volunteer name and district are required.' });
  const db = readDb();
  const newVol = {
    id: `vol-${Date.now()}`,
    name: String(name).trim(),
    district: String(district).trim(),
    experience: experience || '1 year',
    contact: contact || '',
    skills: Array.isArray(skills) ? skills : ['Relief Support'],
    availability: 'Available',
    status: 'Approved'
  };
  db.volunteers.unshift(newVol);
  writeDb(db);
  res.status(201).json(newVol);
});

app.delete('/api/volunteers/:id', authenticate, requireAdmin, (req, res) => {
  const db = readDb();
  db.volunteers = db.volunteers.filter((v) => v.id !== req.params.id);
  writeDb(db);
  res.json({ deleted: true, id: req.params.id });
});

// ---------- RESOURCES ----------
app.get('/api/resources', (req, res) => {
  const db = readDb();
  res.json(db.resources);
});

app.post('/api/resources', authenticate, (req, res) => {
  const { name, category, quantity, unit } = req.body;
  if (!name || !quantity) return res.status(400).json({ error: 'Resource name and quantity are required.' });
  const db = readDb();
  const newRes = {
    id: `res-${Date.now()}`,
    name: String(name).trim(),
    category: category || 'Food',
    quantity: Number(quantity),
    unit: unit || 'units',
    org: req.user.orgName || 'ImpactLink HQ',
    status: Number(quantity) < 200 ? 'Low Stock' : 'In Stock'
  };
  db.resources.unshift(newRes);
  writeDb(db);
  res.status(201).json(newRes);
});

app.delete('/api/resources/:id', authenticate, requireAdmin, (req, res) => {
  const db = readDb();
  db.resources = db.resources.filter((r) => r.id !== req.params.id);
  writeDb(db);
  res.json({ deleted: true, id: req.params.id });
});

// ---------- EMERGENCIES ----------
app.get('/api/emergencies', (req, res) => {
  const db = readDb();
  res.json(db.emergencies);
});

app.post('/api/emergencies', authenticate, (req, res) => {
  const { name, type, district, severity, affectedPop, description } = req.body;
  if (!name || !district) return res.status(400).json({ error: 'Emergency name and district are required.' });
  const db = readDb();
  const newEmg = {
    id: `emg-${Date.now()}`,
    name: String(name).trim(),
    type: type || 'Flood',
    district: String(district).trim(),
    severity: severity || 'High',
    affectedPop: Number(affectedPop) || 1000,
    status: 'Active',
    description: description || ''
  };
  db.emergencies.unshift(newEmg);
  writeDb(db);
  res.status(201).json(newEmg);
});

app.delete('/api/emergencies/:id', authenticate, requireAdmin, (req, res) => {
  const db = readDb();
  db.emergencies = db.emergencies.filter((e) => e.id !== req.params.id);
  writeDb(db);
  res.json({ deleted: true, id: req.params.id });
});

// ---------- TASKS ----------
app.get('/api/tasks', (req, res) => {
  const db = readDb();
  res.json(db.tasks);
});

app.post('/api/tasks', authenticate, (req, res) => {
  const { title, priority } = req.body;
  if (!title) return res.status(400).json({ error: 'Task title is required.' });
  const db = readDb();
  const newTask = {
    id: `tsk-${Date.now()}`,
    title: String(title).trim(),
    ngo: req.user.orgName || 'ImpactLink HQ',
    priority: priority || 'Medium',
    status: 'Pending'
  };
  db.tasks.unshift(newTask);
  writeDb(db);
  res.status(201).json(newTask);
});

app.patch('/api/tasks/:id', authenticate, (req, res) => {
  const db = readDb();
  const task = db.tasks.find((t) => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found.' });
  if (req.body.status) task.status = req.body.status;
  writeDb(db);
  res.json(task);
});

app.delete('/api/tasks/:id', authenticate, requireAdmin, (req, res) => {
  const db = readDb();
  db.tasks = db.tasks.filter((t) => t.id !== req.params.id);
  writeDb(db);
  res.json({ deleted: true, id: req.params.id });
});

// Initialize DB file on startup
readDb();

app.listen(PORT, () => {
  console.log(`ImpactLink backend v2 running on http://localhost:${PORT}`);
  console.log(`Persistent JSON DB saved at: ${DB_PATH}`);
});
