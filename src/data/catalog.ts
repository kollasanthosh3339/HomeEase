import type { ApplianceCatalogItem, ApplianceCategory, CategoryId } from '../types';

export const CITIES = ['All', 'Bengaluru', 'Mumbai', 'Hyderabad', 'Pune', 'Delhi NCR', 'Chennai'];

export const BRANDS_LIST = [
  'Samsung', 'LG', 'Whirlpool', 'IFB', 'Bosch', 'Haier', 'Godrej',
  'Panasonic', 'Voltas', 'Faber', 'Kent', 'Havells', 'Philips', 'AO Smith', 'Other',
];

export const CATEGORIES: ApplianceCategory[] = [
  {
    id: 'kitchen',
    name: 'Kitchen',
    tagline: 'Chimneys, hobs, fridges & ovens',
    image: '/images/cat-kitchen.jpg',
    countLabel: '8 appliances',
  },
  {
    id: 'laundry',
    name: 'Laundry',
    tagline: 'Washers, dryers & steam care',
    image: '/images/cat-laundry.jpg',
    countLabel: '4 appliances',
  },
  {
    id: 'cooling',
    name: 'Cooling',
    tagline: 'ACs, coolers, fans & purifiers',
    image: '/images/cat-cooling.jpg',
    countLabel: '5 appliances',
  },
  {
    id: 'water',
    name: 'Water',
    tagline: 'RO/UV purifiers, geysers & heaters',
    image: '/images/cat-water.jpg',
    countLabel: '5 appliances',
  },
  {
    id: 'electronics',
    name: 'Electronics & Others',
    tagline: 'TVs, vacuums & exhaust fans',
    image: '/images/cat-electronics.jpg',
    countLabel: '4 appliances',
  },
];

function makeItem(
  slug: string,
  name: string,
  categoryId: CategoryId,
  shortDesc: string,
  description: string,
  image: string,
  commonProblems: string[],
  maintenanceTips: string[],
  ecoTip: string,
  recommendedIntervalMonths: number,
  cleanPrice: number,
  deepPrice: number,
  regularPrice: number,
  repairPrice: number,
  durationMins = 60
): ApplianceCatalogItem {
  return {
    slug,
    name,
    categoryId,
    shortDesc,
    description,
    image,
    commonProblems,
    maintenanceTips,
    ecoTip,
    recommendedIntervalMonths,
    services: [
      {
        type: 'cleaning',
        name: 'Standard Cleaning',
        price: cleanPrice,
        durationMins: Math.max(35, durationMins - 15),
        description: 'Exterior sanitization, accessible filter rinse, and basic hygiene check.',
      },
      {
        type: 'deep-cleaning',
        name: 'Deep Cleaning',
        price: deepPrice,
        durationMins,
        description: 'Thorough component degreasing/descaling, residue flush, and performance test.',
      },
      {
        type: 'regular',
        name: 'Regular Servicing',
        price: regularPrice,
        durationMins,
        description: 'Scheduled preventive tune-up, calibration, safety check, and health report.',
      },
      {
        type: 'repair',
        name: 'Diagnosis & Repair',
        price: repairPrice,
        durationMins: 45,
        description: 'Visit & fault inspection charge. Spare parts or repairs quoted before work starts.',
      },
    ],
  };
}

export const APPLIANCE_CATALOG: ApplianceCatalogItem[] = [
  // Kitchen (8)
  makeItem(
    'kitchen-chimney', 'Kitchen Chimney', 'kitchen', 'Deep degreasing & suction tune-up',
    'Remove hardened oil buildup from baffle filters, hood canopy, and collector trays to restore quiet suction and kitchen hygiene.',
    '/images/cat-kitchen.jpg',
    ['Weak smoke suction', 'Oil dripping from hood', 'Unusual blower noise', 'Auto-clean tray overflowing'],
    ['Empty the oil collector cup every 2 weeks', 'Wash removable baffle filters with warm soapy water monthly', 'Run chimney 3 minutes after cooking finishes'],
    'Clear ducts reduce motor load and keep indoor cooking air healthier with less electricity draw.',
    4, 499, 899, 649, 299, 75
  ),
  makeItem(
    'gas-stove', 'Gas Stove', 'kitchen', 'Burner tuning & leak safety check',
    'Thorough burner jet cleaning, ignition alignment, and knob/pipe safety inspection for even blue flames.',
    '/images/cat-kitchen.jpg',
    ['Yellow or uneven flame', 'Auto-ignition clicking continuously', 'Blocked burner jets', 'Loose gas control knobs'],
    ['Keep burner caps dry after wiping', 'Replace flexible rubber gas hose every 2–3 years', 'Verify ISI mark on regulators and pipes'],
    'A crisp blue flame heats cookware faster and cuts daily LPG consumption.',
    6, 299, 499, 399, 249, 45
  ),
  makeItem(
    'microwave-oven', 'Microwave Oven', 'kitchen', 'Steam sanitizing & door seal check',
    'Food-safe cavity steam cleaning, turntable alignment, and waveguide cover inspection.',
    '/images/cat-kitchen.jpg',
    ['Not heating evenly', 'Turntable not spinning', 'Burning smell or grease splatter', 'Touchpad unresponsive'],
    ['Use microwave-safe covers to prevent splatters', 'Wipe cavity weekly with warm lemon water', 'Never operate empty or with foil'],
    'Wiping grease off interior walls prevents unnecessary energy absorption during heating.',
    6, 349, 549, 449, 299, 45
  ),
  makeItem(
    'refrigerator', 'Refrigerator', 'kitchen', 'Coil cleaning & gasket care',
    'Rear condenser dust removal, door gasket seal check, drain tray flush, and temperature calibration.',
    '/images/cat-kitchen.jpg',
    ['Inadequate cooling', 'Excessive frost buildup', 'Water leaking under drawers', 'Loud humming or clicking'],
    ['Leave 5–10 cm clearance behind the fridge', 'Clean door seals gently every month', 'Store food covered to reduce humidity'],
    'Clean condenser coils and tight gaskets help keep compressor run-time low.',
    6, 399, 699, 499, 299, 60
  ),
  makeItem(
    'dishwasher', 'Dishwasher', 'kitchen', 'Filter flush & hard-water descale',
    'Deep spray-arm descaling, sump filter sanitizing, drain hose check, and salt level tuning.',
    '/images/cat-kitchen.jpg',
    ['Cloudy glasses or white film', 'Water not draining', 'Unpleasant door odour', 'Clogged spray arm holes'],
    ['Rinse large food scraps off plates first', 'Refill dishwasher salt and rinse aid regularly', 'Clean bottom mesh filter weekly'],
    'Running full loads on Eco mode saves significant water compared to continuous hand-washing.',
    6, 449, 799, 599, 349, 65
  ),
  makeItem(
    'mixer-grinder', 'Mixer Grinder', 'kitchen', 'Blade service & coupler care',
    'Jar coupler replacement check, carbon brush inspection, motor ventilation cleaning, and safety testing.',
    '/images/cat-kitchen.jpg',
    ['Burnt smell under heavy load', 'Jar wobbling or noisy blades', 'Overload switch tripping', 'Speed knob stuck'],
    ['Avoid overfilling jars above the marked line', 'Give short pauses while grinding dry spices', 'Keep motor base dry at all times'],
    'Sharp blades grind faster and keep the motor cooler.',
    12, 199, 349, 279, 199, 35
  ),
  makeItem(
    'induction-stove', 'Induction Stove', 'kitchen', 'Glass care & cooling fan clean',
    'Ventilation fan dust removal, cooktop inspection, and thermal sensor calibration.',
    '/images/cat-kitchen.jpg',
    ['Error codes (E0/E2)', 'Heating cuts off mid-cook', 'Cooling fan making loud noise', 'Touch buttons sluggish'],
    ['Keep underside air vents unobstructed', 'Use flat-bottom magnetic cookware', 'Let the fan finish cooling before unplugging'],
    'Matching pan base size to the coil zone maximizes heat transfer efficiency.',
    12, 249, 399, 299, 249, 40
  ),
  makeItem(
    'otg-oven', 'OTG Oven', 'kitchen', 'Chamber degreasing & coil check',
    'Baked-on residue cleaning, heating rod inspection, and thermostat accuracy check.',
    '/images/cat-kitchen.jpg',
    ['Uneven baking or browning', 'Door glass loose or dirty', 'Timer dial inaccurate', 'Heating element slow'],
    ['Empty crumb tray after every bake', 'Clean interior only when fully cool', 'Preheat only for the recommended duration'],
    'Avoid peeking through the door mid-bake—each opening drops cavity temperature rapidly.',
    9, 349, 599, 449, 299, 55
  ),

  // Laundry (4)
  makeItem(
    'front-load-washing-machine', 'Front-Load Washing Machine', 'laundry', 'Drum descaling & gasket clean',
    'Deep rubber bellows mold removal, drain pump flush, inlet filter cleaning, and hot descale wash.',
    '/images/cat-laundry.jpg',
    ['Musty drum smell', 'Water leaking from door', 'Excessive vibration on spin', 'Drain error or slow empty'],
    ['Leave door slightly open after every wash', 'Wipe rubber gasket fold dry weekly', 'Use measured HE liquid detergent'],
    'Washing everyday clothes in 30°C cold cycles reduces heating energy significantly.',
    6, 449, 649, 549, 299, 60
  ),
  makeItem(
    'top-load-washing-machine', 'Top-Load Washing Machine', 'laundry', 'Tub scrub & lint filter flush',
    'Pulsator debris removal, lint box sanitizing, inlet valve mesh clean, and leveling check.',
    '/images/cat-laundry.jpg',
    ['Lint left on dark clothes', 'Slow water inlet', 'Unbalanced drum banging', 'Soap residue buildup'],
    ['Clean magic lint filter every 2–3 washes', 'Keep lid open briefly after cycles', 'Balance laundry evenly around the agitator'],
    'Using the right water level for smaller loads prevents unnecessary water waste.',
    6, 399, 599, 499, 279, 55
  ),
  makeItem(
    'clothes-dryer', 'Clothes Dryer', 'laundry', 'Lint duct clean & vent service',
    'Deep condenser/lint channel clearing, moisture sensor wipe, and airflow safety verification.',
    '/images/cat-laundry.jpg',
    ['Clothes stay damp after full cycle', 'Excess heat on outer panel', 'Lint trap overflowing', 'Squeaking drum belt'],
    ['Empty lint screen after every single cycle', 'Keep exhaust room well ventilated', 'Spin clothes well in washer before drying'],
    'A clear lint filter shortens drying time and prevents unnecessary overheating.',
    6, 449, 699, 549, 329, 60
  ),
  makeItem(
    'steam-iron', 'Steam Iron', 'laundry', 'Soleplate descale & steam flush',
    'Calcium vent flush, soleplate glide cleaning, cord strain inspection, and thermostat test.',
    '/images/cat-laundry.jpg',
    ['Brownish water dripping on clothes', 'Steam vents clogged', 'Soleplate sticking to fabric', 'Temperature dial off'],
    ['Use distilled or RO water in steam tank', 'Empty tank completely before storing upright', 'Clean soleplate only once unplugged and cool'],
    'Ironing delicate fabrics right after turning the iron off uses residual heat efficiently.',
    12, 199, 349, 249, 179, 35
  ),

  // Cooling (5)
  makeItem(
    'split-ac', 'Split AC', 'cooling', 'Foam-jet cleaning & coil care',
    'High-pressure protective-jacket foam-jet wash for evaporator coils, drain tray flush, outdoor condenser rinse, and cooling performance check.',
    '/images/cat-cooling.jpg',
    ['Weak cooling in peak heat', 'Indoor water dripping', 'Dusty or sour smell on start', 'Ice forming on copper pipes'],
    ['Rinse washable indoor mesh filters every 3–4 weeks', 'Keep outdoor condenser clear of debris', 'Set thermostat at 24–26°C for steady comfort'],
    'Setting AC to 24°C instead of 18°C paired with a ceiling fan lowers energy use significantly.',
    6, 449, 699, 549, 299, 60
  ),
  makeItem(
    'window-ac', 'Window AC', 'cooling', 'Jet coil wash & chassis clean',
    'Complete indoor/outdoor fin cleaning, drain pan clearing, anti-rust check, and airflow test.',
    '/images/cat-cooling.jpg',
    ['Water dripping indoors', 'Rattling frame noise', 'Cooling drop on hot days', 'Blocked side louvers'],
    ['Tilt slightly outward for natural drainage', 'Wash front slide-out filter fortnightly', 'Seal window gaps to stop warm air leaks'],
    'Shading an outdoor window unit from direct afternoon sun boosts efficiency.',
    6, 399, 599, 499, 279, 55
  ),
  makeItem(
    'air-cooler', 'Air Cooler', 'cooling', 'Honeycomb pad & pump service',
    'Water tank sanitization, honeycomb/wood-wool pad descaling, pump flow check, and louver clean.',
    '/images/cat-cooling.jpg',
    ['Musty wet smell', 'Pump stopped circulating water', 'Mineral crust blocking pads', 'Low air throw'],
    ['Drain and dry the tank once a week during use', 'Keep a window slightly cracked for cross-ventilation', 'Store completely dry after summer'],
    'Evaporative coolers consume a fraction of AC energy in dry weather.',
    6, 299, 499, 399, 229, 45
  ),
  makeItem(
    'ceiling-fan', 'Ceiling Fan', 'cooling', 'Blade balance & capacitor check',
    'Dust-free blade cleaning, wobble balancing, canopy inspection, and regulator/capacitor testing.',
    '/images/cat-cooling.jpg',
    ['Slow rotation speed', 'Wobbling or humming sound', 'Regulator step skipping', 'Dust accumulation on blade edges'],
    ['Wipe blades gently without bending brackets', 'Switch off fans in empty rooms', 'Consider BLDC fans during replacements'],
    'Balanced BLDC ceiling fans can cut continuous fan electricity consumption dramatically.',
    12, 179, 299, 249, 179, 35
  ),
  makeItem(
    'air-purifier', 'Air Purifier', 'cooling', 'Pre-filter wash & sensor clean',
    'PM2.5 optical sensor cleaning, washable pre-filter rinse, intake grill sanitization, and HEPA life audit.',
    '/images/cat-cooling.jpg',
    ['Red AQI ring stuck on', 'Musty airflow odour', 'Reduced fan volume', 'Filter reset alert'],
    ['Vacuum washable pre-filter every 2 weeks', 'Keep windows closed when running high mode', 'Do not wash disposable HEPA filters'],
    'Clean pre-filters extend the lifespan of expensive HEPA cartridges.',
    6, 299, 499, 399, 249, 40
  ),

  // Water (5)
  makeItem(
    'ro-water-purifier', 'RO Water Purifier', 'water', 'Filter service & TDS calibration',
    'Tank sanitization, sediment & carbon filter inspection, flow check, and calibrated digital TDS test.',
    '/images/cat-water.jpg',
    ['Slow dispensing flow', 'Change in water taste', 'Continuous reject water drain', 'Filter alert LED blinking'],
    ['Clean storage tank every 3–6 months', 'Replace pre-filter before monsoon turbidity', 'Verify TDS stays balanced for drinking'],
    'Reuse RO reject water for floor mopping or non-edible balcony plants.',
    6, 349, 549, 449, 249, 50
  ),
  makeItem(
    'uv-water-purifier', 'UV Water Purifier', 'water', 'UV chamber & filter check',
    'Quartz sleeve cleaning, activated carbon filter check, UV lamp status test, and sanitization.',
    '/images/cat-water.jpg',
    ['UV lamp alarm buzzing', 'Reduced tap pressure', 'Slight odour in water', 'No LED indicator light'],
    ['Check inlet cartridge every 6 months', 'Run fresh water after returning from travel', 'Use certified replacement UV lamps'],
    'UV purifiers produce zero reject water and suit low-TDS municipal supplies.',
    6, 299, 499, 399, 249, 45
  ),
  makeItem(
    'water-heater', 'Water Heater', 'water', 'Tank flush & element inspection',
    'Safe thermal cutoff inspection, hard-water sediment flush, and electrical earthing verification.',
    '/images/cat-water.jpg',
    ['Takes too long to heat', 'Lukewarm output', 'MCB tripping on power-on', 'Dripping from relief valve'],
    ['Keep thermostat near 50–55°C', 'Switch off when not required', 'Turn off MCB immediately if burning smell occurs'],
    'Moderate thermostat settings slow mineral scaling and save hot-water electricity.',
    12, 349, 599, 449, 279, 55
  ),
  makeItem(
    'geyser', 'Geyser', 'water', 'Hard-water descaling & safety check',
    'Internal heating coil descaling, anode rod review, pressure relief valve check, and wiring test.',
    '/images/cat-water.jpg',
    ['Popping/hissing noise while heating', 'Tripping MCB', 'Rusty tint in hot water', 'Water leaking from body'],
    ['Descale annually in hard-water areas', 'Do not touch internal wiring or panels', 'Never leave empty tank switched on'],
    'Descaling removes insulating lime crust so water heats up faster.',
    12, 399, 649, 499, 299, 60
  ),
  makeItem(
    'water-dispenser', 'Water Dispenser', 'water', 'Hot/cold tank sanitization',
    'Food-grade interior reservoir sanitization, drip tray deep clean, tap valve check, and cooling fan clean.',
    '/images/cat-water.jpg',
    ['Chilled water not cool', 'Tap dripping', 'Mineral buildup in spout', 'Unusual taste or odour'],
    ['Sanitize internal tanks every quarter', 'Keep back condenser grill dust-free', 'Wipe bottle neck before loading'],
    'Switch off the hot-water switch overnight when unused.',
    4, 349, 599, 449, 249, 50
  ),

  // Electronics & Others (4)
  makeItem(
    'television', 'Television', 'electronics', 'Safe screen care & diagnostics',
    'Microfiber static-free display cleaning, rear vent dust clearance, HDMI/port check, and mount safety audit.',
    '/images/cat-electronics.jpg',
    ['No sound or distorted audio', 'Flickering or dim backlight', 'HDMI/Wi-Fi not connecting', 'Loose wall bracket'],
    ['Never spray liquid directly onto LED/OLED glass', 'Use a surge protector for monsoon voltage spikes', 'Keep rear ventilation open'],
    'Turning off quick-start standby modes trims idle power usage.',
    12, 249, 399, 349, 299, 45
  ),
  makeItem(
    'vacuum-cleaner', 'Vacuum Cleaner', 'electronics', 'Filter, brush-roll & suction tune',
    'Cyclone bin wash, brush-roll hair detangling, hose blockage check, and washable filter care.',
    '/images/cat-electronics.jpg',
    ['Suction dropped sharply', 'Brush bar jammed', 'Battery drains quickly', 'Dust odour during use'],
    ['Empty canister before it reaches the MAX line', 'Cut tangled threads off brush bar gently', 'Dry washed filters 24 hours before refitting'],
    'Clean filters restore suction so cleaning sessions finish faster.',
    6, 299, 499, 399, 249, 45
  ),
  makeItem(
    'exhaust-fan', 'Exhaust Fan', 'electronics', 'Grease/dust removal & louver check',
    'Blade degreasing, gravity flapper cleaning, grill wipe, and motor vibration check.',
    '/images/cat-electronics.jpg',
    ['Loud rattling sound', 'Sticky grease slowing blades', 'Flaps jammed shut', 'Airflow feels weak'],
    ['Clean bathroom/kitchen exhaust every 4–6 months', 'Turn off once humidity/steam clears'],
    'Unobstructed exhaust blades ventilate rooms much faster with minimal noise.',
    6, 199, 349, 279, 179, 35
  ),
  makeItem(
    'other-household-appliance', 'Other Household Appliances', 'electronics', 'Custom inspection & care',
    'General cleaning, preventive check, or diagnosis for inverters, air fryers, coffee makers, and specialty home devices.',
    '/images/cat-electronics.jpg',
    ['Power / startup issue', 'Unusual noise or vibration', 'Routine deep clean needed', 'Warranty inspection query'],
    ['Share brand, model number, and visible symptom photos before booking'],
    'Regular gentle cleaning prevents small dust issues from turning into replacements.',
    12, 299, 499, 399, 249, 50
  ),
];

export const SUBSCRIPTION_PLANS = [
  {
    id: 'plan-essential',
    name: 'HomeCare Essential',
    tagline: 'Ideal for compact flats & 1–2 BHK homes',
    appliancesLimit: 3,
    monthly: 249,
    quarterly: 699,
    annual: 2299,
    features: [
      'Up to 3 registered appliances with QR passports',
      '2 scheduled preventive cleaning visits / year',
      'Zero visiting fee on minor diagnoses',
      'Smart maintenance reminders & invoice vault',
    ],
  },
  {
    id: 'plan-care-plus',
    name: 'HomeCare Plus',
    tagline: 'Our most balanced family maintenance package',
    appliancesLimit: 6,
    monthly: 429,
    quarterly: 1149,
    annual: 3999,
    popular: true,
    features: [
      'Up to 6 appliances across AC, kitchen, laundry & RO',
      '4 deep cleaning / servicing visits per year',
      '10% off extra repair labour & spare parts quotes',
      'Priority same-day slot access in supported cities',
    ],
  },
  {
    id: 'plan-amc-total',
    name: 'Annual Maintenance (AMC)',
    tagline: 'Comprehensive yearly care for villas & large homes',
    appliancesLimit: 12,
    monthly: 699,
    quarterly: 1899,
    annual: 6499,
    features: [
      'Up to 12 registered appliances + family addresses',
      'Quarterly health audits & water TDS checks',
      'Annual gas/safety inspections for chimneys & geysers',
      'Dedicated digital warranty & maintenance certificates',
    ],
  },
];

export const TIME_SLOTS = [
  '08:00 AM – 10:00 AM',
  '10:00 AM – 12:00 PM',
  '12:00 PM – 02:00 PM',
  '02:00 PM – 04:00 PM',
  '04:00 PM – 06:00 PM',
  '06:00 PM – 08:00 PM',
];

export function formatINR(amount: number) {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function getApplianceBySlug(slug: string): ApplianceCatalogItem {
  return APPLIANCE_CATALOG.find((a) => a.slug === slug) || APPLIANCE_CATALOG[0];
}

export function getCategoryById(id: CategoryId): ApplianceCategory {
  return CATEGORIES.find((c) => c.id === id) || CATEGORIES[0];
}
