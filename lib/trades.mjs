// Trade presets for Site Studio's New-site wizard: the Google business type, a starting list
// of services (what the work is, never claims about the company), the request form's choices,
// suggested blocks and a ready-made look. Everything here is a suggestion the owner edits.

const svc = (name, short, includes) => ({ name, short, includes });

export const TRADES = {
  plumber: {
    label: 'Plumbing', noun: 'plumbing company', schemaType: 'Plumber', license: 'State plumbing license', look: 'classic',
    blocks: ['service-areas', 'reviews', 'faq', 'emergency'],
    services: [
      svc('Leak & Pipe Repair', 'Repair for leaking, burst and noisy pipes.', ['Leak and burst-pipe repair', 'Leak detection in walls and slabs', 'Replacing old or damaged supply lines']),
      svc('Drain Cleaning', 'Slow and blocked drains cleared.', ['Kitchen, bath and laundry drains', 'Main sewer line clogs', 'Camera inspection of drain lines']),
      svc('Water Heaters', 'Water heater repair and replacement.', ['Tank and tankless water heaters', 'Repairs, flushing and replacement', 'Help choosing the right size']),
      svc('Fixtures & Remodels', 'Faucets, toilets, showers and remodel plumbing.', ['Faucet, sink and toilet installation', 'Shower and tub valves', 'Plumbing for kitchen and bath remodels']),
    ],
    needs: ['Leak or burst pipe (urgent)', 'Clogged drain', 'No hot water', 'Fixture or remodel estimate'],
  },
  hvac: {
    label: 'Heating & Air', noun: 'heating and air conditioning company', schemaType: 'HVACBusiness', license: 'State HVAC license', look: 'classic',
    blocks: ['service-areas', 'reviews', 'faq', 'emergency', 'brands', 'plans', 'financing'],
    services: [
      svc('AC Repair', 'Air conditioning repair for homes.', ['Diagnosis of cooling problems', 'Refrigerant leak checks', 'Repair of fans, capacitors and controls']),
      svc('AC Installation', 'New and replacement air conditioning systems.', ['Sizing the system for the home', 'Removal of the old unit', 'Installation and start-up checks']),
      svc('Heating Repair', 'Furnace and heat pump repair.', ['Furnace and heat pump diagnosis', 'Ignition, blower and thermostat repair', 'Safety checks']),
      svc('Maintenance', 'Seasonal tune-ups for heating and cooling.', ['Cleaning coils and drains', 'Checking refrigerant and electrical parts', 'Filter replacement']),
    ],
    needs: ['No cooling (urgent)', 'No heat (urgent)', 'Repair', 'New system estimate', 'Maintenance visit'],
  },
  electrician: {
    label: 'Electrical', noun: 'electrical contractor', schemaType: 'Electrician', license: 'State electrical license', look: 'clean',
    blocks: ['service-areas', 'reviews', 'faq', 'emergency'],
    services: [
      svc('Electrical Repair', 'Outlets, switches and circuits that stopped working.', ['Dead outlets and switches', 'Tripping breakers', 'Flickering lights']),
      svc('Panel Upgrades', 'Electrical panel replacement and upgrades.', ['Panel and breaker replacement', 'Capacity upgrades', 'Permits and inspections where required']),
      svc('Lighting', 'Indoor and outdoor lighting installation.', ['Recessed and fixture lighting', 'Outdoor and security lighting', 'Ceiling fans']),
      svc('EV Chargers', 'Home electric vehicle charger installation.', ['Level 2 charger installation', 'Dedicated circuits', 'Load checks on the existing panel']),
    ],
    needs: ['Power problem (urgent)', 'Repair', 'Panel upgrade estimate', 'Lighting or fan installation'],
  },
  roofer: {
    label: 'Roofing', noun: 'roofing contractor', schemaType: 'RoofingContractor', license: 'State roofing license', look: 'bold',
    blocks: ['service-areas', 'reviews', 'gallery', 'faq', 'financing'],
    services: [
      svc('Roof Repair', 'Leaks and storm damage repaired.', ['Leak tracing and repair', 'Missing or damaged shingles and tiles', 'Flashing and vent repairs']),
      svc('Roof Replacement', 'Complete roof replacement.', ['Removal of the old roof', 'Underlayment and new roofing', 'Clean-up after the job']),
      svc('Inspections', 'Roof inspections with photos.', ['Condition report with photos', 'Inspections for buying or selling', 'Storm damage checks']),
    ],
    needs: ['Active leak (urgent)', 'Storm damage', 'Repair estimate', 'Replacement estimate', 'Inspection'],
  },
  lawn: {
    label: 'Lawn & Landscaping', noun: 'lawn care and landscaping company', schemaType: 'LocalBusiness', license: null, look: 'friendly',
    blocks: ['service-areas', 'reviews', 'gallery'],
    services: [
      svc('Lawn Mowing', 'Weekly or every-other-week mowing.', ['Mowing', 'Edging along walks and drives', 'Clippings blown off hard surfaces']),
      svc('Landscaping', 'Planting beds, mulch and landscape installs.', ['Bed design and planting', 'Mulch and rock', 'Seasonal clean-ups']),
      svc('Hedge & Tree Trimming', 'Hedges and small trees shaped and cleaned up.', ['Hedge and shrub trimming', 'Small tree pruning', 'Cuttings hauled away']),
    ],
    needs: ['Regular mowing', 'Landscaping project', 'Trimming', 'Clean-up'],
  },
  cleaning: {
    label: 'Cleaning', noun: 'cleaning company', schemaType: 'HouseCleaningService', license: null, look: 'friendly',
    blocks: ['service-areas', 'reviews', 'faq'],
    services: [
      svc('House Cleaning', 'Regular home cleaning.', ['Kitchens and bathrooms', 'Dusting and vacuuming', 'Floors mopped']),
      svc('Deep Cleaning', 'A top-to-bottom clean.', ['Inside appliances', 'Baseboards and doors', 'Detail cleaning of kitchens and baths']),
      svc('Move-In / Move-Out', 'Cleaning for moves.', ['Empty-home cleaning', 'Inside cabinets and closets', 'Ready for the next occupant']),
    ],
    needs: ['Regular cleaning', 'Deep clean', 'Move-in or move-out clean'],
  },
  pest: {
    label: 'Pest Control', noun: 'pest control company', schemaType: 'LocalBusiness', license: 'State pest control license', look: 'clean',
    blocks: ['service-areas', 'reviews', 'faq', 'plans'],
    services: [
      svc('General Pest Control', 'Treatment for common household pests.', ['Inspection', 'Interior and exterior treatment', 'Follow-up visits']),
      svc('Termites', 'Termite inspection and treatment.', ['Termite inspection', 'Treatment options explained', 'Inspection reports']),
      svc('Rodents', 'Rodent removal and exclusion.', ['Finding entry points', 'Trapping and removal', 'Sealing entry points']),
    ],
    needs: ['Pest problem', 'Termite inspection', 'Rodents', 'Ongoing service'],
  },
  painter: {
    label: 'Painting', noun: 'painting company', schemaType: 'HousePainter', license: null, look: 'clean',
    blocks: ['service-areas', 'reviews', 'gallery'],
    services: [
      svc('Interior Painting', 'Walls, ceilings and trim.', ['Surface preparation and repairs', 'Walls, ceilings, trim and doors', 'Furniture and floors protected']),
      svc('Exterior Painting', 'House exteriors painted.', ['Pressure washing and scraping', 'Caulking and priming', 'Siding, trim and doors']),
      svc('Cabinet Painting', 'Kitchen and bath cabinets refinished.', ['Cleaning and sanding', 'Priming and painting', 'Hardware removed and refitted']),
    ],
    needs: ['Interior painting', 'Exterior painting', 'Cabinets', 'Something else'],
  },
  handyman: {
    label: 'Handyman', noun: 'handyman service', schemaType: 'HomeAndConstructionBusiness', license: null, look: 'trade',
    blocks: ['service-areas', 'reviews'],
    services: [
      svc('Home Repairs', 'Small repairs around the house.', ['Doors, locks and hinges', 'Drywall patching', 'Fixtures and hardware']),
      svc('Assembly & Installation', 'Furniture, shelves and TVs.', ['Furniture assembly', 'Shelves and mirrors hung', 'TV mounting']),
      svc('Carpentry', 'Trim, decks and small carpentry jobs.', ['Trim and baseboards', 'Deck and fence repairs', 'Small built-ins']),
    ],
    needs: ['Repair', 'Installation', 'Carpentry', 'A list of small jobs'],
  },
  construction: {
    label: 'Construction & Site Work', noun: 'construction company', schemaType: 'GeneralContractor', license: 'State contractor license', look: 'trade',
    blocks: ['service-areas', 'reviews', 'gallery'],
    services: [
      svc('Site Preparation', 'Clearing and preparing land for building.', ['Land clearing', 'Grading and fill', 'Site cleanup']),
      svc('Excavation', 'Digging for foundations, utilities and drainage.', ['Foundation excavation', 'Trenching for utilities', 'Drainage work']),
      svc('Driveways & Hardscape', 'Driveways, pads and paths.', ['Driveway preparation', 'Concrete pads and paths', 'Retaining walls']),
    ],
    needs: ['Site work estimate', 'Excavation', 'Driveway or hardscape', 'Something else'],
  },
  other: {
    label: 'Other local service', noun: 'local business', schemaType: 'LocalBusiness', license: null, look: 'classic',
    blocks: ['service-areas', 'reviews'],
    services: [],
    needs: ['Request a quote', 'A question'],
  },
};

export const TRADE_IDS = Object.keys(TRADES);
