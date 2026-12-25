const Role = require('../models/Role');
const User = require('../models/User');
const Package = require('../models/Package');
const InspectionCategory = require('../models/InspectionCategory');
const InspectionCheckpoint = require('../models/InspectionCheckpoint');
const CompanySettings = require('../models/CompanySettings');

const DEFAULT_CATEGORIES = [
  { name: 'Exterior', slug: 'exterior', order: 1, description: 'Body panels, glass, trims, badges, and alignment', checkpoints: ['Panel gaps & alignment', 'Windshield, glass & mirrors condition', 'Headlamps, taillamps & fog lamps'] },
  { name: 'Interior', slug: 'interior', order: 2, description: 'Cabin upholstery, seats, dashboard, infotainment & HVAC', checkpoints: ['Seats, upholstery & trim fitment', 'Dashboard, infotainment & controls', 'AC cooling & cabin ventilation'] },
  { name: 'Engine', slug: 'engine', order: 3, description: 'Engine bay fluids, mounts, belts, noise & leaks', checkpoints: ['Fluid levels (coolant, oil, brake)', 'Engine idle smoothness & vibration', 'Visible oil or coolant leaks'] },
  { name: 'Mechanical', slug: 'mechanical', order: 4, description: 'Clutch, transmission, suspension & steering play', checkpoints: ['Gearbox / transmission engagement', 'Suspension & shock absorber condition', 'Brake pad & rotor visual check'] },
  { name: 'Electrical', slug: 'electrical', order: 5, description: 'Alternator, wiring harness, power windows & sensors', checkpoints: ['Power windows, central lock & wipers', 'Instrument cluster warning lights', 'Charging system & alternator output'] },
  { name: 'Paint', slug: 'paint', order: 6, description: 'Digital paint depth check, overspray & surface defects', checkpoints: ['Paint thickness gauge consistency', 'Scratches, swirl marks & repainted panels'] },
  { name: 'Battery', slug: 'battery', order: 7, description: 'Battery state of health, voltage & terminal condition', checkpoints: ['Cold cranking & resting voltage test', 'Battery terminals & manufacturing date'] },
  { name: 'Tyres', slug: 'tyres', order: 8, description: 'Tread depth, manufacturing week, uneven wear & spare', checkpoints: ['All 4 tyres tread depth & DOT age', 'Spare tyre, jack & toolkit presence'] },
  { name: 'OBD Diagnostics', slug: 'obd-diagnostics', order: 9, description: 'ECU fault codes, sensor telemetry & odometer check', checkpoints: ['OBD-II ECU trouble code scan', 'Odometer & module mileage consistency'] },
  { name: 'Undercarriage', slug: 'undercarriage', order: 10, description: 'Chassis rails, rust, exhaust & underbody protection', checkpoints: ['Chassis frame rust or impact marks', 'Exhaust & underbody shield integrity'] },
  { name: 'Road Test', slug: 'road-test', order: 11, description: 'Dynamic braking, alignment pull, NVH & acceleration', checkpoints: ['Steering tracking & straight-line stability', 'Braking response & cabin NVH levels'] },
  { name: 'Documents', slug: 'documents', order: 12, description: 'VIN/chassis match, RC, insurance & service history', checkpoints: ['VIN & engine number physical match', 'RC, PUC, insurance & invoice check'] },
  { name: 'Accessories', slug: 'accessories', order: 13, description: 'Keys, manuals, floor mats & dealer-fitted extras', checkpoints: ['Both keys, owner manual & warranty card', 'Declared accessories & safety kit'] },
  { name: 'AC & Heater Checklist', slug: 'ac-heater-checklist', order: 14, description: 'Cabin cooling vent temperature, heater core performance, compressor clutch & airflow', checkpoints: ['AC cooling vent temperature & compressor engagement', 'Heater performance & defogger airflow', 'Blower fan speeds, cabin filter & odour check'] },
  { name: 'Accidental Car Checkup', slug: 'accidental-car-checkup', order: 15, description: 'Structural pillars, apron/chassis weld marks, airbag sensors, glass date codes & flood signs', checkpoints: ['A/B/C pillars, front apron & chassis weld integrity', 'Original glass manufacturing date & bolt tamper check', 'Airbag warning light, seatbelt pretensioner & flood silt check'] },
];

const DEFAULT_CITIES = [
  'Delhi',
  'Gurugram',
  'Noida',
  'Greater Noida',
  'Ghaziabad',
  'Faridabad',
  'Rohtak',
  'Hisar',
  'Rewari',
  'Ballabhgarh',
  'Hodal',
  'Palwal',
  'Karnal',
  'Sonipat',
  'Panipat',
  'Jaipur',
  'Chandigarh',
  'Meerut',
  'Mumbai - Virar',
  'Mumbai - Vasai',
  'Mumbai - Mira Road',
  'Mumbai - Borivali',
  'Mumbai - Andheri',
  'Mumbai - Bandra',
  'Mumbai - Dadar',
  'Mumbai Central',
  'Mumbai - Ghatkopar',
  'Mumbai - Muland',
  'Mumbai - CSMT',
  'Satna',
  'Indore',
  'Dewas',
  'Jabalpur',
  'Khandwa',
  'Gwalior',
  'Ujjain',
  'Other / Outstation',
];

const DEFAULT_ADDRESS = '1, Najafgarh Extension, Najafgarh, Delhi, 110043';

const DEFAULT_PACKAGES = [
  {
    name: 'New Car PDI',
    slug: 'new-car-pdi',
    category: 'New Car PDI',
    price: 2499,
    durationMinutes: 90,
    checkpointCount: 360,
    description: 'Comprehensive pre-delivery inspection at the dealership before you sign off or register your new vehicle.',
    highlights: ['Paint depth gauge check', 'OBD-II ECU & odometer verification', 'Fluid, tyre & manufacturing date check', 'Same-day digital PDF report'],
    isPopular: true,
  },
  {
    name: 'Used Car Inspection',
    slug: 'used-car-inspection',
    category: 'Used Car Inspection',
    price: 2499,
    durationMinutes: 120,
    checkpointCount: 360,
    description: 'Deep mechanical, structural, flood/accident, and road-test evaluation for pre-owned vehicles.',
    highlights: ['Accident & repaint detection', 'Engine & transmission road test', 'Undercarriage rust & leak scan', 'Valuation & defect severity report'],
    isPopular: false,
  },
  {
    name: 'EV & Software Diagnostics',
    slug: 'ev-diagnostics',
    category: 'EV & Diagnostics',
    price: 3499,
    durationMinutes: 120,
    checkpointCount: 360,
    description: 'Specialized inspection covering HV battery telemetry, thermal management, ADAS sensors, and charging ports.',
    highlights: ['HV battery cell balance & SOH scan', 'ADAS, radar & camera calibration check', 'AC/DC charging port & cable test', 'AI-assisted summary report'],
    isPopular: false,
  },
];

async function seedDefaults() {
  // 1. Seed Roles
  const rolesSpec = [
    { name: 'Customer', permissions: ['booking:create', 'booking:read_own', 'report:read_own'] },
    { name: 'Inspector', permissions: ['inspection:read_assigned', 'inspection:write_assigned', 'booking:update_status'] },
    { name: 'Admin', permissions: ['*'] },
  ];
  const roleMap = {};
  for (const r of rolesSpec) {
    let role = await Role.findOne({ name: r.name });
    if (!role) {
      role = await Role.create(r);
    }
    roleMap[r.name] = role;
  }

  // 2. Seed or migrate CompanySettings singleton
  const existingSettings = await CompanySettings.findOne({ tenantId: 'default' });
  if (!existingSettings) {
    await CompanySettings.create({
      tenantId: 'default',
      brandName: 'PDI 360 points',
      tagline: 'Your Car PDI Expert — Precision Pre-Delivery & Used Car Inspection',
      supportEmail: 'carinspection360points@gmail.com',
      supportPhone: '+91 97113 12556',
      whatsappNumber: '919711312556',
      headquartersAddress: DEFAULT_ADDRESS,
      promoBanner: {
        isActive: true,
        badge: 'SPECIAL OFFER',
        text: 'Complete 360-Point Pre-Delivery Inspection before RTO registration — managed live from Admin Panel.',
        ctaLabel: 'Book Now',
        ctaLink: '/book',
      },
      heroBanners: [
        {
          title: 'Pre-Delivery Inspection Before You Sign',
          subtitle: 'Avoid hidden repainting, odometer tampering, or electrical faults on your brand-new car.',
          badge: 'New Car PDI',
          ctaText: 'Schedule PDI',
          ctaLink: '/book?package=New%20Car%20PDI',
          isActive: true,
        },
      ],
      offers: [],
      locations: DEFAULT_CITIES,
      vehicleBrands: ['Maruti Suzuki', 'Hyundai', 'Tata', 'Mahindra', 'Toyota', 'Kia', 'Honda', 'Skoda', 'Volkswagen', 'MG', 'BMW', 'Mercedes-Benz'],
      faqs: [
        {
          question: 'When should I book a New Car Pre-Delivery Inspection (PDI)?',
          answer: 'Book your PDI before making the final payment or completing RTO registration so any paint, odometer, or mechanical discrepancy is caught prior to delivery.',
        },
        {
          question: 'How long does an inspection take?',
          answer: 'Most inspections take 75 to 120 minutes on-site, and your admin-approved digital PDF report is published within hours.',
        },
        {
          question: 'Can I verify an inspection report online?',
          answer: 'Yes. Every approved report includes a unique Report ID and QR verification code that anyone can validate on our verification portal.',
        },
      ],
      testimonials: [
        {
          customerName: 'Verified Customer (Configurable)',
          city: 'Bengaluru',
          vehicle: 'SUV Delivery PDI',
          rating: 5,
          quote: 'The paint depth and OBD scan caught a repainted door panel before registration. Saved us from a major headache.',
        },
      ],
    });
  } else {
    let changed = false;
    if (existingSettings.brandName === 'VeloCheck PDI') {
      existingSettings.brandName = 'PDI 360 points';
      changed = true;
    }
    if (!existingSettings.whatsappNumber) {
      existingSettings.whatsappNumber = '919711312556';
      changed = true;
    }
    if (!existingSettings.supportPhone || existingSettings.supportPhone === '+91-00000-00000') {
      existingSettings.supportPhone = '+91 97113 12556';
      changed = true;
    }
    if (!existingSettings.supportEmail || existingSettings.supportEmail === 'support@company-configurable.example' || existingSettings.supportEmail === 'support@pdi360points.in') {
      existingSettings.supportEmail = 'carinspection360points@gmail.com';
      changed = true;
    }
    if (!existingSettings.headquartersAddress || existingSettings.headquartersAddress.includes('Configurable via Admin Panel')) {
      existingSettings.headquartersAddress = DEFAULT_ADDRESS;
      changed = true;
    }
    const currentLocs = existingSettings.locations || [];
    if (currentLocs.length === 0 || currentLocs.includes('Bengaluru') || currentLocs.includes('Delhi NCR')) {
      existingSettings.locations = DEFAULT_CITIES;
      changed = true;
    } else if (!currentLocs.includes('Mumbai - Virar') || !currentLocs.includes('Indore')) {
      const merged = Array.from(new Set([...currentLocs.filter((c) => c !== 'Other / Outstation'), ...DEFAULT_CITIES]));
      existingSettings.locations = merged;
      changed = true;
    }
    if (!existingSettings.heroBanners || existingSettings.heroBanners.length === 0) {
      existingSettings.heroBanners = [{
        title: 'Pre-Delivery Inspection Before You Sign',
        subtitle: 'Avoid hidden repainting, odometer tampering, or electrical faults on your brand-new car.',
        badge: 'New Car PDI',
        ctaText: 'Schedule PDI',
        ctaLink: '/book?package=New%20Car%20PDI',
        isActive: true,
      }];
      changed = true;
    }
    if (Array.isArray(existingSettings.offers)) {
      const filteredOffers = existingSettings.offers.filter(
        (o) => o.title !== 'First Booking Launch Offer' && o.code !== 'PDI360SAVE'
      );
      if (filteredOffers.length !== existingSettings.offers.length) {
        existingSettings.offers = filteredOffers;
        changed = true;
      }
    }
    if (changed) await existingSettings.save();
  }

  // 3. Seed Packages if empty, and remove deprecated Comprehensive Health Check
  const pkgCount = await Package.countDocuments();
  if (pkgCount === 0) {
    await Package.insertMany(DEFAULT_PACKAGES);
  } else {
    await Package.deleteOne({ slug: 'comprehensive-health' });
    await Package.updateOne({ slug: 'new-car-pdi', price: 1999 }, { $set: { price: 2499 } });
    await Package.updateOne({ slug: 'ev-diagnostics', price: 2999 }, { $set: { price: 3499 } });
    await Package.updateMany(
      { slug: { $in: ['new-car-pdi', 'used-car-inspection', 'ev-diagnostics'] }, checkpointCount: { $ne: 360 } },
      { $set: { checkpointCount: 360 } }
    );
  }

  // 4. Seed all Inspection Categories & Checkpoints idempotently
  for (const catData of DEFAULT_CATEGORIES) {
    let cat = await InspectionCategory.findOne({ slug: catData.slug });
    if (!cat) {
      cat = await InspectionCategory.create({
        name: catData.name,
        slug: catData.slug,
        order: catData.order,
        description: catData.description,
      });
      const cpDocs = catData.checkpoints.map((title, idx) => ({
        category: cat._id,
        categoryName: cat.name,
        title,
        order: idx + 1,
        severityWeight: 2,
      }));
      await InspectionCheckpoint.insertMany(cpDocs);
    }
  }

  // 5. Bootstrap initial Admin & Inspector accounts ONLY if none exist yet
  const adminRoleId = roleMap.Admin._id;
  const inspectorRoleId = roleMap.Inspector._id;

  const adminExists = await User.findOne({ role: adminRoleId });
  if (!adminExists) {
    const adminUser = new User({
      name: 'Platform Admin',
      email: process.env.SEED_ADMIN_EMAIL || 'admin@pdi.local',
      phone: '+91-90000-00001',
      role: adminRoleId,
      isActive: true,
    });
    adminUser.password = process.env.SEED_ADMIN_PASSWORD || 'Admin@123';
    await adminUser.save();
    console.log(`Seeded initial Admin: ${adminUser.email}`);
  }

  const inspectorExists = await User.findOne({ role: inspectorRoleId });
  if (!inspectorExists) {
    const inspUser = new User({
      name: 'Senior Inspector',
      email: process.env.SEED_INSPECTOR_EMAIL || 'inspector@pdi.local',
      phone: '+91-90000-00002',
      role: inspectorRoleId,
      assignedLocations: ['Delhi NCR', 'Mumbai', 'Bengaluru'],
      specialty: 'PDI, Paint & OBD Diagnostics',
      isActive: true,
    });
    inspUser.password = process.env.SEED_INSPECTOR_PASSWORD || 'Inspector@123';
    await inspUser.save();
    console.log(`Seeded initial Inspector: ${inspUser.email}`);
  }
}

module.exports = { seedDefaults };
