// Server-side AI service for HomeEase.
// Uses Gemini or OpenAI API when configured via environment variables.
// Falls back transparently to a clearly labelled Smart Demo Engine when no live key is set.

const APPLIANCE_GUIDANCE = [
  {
    keywords: ['smell', 'odor', 'odour', 'stink', 'washing machine', 'washer', 'drum', 'gasket', 'mold', 'mould'],
    appliance: 'Front-Load / Top-Load Washing Machine',
    slug: 'front-load-washing-machine',
    service: 'Drum Descaling & Gasket Deep Cleaning',
    causes: [
      'Detergent residue and trapped lint accumulating inside the rubber door gasket or detergent drawer.',
      'Moisture trapped after washes when the door stays shut between cycles.',
      'A partially clogged drain pump filter or biofilm buildup inside the outer tub.',
    ],
    safeSteps: [
      'Switch off power, pull the door gasket gently back, and wipe dry with a clean microfiber cloth.',
      'Remove and rinse the detergent dispenser tray under warm running water.',
      'Run an empty hot tub-clean cycle with an appliance-safe descaling tablet and leave the door ajar afterwards.',
    ],
    whenPro: 'Book professional servicing if odour persists after a tub-clean cycle, if water pools in the drum, or if you see black mould deep inside the gasket fold.',
    ecoTip: 'Use HE liquid detergent in the measured dose—excess foam increases odour, wastes water, and makes the motor work harder.',
  },
  {
    keywords: ['ac', 'air conditioner', 'not cooling', 'cooling', 'split ac', 'window ac', 'water leak', 'drip'],
    appliance: 'Split / Window Air Conditioner',
    slug: 'split-ac',
    service: 'Foam-Jet AC Deep Cleaning & Inspection',
    causes: [
      'Dust-clogged indoor mesh filters or evaporator coil fins restricting airflow.',
      'Blocked condensate drain pipe causing indoor water dripping.',
      'Outdoor condenser unit obstructed by dust, leaves, or poor ventilation.',
      'Low refrigerant pressure (only verifiable with professional gauges).',
    ],
    safeSteps: [
      'Turn off the AC and main MCB switch before touching the indoor panel.',
      'Gently lift the front panel, remove washable mesh filters, rinse with plain water, and dry completely in shade.',
      'Keep set temperature at 24–26°C with ceiling fan support for efficient cooling.',
    ],
    whenPro: 'Call a certified technician if airflow stays weak after filter cleaning, if ice forms on pipes, if water leaks continuously, or if you hear buzzing/rattling from the compressor.',
    ecoTip: 'Cleaning AC filters every 3–4 weeks during peak summer can noticeably reduce electricity draw while keeping indoor air fresher.',
  },
  {
    keywords: ['chimney', 'oil', 'grease', 'smoke', 'suction', 'baffle', 'filter'],
    appliance: 'Kitchen Chimney',
    slug: 'kitchen-chimney',
    service: 'Chimney Degreasing & Blower Deep Clean',
    causes: [
      'Hardened oil deposits narrowing baffle filter vents or coating the impeller blades.',
      'Full oil collector tray restricting airflow in filterless chimneys.',
      'Partial blockage in the exhaust ducting or non-return flapper.',
    ],
    safeSteps: [
      'Unplug the chimney and wait until cooking surfaces are completely cool.',
      'Empty the oil collector cup and wash removable baffle filters in warm water with mild dish soap.',
      'Wipe exterior steel surfaces with a soft damp cloth (avoid abrasive scouring pads).',
    ],
    whenPro: 'Book deep degreasing if smoke lingers in the kitchen, motor noise rises, or oil drips back onto the hob—do not open the motor housing yourself.',
    ecoTip: 'Run the chimney on low speed for 3–5 minutes after finishing cooking so steam clears cleanly without grease settling.',
  },
  {
    keywords: ['ro', 'water purifier', 'tds', 'taste', 'slow flow', 'uv', 'filter change'],
    appliance: 'RO / UV Water Purifier',
    slug: 'ro-water-purifier',
    service: 'RO Filter Service & TDS Calibration',
    causes: [
      'Exhausted pre-sediment or activated carbon filters slowing inlet water flow.',
      'High inlet water hardness causing scaling on the RO membrane.',
      'Normal filter aging affecting taste or odour.',
    ],
    safeSteps: [
      'Check that the inlet water valve is fully open and power indicator lights are steady.',
      'Discard stored tank water if unused for more than 48 hours and refill fresh water.',
      'Track your last filter replacement date on your HomeEase Digital Health Card.',
    ],
    whenPro: 'Always use a qualified technician for membrane/UV lamp replacement, TDS meter testing, internal tubing leaks, or unusual taste/odour.',
    ecoTip: 'Collect clean RO reject water for mopping floors or watering non-edible balcony plants to reduce household water waste.',
  },
  {
    keywords: ['fridge', 'refrigerator', 'frost', 'ice', 'warm', 'cooling', 'seal', 'compressor'],
    appliance: 'Refrigerator',
    slug: 'refrigerator',
    service: 'Refrigerator Coil Cleaning & Health Check',
    causes: [
      'Loose or dirty door rubber gasket letting warm humid air enter.',
      'Dusty condenser coils at the rear/base reducing heat dissipation.',
      'Airflow vents inside the cabinet blocked by packed food containers.',
    ],
    safeSteps: [
      'Leave at least 5–10 cm ventilation clearance around the back and sides.',
      'Wipe door gaskets with mild soapy water and check the paper-slip seal test.',
      'Do not place hot food directly inside; keep fridge at ~4°C and freezer at -18°C.',
    ],
    whenPro: 'Book a technician if compressor clicks continuously, water leaks under crisper drawers, or food fails to stay cold after checking gasket clearance.',
    ecoTip: 'Keeping the refrigerator 65–75% full helps retain thermal mass and reduces compressor start/stop cycles.',
  },
  {
    keywords: ['geyser', 'water heater', 'hot water', 'shock', 'trip', 'mcb', 'heater'],
    appliance: 'Geyser / Water Heater',
    slug: 'geyser',
    service: 'Geyser Descaling & Safety Inspection',
    causes: [
      'Hard-water lime scale coating the heating element and slowing heat transfer.',
      'Aged sacrificial anode rod in storage tank geysers.',
      'Thermostat cutoff or wiring issue if the MCB trips repeatedly.',
    ],
    safeSteps: [
      'IMPORTANT SAFETY: Immediately turn off the MCB switch if you notice burning smell, water dripping near wiring, or repeated tripping.',
      'Only switch on storage geysers when needed rather than leaving them powered all day.',
    ],
    whenPro: 'Do NOT open a geyser yourself. Always book a certified electrician/technician for descaling, thermostat checks, or pressure relief valve replacement.',
    ecoTip: 'Setting thermostat temperature to 50–55°C slows limescale buildup and lowers electricity use.',
  },
  {
    keywords: ['microwave', 'otg', 'spark', 'heat', 'oven', 'turntable'],
    appliance: 'Microwave / OTG Oven',
    slug: 'microwave-oven',
    service: 'Microwave Steam Cleaning & Inspection',
    causes: [
      'Food grease splatters on the waveguide cover or interior cavity walls.',
      'Misaligned turntable roller ring causing uneven heating or noise.',
      'Metallic utensils or foil accidentally placed inside a microwave.',
    ],
    safeSteps: [
      'Place a microwave-safe bowl of water with lemon slices inside for 2–3 minutes, then gently wipe softened grease once cool.',
      'Verify the glass tray sits squarely on the coupler and roller ring.',
    ],
    whenPro: 'Stop using immediately and book professional repair if you see sparks, smell burning insulation, or if the door latch feels loose—high-voltage capacitors retain charge even when unplugged.',
    ecoTip: 'Covering dishes with a microwave-safe lid shortens cooking time and cuts down interior splatter.',
  },
  {
    keywords: ['cancel', 'refund', 'reschedule', 'policy', 'booking', 'slot', 'help', 'support', 'price', 'quote'],
    appliance: 'HomeEase Booking & Support',
    slug: 'split-ac',
    service: 'Customer Support & Transparent Pricing',
    causes: [
      'Free cancellation or rescheduling is available up to 2 hours before your confirmed slot.',
      'All prices shown before booking are estimated base service charges—any spare parts or extra repairs require your approval of a technician quotation first.',
    ],
    safeSteps: [
      'Open the Bookings tab to view live status, chat with your assigned technician, or cancel/reschedule.',
      'Use the Cost Estimator on any appliance page before confirming your slot.',
      'Visit Digital Invoices inside Profile for receipts and warranty certificates.',
    ],
    whenPro: 'Use Emergency Service mode on the Home screen if you need priority same-day attention for urgent leaks, electrical trips, or cooling failure.',
    ecoTip: 'Bundling two appliances (e.g., Chimney + Gas Stove) reduces technician travel emissions and unlocks combo savings.',
  },
];

async function callLiveAI(prompt, systemInstruction, imageBase64 = null, mimeType = null) {
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    const parts = [{ text: prompt }];
    if (imageBase64 && mimeType) {
      parts.push({ inline_data: { mime_type: mimeType, data: imageBase64 } });
    }
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemInstruction }] },
          contents: [{ parts }],
        }),
      }
    );
    if (resp.ok) {
      const data = await resp.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) return { text, mode: 'live-gemini' };
    }
  }

  const openaiKey = process.env.OPENAI_API_KEY;
  if (openaiKey && !imageBase64) {
    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openaiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (resp.ok) {
      const data = await resp.json();
      const text = data?.choices?.[0]?.message?.content;
      if (text) return { text, mode: 'live-openai' };
    }
  }
  return null;
}

export async function generateAssistantReply(message) {
  const systemPrompt =
    'You are the HomeEase AI Home Appliance Assistant for Indian households. Provide concise, safe, practical guidance structured as: Possible general causes, Safe basic maintenance steps, Recommended HomeEase service, When professional help is necessary, and one Eco tip. Never instruct users to open high-voltage or gas-pressurized components, and never diagnose hidden internal faults with certainty.';
  try {
    const live = await callLiveAI(message, systemPrompt);
    if (live) {
      return {
        mode: live.mode,
        isDemo: false,
        reply: live.text,
        suggestedService: null,
        suggestedSlug: null,
      };
    }
  } catch {
    // Fallback cleanly to demo engine
  }

  const lower = String(message || '').toLowerCase();
  const match =
    APPLIANCE_GUIDANCE.find((item) => item.keywords.some((k) => lower.includes(k))) ||
    null;

  if (!match) {
    return {
      mode: 'demo',
      isDemo: true,
      reply: [
        'I am running in **HomeEase Demo AI Mode** (no live AI API key is configured on this server yet).',
        '',
        'Tell me which appliance needs care (for example: *Split AC not cooling*, *washing machine smell*, *chimney oil buildup*, *RO water taste*, *fridge gasket*, *geyser safety*, or *booking cancellation policy*), and I will give you:',
        '- Possible general causes',
        '- Safe basic checks you can try first',
        '- Recommended cleaning or servicing option',
        '- When to call a verified technician',
      ].join('\n'),
      suggestedService: 'Preventive Home Appliance Health Check',
      suggestedSlug: 'split-ac',
    };
  }

  const formatted = [
    `**${match.appliance}**`,
    '',
    '**Possible general causes:**',
    ...match.causes.map((c) => `- ${c}`),
    '',
    '**Safe basic maintenance suggestions:**',
    ...match.safeSteps.map((s) => `- ${s}`),
    '',
    `**Recommended service:** ${match.service}`,
    '',
    `**When professional assistance is necessary:** ${match.whenPro}`,
    '',
    `**Eco-friendly tip:** ${match.ecoTip}`,
  ].join('\n');

  return {
    mode: 'demo',
    isDemo: true,
    reply: formatted,
    suggestedService: match.service,
    suggestedSlug: match.slug,
  };
}

export async function analyzeApplianceImage({ fileName = '', hintCategory = '', imageDataUrl = '' }) {
  const safeBase64 = imageDataUrl.includes(',') ? imageDataUrl.split(',')[1] : '';
  const mimeMatch = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/);
  const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';

  if (safeBase64 && process.env.GEMINI_API_KEY) {
    try {
      const prompt = `Inspect this household appliance photograph. User note/hint: "${hintCategory || fileName}". Identify: 1) likely appliance category, 2) visible external components, 3) obvious visible cleaning/maintenance cues ONLY (never claim to detect hidden internal faults, leaks, or electrical failures from a photo), 4) suggested cleaning service category. Keep it concise and honest.`;
      const live = await callLiveAI(prompt, 'You are HomeEase visual inspection assistant. Never claim to detect hidden internal faults from a photo.', safeBase64, mimeType);
      if (live) {
        return {
          mode: live.mode,
          isDemo: false,
          disclaimer: 'AI visual screening reviews visible external surfaces only and cannot detect hidden internal mechanical or electrical faults.',
          summary: live.text,
          detectedCategory: hintCategory || 'Identified from photo',
          visibleComponents: ['Reviewed by live AI vision model'],
          recommendedService: 'Standard Deep Cleaning & Inspection',
          suggestedSlug: 'split-ac',
        };
      }
    } catch {
      // Fall back to clearly labelled demo analysis
    }
  }

  const clue = `${fileName} ${hintCategory}`.toLowerCase();
  let result = {
    detectedCategory: 'Split Air Conditioner',
    suggestedSlug: 'split-ac',
    visibleComponents: ['Front louver vents', 'Washable air-filter housing', 'Outer plastic casing'],
    visibleConcerns: [
      'Check for visible dust streaks on louver vents and front intake grill.',
      'Cannot inspect evaporator coils, refrigerant pressure, or PCB condition from an external photo.',
    ],
    recommendedService: 'Foam-Jet Deep Cleaning & Filter Service',
  };

  if (clue.includes('wash') || clue.includes('drum') || clue.includes('laundry')) {
    result = {
      detectedCategory: 'Front-Load / Top-Load Washing Machine',
      suggestedSlug: 'front-load-washing-machine',
      visibleComponents: ['Control panel & dial', 'Drum door glass & rubber gasket', 'Detergent drawer'],
      visibleConcerns: [
        'Inspect outer gasket folds for visible soap scum, lint, or dampness.',
        'Hidden motor bearings, internal hoses, and heaters cannot be verified from a photograph.',
      ],
      recommendedService: 'Drum Descaling & Gasket Deep Cleaning',
    };
  } else if (clue.includes('chimney') || clue.includes('stove') || clue.includes('kitchen') || clue.includes('hob')) {
    result = {
      detectedCategory: 'Kitchen Chimney & Gas Hob',
      suggestedSlug: 'kitchen-chimney',
      visibleComponents: ['Hood canopy', 'Baffle filter / suction inlet', 'Oil collector tray / burner grates'],
      visibleConcerns: [
        'Look for darkened grease residue around filter seams and hood edges.',
        'Internal blower motor wiring and duct joints require an in-person check.',
      ],
      recommendedService: 'Chimney Degreasing & Filter Cleaning',
    };
  } else if (clue.includes('ro') || clue.includes('water') || clue.includes('purif')) {
    result = {
      detectedCategory: 'RO / UV Water Purifier',
      suggestedSlug: 'ro-water-purifier',
      visibleComponents: ['Outer storage tank', 'Dispensing tap & LED indicators', 'Inlet tubing'],
      visibleConcerns: [
        'Check externally for mineral crust near the tap nozzle or wet spots under fittings.',
        'Internal membrane efficiency and TDS level cannot be determined from a photograph.',
      ],
      recommendedService: 'RO Filter Service & TDS Test',
    };
  } else if (clue.includes('tv') || clue.includes('vacuum') || clue.includes('electr')) {
    result = {
      detectedCategory: 'Home Electronics (TV / Vacuum)',
      suggestedSlug: 'television',
      visibleComponents: ['Display bezel / outer shell', 'Rear mounting ports / dust vents'],
      visibleConcerns: [
        'Avoid spraying liquid directly onto display panels; keep vent grills dust-free.',
        'Internal power boards and battery health cannot be confirmed via photo.',
      ],
      recommendedService: 'Safe Exterior Cleaning & Diagnostics',
    };
  }

  return {
    mode: 'demo',
    isDemo: true,
    disclaimer:
      'Demo Vision Mode (no live AI vision key configured): Suggestions below are based on your selected hint and standard external inspection checklists. HomeEase never claims to detect hidden internal faults from an ordinary photograph.',
    ...result,
  };
}
