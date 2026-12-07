/**
 * RentSphere - Centralized Mock Data Service (Phase 1 Frontend Demo)
 * ------------------------------------------------------------------
 * Uses localStorage ONLY for non-sensitive demonstration state.
 * Passwords are NEVER persisted in localStorage.
 * In Phase 2, api.js routes these operations to Core PHP + MySQL endpoints.
 */

(function (global) {
  'use strict';

  const STORAGE_KEY = 'rs_demo_db_v1';
  const SESSION_KEY = 'rs_demo_session_v1';

  const DEFAULT_CATEGORIES = [
    {
      id: 'CAT-01',
      name: 'Cameras & Photography',
      slug: 'cameras-photography',
      icon: 'icon-camera',
      description: 'Cinema cameras, full-frame mirrorless bodies, prime lenses, and stabilization rigs.'
    },
    {
      id: 'CAT-02',
      name: 'Laptops & Computers',
      slug: 'laptops-computers',
      icon: 'icon-laptop',
      description: 'High-performance mobile workstations for editing, CAD, events, and corporate sprints.'
    },
    {
      id: 'CAT-03',
      name: 'Projectors',
      slug: 'projectors',
      icon: 'icon-projector',
      description: 'High-lumen laser and 4K conference projectors for auditoriums and boardrooms.'
    },
    {
      id: 'CAT-04',
      name: 'Audio & Sound Equipment',
      slug: 'audio-sound',
      icon: 'icon-audio',
      description: 'Powered PA speakers, digital/analog mixing consoles, and wireless microphone kits.'
    },
    {
      id: 'CAT-05',
      name: 'Construction Tools',
      slug: 'construction-tools',
      icon: 'icon-construction',
      description: 'Precision rotary laser levels, concrete breakers, and site surveying instruments.'
    },
    {
      id: 'CAT-06',
      name: 'Event Equipment',
      slug: 'event-equipment',
      icon: 'icon-event',
      description: 'Stage LED par lighting kits, DMX controllers, modular trusses, and event canopies.'
    },
    {
      id: 'CAT-07',
      name: 'Power Tools',
      slug: 'power-tools',
      icon: 'icon-powertool',
      description: 'Brushless hammer drills, sliding compound miter saws, and industrial rotary tools.'
    },
    {
      id: 'CAT-08',
      name: 'Office Equipment',
      slug: 'office-equipment',
      icon: 'icon-office',
      description: 'Enterprise multifunction printers, 4K video conferencing bars, and office hardware.'
    }
  ];

  const DEFAULT_EQUIPMENT = [
    {
      id: 'EQ-101',
      name: 'Sony FX3 Cinema Line Full-Frame Rig',
      categoryId: 'CAT-01',
      categoryName: 'Cameras & Photography',
      pricePerDay: 3200,
      securityDeposit: 8000,
      totalQuantity: 4,
      condition: 'Excellent',
      availabilityStatus: 'Available',
      featured: true,
      image: 'assets/images/eq-sony-fx3.jpg',
      gallery: ['assets/images/eq-sony-fx3.jpg', 'assets/images/eq-canon-r5.svg', 'assets/images/eq-stage-lighting.svg'],
      shortDescription: '4K 120fps full-frame cinema camera rig with 24-70mm GM II lens, XLR top handle, and dual batteries.',
      description: 'Built for commercial shoots, documentaries, and corporate productions. Includes Sony FX3 body, FE 24-70mm f/2.8 GM II lens, XLR audio handle, 2x CFexpress Type A 160GB cards, and 3x NP-FZ100 batteries in a Pelican hard case.',
      specs: {
        Sensor: 'Full-Frame 10.2MP Exmor R CMOS',
        Video: '4K UHD up to 120fps (10-bit 4:2:2)',
        LensIncluded: 'FE 24-70mm f/2.8 GM II',
        Mount: 'Sony E-Mount',
        Weight: '715g (Body with battery)',
        CaseIncluded: 'Weather-sealed Hard Case'
      },
      terms: 'Valid government ID required at pickup. Sensor and lens elements are inspected upon issue and return. Late returns incur 1.5x daily rental per overdue day.'
    },
    {
      id: 'EQ-102',
      name: 'Canon EOS R5 Mirrorless Pro Kit',
      categoryId: 'CAT-01',
      categoryName: 'Cameras & Photography',
      pricePerDay: 2600,
      securityDeposit: 6500,
      totalQuantity: 5,
      condition: 'Excellent',
      availabilityStatus: 'Available',
      featured: false,
      image: 'assets/images/eq-canon-r5.svg',
      gallery: ['assets/images/eq-canon-r5.svg', 'assets/images/eq-sony-fx3.svg'],
      shortDescription: '45MP full-frame mirrorless kit with RF 24-105mm f/4L IS USM lens and dual card slots.',
      description: 'Ideal for high-resolution commercial photography, weddings, and 8K RAW video workflows. Supplied with RF 24-105mm f/4L lens, dual LP-E6NH batteries, charger, and padded sling case.',
      specs: {
        Sensor: '45MP Full-Frame CMOS',
        Video: '8K RAW / 4K 120fps',
        Stabilization: 'Up to 8-stop In-Body IS',
        LensIncluded: 'RF 24-105mm f/4L IS USM',
        Storage: 'CFexpress Type B + SD UHS-II'
      },
      terms: 'Handle optics with included caps when not shooting. Any liquid or impact damage is assessed against security deposit.'
    },
    {
      id: 'EQ-103',
      name: 'Apple MacBook Pro 16" M3 Max Workstation',
      categoryId: 'CAT-02',
      categoryName: 'Laptops & Computers',
      pricePerDay: 1850,
      securityDeposit: 6000,
      totalQuantity: 6,
      condition: 'Excellent',
      availabilityStatus: 'Available',
      featured: true,
      image: 'assets/images/eq-macbook-pro-16.jpg',
      gallery: ['assets/images/eq-macbook-pro-16.jpg', 'assets/images/eq-dell-precision.svg'],
      shortDescription: '16-inch Liquid Retina XDR workstation with 36GB unified memory and 1TB NVMe SSD.',
      description: 'Engineered for 4K/8K video grading, software hackathons, and on-site DIT workflows. Comes wiped clean with macOS, 140W USB-C fast charger, and protective sleeve.',
      specs: {
        Processor: 'Apple M3 Max (14-Core CPU, 30-Core GPU)',
        Memory: '36GB Unified Memory',
        Storage: '1TB High-Speed SSD',
        Display: '16.2" Liquid Retina XDR (120Hz)',
        Ports: '3x Thunderbolt 4, HDMI, SDXC, MagSafe 3'
      },
      terms: 'Customer must back up all project files before return; devices are securely factory-reset immediately after check-in.'
    },
    {
      id: 'EQ-104',
      name: 'Dell Precision 5680 Mobile Workstation',
      categoryId: 'CAT-02',
      categoryName: 'Laptops & Computers',
      pricePerDay: 1450,
      securityDeposit: 5000,
      totalQuantity: 8,
      condition: 'Good',
      availabilityStatus: 'Available',
      featured: false,
      image: 'assets/images/eq-dell-precision.svg',
      gallery: ['assets/images/eq-dell-precision.svg', 'assets/images/eq-macbook-pro-16.jpg'],
      shortDescription: 'Intel Core i9 mobile workstation with NVIDIA RTX 3500 Ada GPU for CAD and 3D rendering.',
      description: 'Certified Windows 11 Pro workstation tailored for AutoCAD, Revit, SolidWorks, and training bootcamps. Includes 165W USB-C power adapter and carrying bag.',
      specs: {
        Processor: 'Intel Core i9-13900H vPro',
        Graphics: 'NVIDIA RTX 3500 Ada (12GB GDDR6)',
        Memory: '32GB LPDDR5',
        Storage: '1TB PCIe Gen 4 NVMe',
        OS: 'Windows 11 Pro 64-bit'
      },
      terms: 'Do not alter BIOS passwords or install unauthorized firmware. Return with original 165W adapter.'
    },
    {
      id: 'EQ-105',
      name: 'Epson EB-L630U 6200-Lumen Laser Projector',
      categoryId: 'CAT-03',
      categoryName: 'Projectors',
      pricePerDay: 2200,
      securityDeposit: 5000,
      totalQuantity: 4,
      condition: 'Excellent',
      availabilityStatus: 'Available',
      featured: true,
      image: 'assets/images/eq-epson-projector.svg',
      gallery: ['assets/images/eq-epson-projector.svg', 'assets/images/eq-benq-projector.svg'],
      shortDescription: 'WUXGA 6,200-lumen 3LCD laser projector designed for bright conference halls and seminars.',
      description: 'Delivers sharp, high-contrast presentations even in ambient lighting without needing full room blackout. Includes 10m HDMI cable, remote control, and flight case.',
      specs: {
        Brightness: '6,200 ANSI Lumens (Color & White)',
        Resolution: 'WUXGA (1920 x 1200)',
        LightSource: 'Maintenance-free 20,000h Laser',
        Connectivity: '2x HDMI, HDBaseT, VGA, Wireless LAN',
        ThrowRatio: '1.35 - 2.20:1'
      },
      terms: 'Allow 5 minutes cool-down before packing into flight case. Keep air intake vents unobstructed during operation.'
    },
    {
      id: 'EQ-106',
      name: 'BenQ LK936ST 4K Short-Throw Conference Projector',
      categoryId: 'CAT-03',
      categoryName: 'Projectors',
      pricePerDay: 2800,
      securityDeposit: 6000,
      totalQuantity: 3,
      condition: 'Excellent',
      availabilityStatus: 'Available',
      featured: false,
      image: 'assets/images/eq-benq-projector.svg',
      gallery: ['assets/images/eq-benq-projector.svg', 'assets/images/eq-epson-projector.svg'],
      shortDescription: 'True 4K UHD 5,100-lumen short-throw laser projector for exhibitions and tight spaces.',
      description: 'Produces a 120-inch 4K image from under 2.2 meters away, eliminating presenter shadows. Ideal for trade booths, simulation rooms, and boardrooms.',
      specs: {
        Brightness: '5,100 ANSI Lumens',
        Resolution: '4K UHD (3840 x 2160)',
        ThrowRatio: '0.81 - 0.89 Short Throw',
        LensShift: 'Vertical ±60%, Horizontal ±23%',
        Inputs: 'HDMI 2.0, DisplayPort, RJ45'
      },
      terms: 'Use a surge-protected power outlet. Lens cap must be fitted before transport.'
    },
    {
      id: 'EQ-107',
      name: 'JBL EON715 Powered PA Speaker Pair',
      categoryId: 'CAT-04',
      categoryName: 'Audio & Sound Equipment',
      pricePerDay: 2400,
      securityDeposit: 4500,
      totalQuantity: 5,
      condition: 'Good',
      availabilityStatus: 'Available',
      featured: true,
      image: 'assets/images/eq-jbl-pa.svg',
      gallery: ['assets/images/eq-jbl-pa.svg', 'assets/images/eq-yamaha-mixer.svg'],
      shortDescription: 'Dual 15-inch 1300W active PA speakers with tripod stands, XLR cables, and Bluetooth control.',
      description: 'Complete portable sound reinforcement pair suitable for events up to 350 guests. Built-in 3-channel mixer, dbx DSP feedback suppression, and heavy-duty speaker stands included.',
      specs: {
        OutputPower: '1,300W Peak / 650W RMS per speaker',
        DriverSize: '15-inch Woofer + 2414H Compression Driver',
        MaxSPL: '128 dB',
        Included: '2x Speakers, 2x Stands, 2x 10m XLR Cables',
        Bluetooth: 'Bluetooth 5.0 Streaming & App Control'
      },
      terms: 'Keep speakers sheltered from rain or moisture. Do not drive amplifiers continuously into red clip indicators.'
    },
    {
      id: 'EQ-108',
      name: 'Yamaha MG16XU 16-Channel Mixer & Wireless Mic Kit',
      categoryId: 'CAT-04',
      categoryName: 'Audio & Sound Equipment',
      pricePerDay: 1650,
      securityDeposit: 3500,
      totalQuantity: 4,
      condition: 'Excellent',
      availabilityStatus: 'Available',
      featured: false,
      image: 'assets/images/eq-yamaha-mixer.svg',
      gallery: ['assets/images/eq-yamaha-mixer.svg', 'assets/images/eq-jbl-pa.svg'],
      shortDescription: '16-channel mixing console with SPX digital effects paired with 2 UHF wireless handheld mics.',
      description: 'Clean studio-grade D-PRE mic preamps, 1-knob compressors, USB audio interface, and two dual-channel UHF wireless handheld microphones with AA batteries.',
      specs: {
        Channels: '16 (10 Mic / 16 Line)',
        Effects: '24 Built-in SPX Digital Programs',
        WirelessMics: '2x UHF Handheld Transmitters + Receiver',
        USBInterface: '24-bit / 192kHz 2-in/2-out',
        PhantomPower: '+48V Global Switchable'
      },
      terms: 'Return all microphone windscreens, receivers, and power bricks in the foam-lined road case.'
    },
    {
      id: 'EQ-109',
      name: 'Bosch GLL 3-80 CG Green-Beam Laser Level Kit',
      categoryId: 'CAT-05',
      categoryName: 'Construction Tools',
      pricePerDay: 950,
      securityDeposit: 2500,
      totalQuantity: 6,
      condition: 'Excellent',
      availabilityStatus: 'Available',
      featured: false,
      image: 'assets/images/eq-bosch-laser.svg',
      gallery: ['assets/images/eq-bosch-laser.svg', 'assets/images/eq-hilti-breaker.svg'],
      shortDescription: '3x360° high-visibility green laser level with receiver, tripod, and 12V Li-ion battery.',
      description: 'Projects one horizontal and two vertical 360-degree green laser lines up to 120m diameter with receiver. Ideal for false ceilings, partition layout, and floor leveling.',
      specs: {
        LaserDiode: 'Class 2 Green (500-540 nm)',
        WorkingRange: '30m (120m with LR 7 Receiver)',
        Accuracy: '±0.2 mm/m',
        Protection: 'IP54 Dust & Splash Proof',
        Mount: 'BT 150 Aluminum Tripod Included'
      },
      terms: 'Lock the pendulum switch before transporting. Calibration is verified before every rental.'
    },
    {
      id: 'EQ-110',
      name: 'Hilti TE 1000-AVR Heavy Demolition Breaker',
      categoryId: 'CAT-05',
      categoryName: 'Construction Tools',
      pricePerDay: 1900,
      securityDeposit: 5000,
      totalQuantity: 4,
      condition: 'Good',
      availabilityStatus: 'Available',
      featured: true,
      image: 'assets/images/eq-hilti-breaker.svg',
      gallery: ['assets/images/eq-hilti-breaker.svg', 'assets/images/eq-bosch-laser.svg'],
      shortDescription: '26-Joule SDS-Max concrete breaker with active vibration reduction and 2 pointed chisels.',
      description: 'High-impact floor and lower-wall concrete demolition hammer featuring brushless SR motor and Active Vibration Reduction for extended operator comfort.',
      specs: {
        ImpactEnergy: '26 Joules',
        FullHammerFreq: '1,950 impacts/minute',
        ChuckType: 'TE-S Polygon',
        Weight: '12.5 kg',
        Included: '2x Pointed Chisels, 1x Flat Chisel, Trolley Case'
      },
      terms: 'Operators must wear ANSI/ISI safety goggles, ear protection, and steel-toe boots. Operate on 230V 16A supply.'
    },
    {
      id: 'EQ-111',
      name: 'Chauvet Pro LED Par Stage Lighting Kit & DMX',
      categoryId: 'CAT-06',
      categoryName: 'Event Equipment',
      pricePerDay: 1800,
      securityDeposit: 4000,
      totalQuantity: 5,
      condition: 'Excellent',
      availabilityStatus: 'Available',
      featured: false,
      image: 'assets/images/eq-stage-lighting.svg',
      gallery: ['assets/images/eq-stage-lighting.svg', 'assets/images/eq-canopy-truss.svg'],
      shortDescription: '6x RGBWA+UV LED par cans, 2 T-bar lighting stands, DMX cables, and 192-channel controller.',
      description: 'Vibrant flicker-free stage wash lighting package suited for corporate galas, college fests, and video shoots. Supports sound-active, master/slave, or full DMX control.',
      specs: {
        Fixtures: '6x 18x12W Hex-Color LED Par Cans',
        Stands: '2x Heavy-Duty Lighting T-Bar Stands',
        Controller: '192-Channel DMX512 Console',
        Cables: '6x DMX Interconnect + PowerCon Links',
        FlickerFree: 'Yes (Camera Safe PWM)'
      },
      terms: 'Ensure T-bar tripods are weighted or placed on level surfaces away from walkways.'
    },
    {
      id: 'EQ-112',
      name: 'Heavy-Duty Aluminum 10x10 Canopy & Truss System',
      categoryId: 'CAT-06',
      categoryName: 'Event Equipment',
      pricePerDay: 2100,
      securityDeposit: 4500,
      totalQuantity: 3,
      condition: 'Good',
      availabilityStatus: 'Available',
      featured: false,
      image: 'assets/images/eq-canopy-truss.svg',
      gallery: ['assets/images/eq-canopy-truss.svg', 'assets/images/eq-stage-lighting.svg'],
      shortDescription: 'Commercial 3m x 3m waterproof event canopy with 4 cast-iron sandbag weights and truss arch.',
      description: 'Quick-deploy anodized aluminum frame with fire-retardant PVC canopy top and removable sidewalls for outdoor exhibitions, registration desks, and pop-up booths.',
      specs: {
        Footprint: '3.0m x 3.0m (10ft x 10ft)',
        Frame: '40mm Hexagonal Anodized Aluminum',
        Fabric: '500D Waterproof & UV-Resistant PVC',
        Ballast: '4x 15kg Anchor Weights Included',
        SetupTime: 'Approx. 10 Minutes (2 People)'
      },
      terms: 'Always secure all four legs with provided ballast weights. Dismantle canopy during winds exceeding 45 km/h.'
    },
    {
      id: 'EQ-113',
      name: 'Makita 18V LXT Brushless Hammer Drill & Impact Combo',
      categoryId: 'CAT-07',
      categoryName: 'Power Tools',
      pricePerDay: 750,
      securityDeposit: 2000,
      totalQuantity: 9,
      condition: 'Excellent',
      availabilityStatus: 'Available',
      featured: true,
      image: 'assets/images/eq-makita-drill.svg',
      gallery: ['assets/images/eq-makita-drill.svg', 'assets/images/eq-dewalt-saw.svg'],
      shortDescription: '18V brushless 2-tool kit with 2x 5.0Ah batteries, rapid charger, and 35-piece bit set.',
      description: 'Industrial-grade cordless drilling and fastening kit for metal, masonry, and woodwork installations. Includes XPH14 hammer drill, XDT16 impact driver, and Makpac case.',
      specs: {
        Voltage: '18V LXT Lithium-Ion',
        Batteries: '2x 5.0Ah Packs + Rapid Optimum Charger',
        MaxTorque: '141 Nm (Drill) / 180 Nm (Impact)',
        Chuck: '13mm All-Metal Keyless Ratcheting',
        Weight: '2.1 kg with Battery'
      },
      terms: 'Use masonry bits for concrete and HSS bits for steel. Do not force stalled bits.'
    },
    {
      id: 'EQ-114',
      name: 'DeWalt 12-Inch Sliding Compound Miter Saw',
      categoryId: 'CAT-07',
      categoryName: 'Power Tools',
      pricePerDay: 1350,
      securityDeposit: 3500,
      totalQuantity: 4,
      condition: 'Good',
      availabilityStatus: 'Available',
      featured: false,
      image: 'assets/images/eq-dewalt-saw.svg',
      gallery: ['assets/images/eq-dewalt-saw.svg', 'assets/images/eq-makita-drill.svg'],
      shortDescription: '1675W double-bevel 305mm sliding miter saw with XPS cutline LED and folding stand.',
      description: 'High-accuracy crosscutting and mitering for timber framing, exhibition carpentry, and interior fit-outs. Includes 60-tooth carbide blade and dust collection bag.',
      specs: {
        Motor: '1,675W / 3,800 RPM',
        BladeDiameter: '305mm (12-inch) Carbide',
        MiterCapacity: '50° Left / 60° Right',
        BevelCapacity: '49° Left & Right',
        StandIncluded: 'Compact Folding Roller Stand'
      },
      terms: 'Keep blade guard intact at all times. Inspect timber for nails before cutting.'
    },
    {
      id: 'EQ-115',
      name: 'HP LaserJet Enterprise MFP M430f Printer',
      categoryId: 'CAT-08',
      categoryName: 'Office Equipment',
      pricePerDay: 850,
      securityDeposit: 2500,
      totalQuantity: 5,
      condition: 'Excellent',
      availabilityStatus: 'Available',
      featured: false,
      image: 'assets/images/eq-hp-printer.svg',
      gallery: ['assets/images/eq-hp-printer.svg', 'assets/images/eq-poly-conference.svg'],
      shortDescription: 'High-speed monochrome laser print/scan/copy MFP (42 ppm) with duplex ADF and Ethernet.',
      description: 'Reliable office workhorse for temporary project offices, exam centers, and event registration hubs. Supplied with a fresh high-yield toner cartridge (up to 3,000 pages included).',
      specs: {
        PrintSpeed: 'Up to 42 ppm (A4)',
        Functions: 'Print, Scan, Copy, Duplex',
        PaperCapacity: '350 Sheets Standard',
        Connectivity: 'Gigabit Ethernet, USB 2.0, Wi-Fi Direct',
        Touchscreen: '4.3-inch Color Control Panel'
      },
      terms: 'Includes 1,500 pages per rental week; excess toner billed only on bulk print jobs above 3,000 sheets.'
    },
    {
      id: 'EQ-116',
      name: 'Poly Studio X50 All-in-One 4K Video Bar',
      categoryId: 'CAT-08',
      categoryName: 'Office Equipment',
      pricePerDay: 1550,
      securityDeposit: 4000,
      totalQuantity: 3,
      condition: 'Excellent',
      availabilityStatus: 'Available',
      featured: false,
      image: 'assets/images/eq-poly-conference.svg',
      gallery: ['assets/images/eq-poly-conference.svg', 'assets/images/eq-hp-printer.svg'],
      shortDescription: '4K auto-framing conference camera bar with beamforming mic array and TC8 touch controller.',
      description: 'Plug-and-play Teams/Zoom boardroom bar for AGM meetings, hybrid seminars, and executive summits. Includes wall/display mount, HDMI cables, and TC8 tabletop touch panel.',
      specs: {
        Camera: '4K UHD, 120° FOV, 5x Digital Zoom',
        Audio: 'Stereo Speakers + 7.6m Mic Pickup',
        NoiseBlock: 'Poly NoiseBlockAI & Acoustic Fence',
        Controller: 'Poly TC8 PoE Touch Console',
        Compatibility: 'Zoom, Microsoft Teams, USB Device Mode'
      },
      terms: 'Return with PoE injector, TC8 console, and HDMI cables.'
    }
  ];

  const DEFAULT_CUSTOMERS = [
    {
      id: 'CUS-1001',
      name: 'Aarav Sharma',
      email: 'aarav.sharma@example.com',
      phone: '+91 98450 11223',
      address: '42 Indiranagar 100 Feet Road',
      city: 'Bengaluru',
      registrationDate: '2026-08-14',
      status: 'Active'
    },
    {
      id: 'CUS-1002',
      name: 'Priya Nair',
      email: 'priya.nair@example.com',
      phone: '+91 98201 44556',
      address: '18 Bandra West Linking Road',
      city: 'Mumbai',
      registrationDate: '2026-09-03',
      status: 'Active'
    },
    {
      id: 'CUS-1003',
      name: 'Rohan Kulkarni',
      email: 'rohan.k@example.com',
      phone: '+91 97654 33210',
      address: '78 FC Road, Shivajinagar',
      city: 'Pune',
      registrationDate: '2026-09-19',
      status: 'Active'
    },
    {
      id: 'CUS-1004',
      name: 'Sneha Reddy',
      email: 'sneha.reddy@example.com',
      phone: '+91 99081 77889',
      address: '105 Jubilee Hills Road No. 36',
      city: 'Hyderabad',
      registrationDate: '2026-10-02',
      status: 'Active'
    },
    {
      id: 'CUS-1005',
      name: 'Vikram Malhotra',
      email: 'vikram.m@example.com',
      phone: '+91 98112 66778',
      address: '12 Connaught Place Outer Circle',
      city: 'New Delhi',
      registrationDate: '2026-10-18',
      status: 'Active'
    },
    {
      id: 'CUS-1006',
      name: 'Ananya Iyer',
      email: 'ananya.iyer@example.com',
      phone: '+91 98400 55443',
      address: '29 Anna Nagar 2nd Avenue',
      city: 'Chennai',
      registrationDate: '2026-11-01',
      status: 'Active'
    },
    {
      id: 'CUS-1007',
      name: 'Karan Patel',
      email: 'karan.patel@example.com',
      phone: '+91 98250 99887',
      address: '64 SG Highway, Bodakdev',
      city: 'Ahmedabad',
      registrationDate: '2026-11-11',
      status: 'Inactive'
    },
    {
      id: 'CUS-1008',
      name: 'Meera Menon',
      email: 'meera.menon@example.com',
      phone: '+91 94470 22334',
      address: '15 MG Road, Ernakulam',
      city: 'Kochi',
      registrationDate: '2026-11-22',
      status: 'Active'
    }
  ];

  const DEFAULT_BOOKINGS = [
    {
      id: 'BK-2026-001',
      customerId: 'CUS-1001',
      customerName: 'Aarav Sharma',
      equipmentId: 'EQ-101',
      equipmentName: 'Sony FX3 Cinema Line Full-Frame Rig',
      startDate: '2026-11-10',
      endDate: '2026-11-12',
      rentalDays: 3,
      quantity: 1,
      pricePerDay: 3200,
      rentalAmount: 9600,
      securityDeposit: 8000,
      totalAmount: 17600,
      purpose: 'Corporate brand documentary shoot',
      status: 'Returned',
      paymentStatus: 'Paid',
      rejectionReason: '',
      createdAt: '2026-11-08'
    },
    {
      id: 'BK-2026-002',
      customerId: 'CUS-1002',
      customerName: 'Priya Nair',
      equipmentId: 'EQ-103',
      equipmentName: 'Apple MacBook Pro 16" M3 Max Workstation',
      startDate: '2026-11-14',
      endDate: '2026-11-18',
      rentalDays: 5,
      quantity: 2,
      pricePerDay: 1850,
      rentalAmount: 18500,
      securityDeposit: 12000,
      totalAmount: 30500,
      purpose: 'On-site 4K film post-production sprint',
      status: 'Returned',
      paymentStatus: 'Paid',
      rejectionReason: '',
      createdAt: '2026-11-11'
    },
    {
      id: 'BK-2026-003',
      customerId: 'CUS-1003',
      customerName: 'Rohan Kulkarni',
      equipmentId: 'EQ-110',
      equipmentName: 'Hilti TE 1000-AVR Heavy Demolition Breaker',
      startDate: '2026-11-25',
      endDate: '2026-11-29',
      rentalDays: 5,
      quantity: 1,
      pricePerDay: 1900,
      rentalAmount: 9500,
      securityDeposit: 5000,
      totalAmount: 14500,
      purpose: 'Warehouse floor slab renovation',
      status: 'Overdue',
      paymentStatus: 'Paid',
      rejectionReason: '',
      createdAt: '2026-11-22'
    },
    {
      id: 'BK-2026-004',
      customerId: 'CUS-1001',
      customerName: 'Aarav Sharma',
      equipmentId: 'EQ-105',
      equipmentName: 'Epson EB-L630U 6200-Lumen Laser Projector',
      startDate: '2026-12-03',
      endDate: '2026-12-07',
      rentalDays: 5,
      quantity: 1,
      pricePerDay: 2200,
      rentalAmount: 11000,
      securityDeposit: 5000,
      totalAmount: 16000,
      purpose: 'Annual product launch keynote presentation',
      status: 'Active',
      paymentStatus: 'Paid',
      rejectionReason: '',
      createdAt: '2026-11-29'
    },
    {
      id: 'BK-2026-005',
      customerId: 'CUS-1004',
      customerName: 'Sneha Reddy',
      equipmentId: 'EQ-107',
      equipmentName: 'JBL EON715 Powered PA Speaker Pair',
      startDate: '2026-12-04',
      endDate: '2026-12-06',
      rentalDays: 3,
      quantity: 1,
      pricePerDay: 2400,
      rentalAmount: 7200,
      securityDeposit: 4500,
      totalAmount: 11700,
      purpose: 'Tech meetup & panel discussion audio',
      status: 'Active',
      paymentStatus: 'Paid',
      rejectionReason: '',
      createdAt: '2026-12-01'
    },
    {
      id: 'BK-2026-006',
      customerId: 'CUS-1005',
      customerName: 'Vikram Malhotra',
      equipmentId: 'EQ-113',
      equipmentName: 'Makita 18V LXT Brushless Hammer Drill & Impact Combo',
      startDate: '2026-12-01',
      endDate: '2026-12-03',
      rentalDays: 3,
      quantity: 2,
      pricePerDay: 750,
      rentalAmount: 4500,
      securityDeposit: 4000,
      totalAmount: 8500,
      purpose: 'Trade show booth fabrication',
      status: 'Overdue',
      paymentStatus: 'Unpaid',
      rejectionReason: '',
      createdAt: '2026-11-28'
    },
    {
      id: 'BK-2026-007',
      customerId: 'CUS-1001',
      customerName: 'Aarav Sharma',
      equipmentId: 'EQ-107',
      equipmentName: 'JBL EON715 Powered PA Speaker Pair',
      startDate: '2026-12-10',
      endDate: '2026-12-12',
      rentalDays: 3,
      quantity: 1,
      pricePerDay: 2400,
      rentalAmount: 7200,
      securityDeposit: 4500,
      totalAmount: 11700,
      purpose: 'Design conference townhall audio setup',
      status: 'Approved',
      paymentStatus: 'Unpaid',
      rejectionReason: '',
      createdAt: '2026-12-03'
    },
    {
      id: 'BK-2026-008',
      customerId: 'CUS-1001',
      customerName: 'Aarav Sharma',
      equipmentId: 'EQ-103',
      equipmentName: 'Apple MacBook Pro 16" M3 Max Workstation',
      startDate: '2026-12-15',
      endDate: '2026-12-17',
      rentalDays: 3,
      quantity: 1,
      pricePerDay: 1850,
      rentalAmount: 5550,
      securityDeposit: 6000,
      totalAmount: 11550,
      purpose: 'Video editing workshop',
      status: 'Pending',
      paymentStatus: 'Unpaid',
      rejectionReason: '',
      createdAt: '2026-12-05'
    },
    {
      id: 'BK-2026-009',
      customerId: 'CUS-1006',
      customerName: 'Ananya Iyer',
      equipmentId: 'EQ-111',
      equipmentName: 'Chauvet Pro LED Par Stage Lighting Kit & DMX',
      startDate: '2026-12-14',
      endDate: '2026-12-16',
      rentalDays: 3,
      quantity: 2,
      pricePerDay: 1800,
      rentalAmount: 10800,
      securityDeposit: 8000,
      totalAmount: 18800,
      purpose: 'College cultural night stage lighting',
      status: 'Pending',
      paymentStatus: 'Unpaid',
      rejectionReason: '',
      createdAt: '2026-12-04'
    },
    {
      id: 'BK-2026-010',
      customerId: 'CUS-1008',
      customerName: 'Meera Menon',
      equipmentId: 'EQ-116',
      equipmentName: 'Poly Studio X50 All-in-One 4K Video Bar',
      startDate: '2026-12-09',
      endDate: '2026-12-11',
      rentalDays: 3,
      quantity: 1,
      pricePerDay: 1550,
      rentalAmount: 4650,
      securityDeposit: 4000,
      totalAmount: 8650,
      purpose: 'Quarterly board hybrid AGM',
      status: 'Approved',
      paymentStatus: 'Paid',
      rejectionReason: '',
      createdAt: '2026-12-02'
    },
    {
      id: 'BK-2026-011',
      customerId: 'CUS-1007',
      customerName: 'Karan Patel',
      equipmentId: 'EQ-112',
      equipmentName: 'Heavy-Duty Aluminum 10x10 Canopy & Truss System',
      startDate: '2026-11-20',
      endDate: '2026-11-21',
      rentalDays: 2,
      quantity: 2,
      pricePerDay: 2100,
      rentalAmount: 8400,
      securityDeposit: 9000,
      totalAmount: 17400,
      purpose: 'Outdoor expo booth',
      status: 'Rejected',
      paymentStatus: 'Unpaid',
      rejectionReason: 'Insufficient verified ID documentation on file.',
      createdAt: '2026-11-18'
    },
    {
      id: 'BK-2026-012',
      customerId: 'CUS-1002',
      customerName: 'Priya Nair',
      equipmentId: 'EQ-102',
      equipmentName: 'Canon EOS R5 Mirrorless Pro Kit',
      startDate: '2026-11-26',
      endDate: '2026-11-27',
      rentalDays: 2,
      quantity: 1,
      pricePerDay: 2600,
      rentalAmount: 5200,
      securityDeposit: 6500,
      totalAmount: 11700,
      purpose: 'Architectural interior photography',
      status: 'Cancelled',
      paymentStatus: 'Unpaid',
      rejectionReason: '',
      createdAt: '2026-11-23'
    },
    {
      id: 'BK-2026-013',
      customerId: 'CUS-1004',
      customerName: 'Sneha Reddy',
      equipmentId: 'EQ-108',
      equipmentName: 'Yamaha MG16XU 16-Channel Mixer & Wireless Mic Kit',
      startDate: '2026-10-20',
      endDate: '2026-10-22',
      rentalDays: 3,
      quantity: 1,
      pricePerDay: 1650,
      rentalAmount: 4950,
      securityDeposit: 3500,
      totalAmount: 8450,
      purpose: 'Live acoustic session recording',
      status: 'Returned',
      paymentStatus: 'Paid',
      rejectionReason: '',
      createdAt: '2026-10-17'
    },
    {
      id: 'BK-2026-014',
      customerId: 'CUS-1003',
      customerName: 'Rohan Kulkarni',
      equipmentId: 'EQ-109',
      equipmentName: 'Bosch GLL 3-80 CG Green-Beam Laser Level Kit',
      startDate: '2026-12-12',
      endDate: '2026-12-14',
      rentalDays: 3,
      quantity: 2,
      pricePerDay: 950,
      rentalAmount: 5700,
      securityDeposit: 5000,
      totalAmount: 10700,
      purpose: 'Commercial interior partition alignment',
      status: 'Pending',
      paymentStatus: 'Unpaid',
      rejectionReason: '',
      createdAt: '2026-12-05'
    }
  ];

  const DEFAULT_PAYMENTS = [
    {
      id: 'PAY-2026-001',
      bookingId: 'BK-2026-001',
      customerId: 'CUS-1001',
      customerName: 'Aarav Sharma',
      rentalAmount: 9600,
      securityDeposit: 8000,
      totalAmount: 17600,
      method: 'UPI',
      status: 'Paid',
      paymentDate: '2026-11-09',
      reference: 'UPI-4319082211'
    },
    {
      id: 'PAY-2026-002',
      bookingId: 'BK-2026-002',
      customerId: 'CUS-1002',
      customerName: 'Priya Nair',
      rentalAmount: 18500,
      securityDeposit: 12000,
      totalAmount: 30500,
      method: 'UPI',
      status: 'Paid',
      paymentDate: '2026-11-13',
      reference: 'UPI-8823019412'
    },
    {
      id: 'PAY-2026-003',
      bookingId: 'BK-2026-003',
      customerId: 'CUS-1003',
      customerName: 'Rohan Kulkarni',
      rentalAmount: 9500,
      securityDeposit: 5000,
      totalAmount: 14500,
      method: 'Cash',
      status: 'Paid',
      paymentDate: '2026-11-25',
      reference: 'CASH-RC-003'
    },
    {
      id: 'PAY-2026-004',
      bookingId: 'BK-2026-004',
      customerId: 'CUS-1001',
      customerName: 'Aarav Sharma',
      rentalAmount: 11000,
      securityDeposit: 5000,
      totalAmount: 16000,
      method: 'UPI',
      status: 'Paid',
      paymentDate: '2026-12-03',
      reference: 'UPI-6712300981'
    },
    {
      id: 'PAY-2026-005',
      bookingId: 'BK-2026-005',
      customerId: 'CUS-1004',
      customerName: 'Sneha Reddy',
      rentalAmount: 7200,
      securityDeposit: 4500,
      totalAmount: 11700,
      method: 'UPI',
      status: 'Paid',
      paymentDate: '2026-12-04',
      reference: 'UPI-9902145520'
    },
    {
      id: 'PAY-2026-006',
      bookingId: 'BK-2026-010',
      customerId: 'CUS-1008',
      customerName: 'Meera Menon',
      rentalAmount: 4650,
      securityDeposit: 4000,
      totalAmount: 8650,
      method: 'Cash',
      status: 'Paid',
      paymentDate: '2026-12-04',
      reference: 'CASH-RC-010'
    },
    {
      id: 'PAY-2026-007',
      bookingId: 'BK-2026-013',
      customerId: 'CUS-1004',
      customerName: 'Sneha Reddy',
      rentalAmount: 4950,
      securityDeposit: 3500,
      totalAmount: 8450,
      method: 'UPI',
      status: 'Paid',
      paymentDate: '2026-10-19',
      reference: 'UPI-1129083341'
    }
  ];

  const DEFAULT_RETURNS = [
    {
      id: 'RET-2026-001',
      bookingId: 'BK-2026-001',
      equipmentId: 'EQ-101',
      equipmentName: 'Sony FX3 Cinema Line Full-Frame Rig',
      customerName: 'Aarav Sharma',
      expectedReturnDate: '2026-11-12',
      actualReturnDate: '2026-11-12',
      condition: 'Excellent',
      lateDays: 0,
      lateCharge: 0,
      damageCharge: 0,
      securityDeposit: 8000,
      refundableDeposit: 8000,
      notes: 'All accessories, batteries, and CFexpress cards verified intact.'
    },
    {
      id: 'RET-2026-002',
      bookingId: 'BK-2026-002',
      equipmentId: 'EQ-103',
      equipmentName: 'Apple MacBook Pro 16" M3 Max Workstation',
      customerName: 'Priya Nair',
      expectedReturnDate: '2026-11-18',
      actualReturnDate: '2026-11-19',
      condition: 'Good',
      lateDays: 1,
      lateCharge: 3700,
      damageCharge: 0,
      securityDeposit: 12000,
      refundableDeposit: 8300,
      notes: 'Returned 1 day late; 1 day late rental fee deducted from deposit.'
    },
    {
      id: 'RET-2026-003',
      bookingId: 'BK-2026-013',
      equipmentId: 'EQ-108',
      equipmentName: 'Yamaha MG16XU 16-Channel Mixer & Wireless Mic Kit',
      customerName: 'Sneha Reddy',
      expectedReturnDate: '2026-10-22',
      actualReturnDate: '2026-10-22',
      condition: 'Excellent',
      lateDays: 0,
      lateCharge: 0,
      damageCharge: 0,
      securityDeposit: 3500,
      refundableDeposit: 3500,
      notes: 'Clean return with both wireless mics tested.'
    }
  ];

  function clone(data) {
    return JSON.parse(JSON.stringify(data));
  }

  function getInitialData() {
    return {
      categories: clone(DEFAULT_CATEGORIES),
      equipment: clone(DEFAULT_EQUIPMENT),
      customers: clone(DEFAULT_CUSTOMERS),
      bookings: clone(DEFAULT_BOOKINGS),
      payments: clone(DEFAULT_PAYMENTS),
      returns: clone(DEFAULT_RETURNS),
      inquiries: []
    };
  }

  function loadDB() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const init = getInitialData();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(init));
        return init;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.equipment) || !Array.isArray(parsed.categories)) {
        const init = getInitialData();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(init));
        return init;
      }
      return parsed;
    } catch (e) {
      return getInitialData();
    }
  }

  function saveDB(db) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (e) {
      // Fallback if localStorage quota exceeded
    }
  }

  function resetDB() {
    const init = getInitialData();
    saveDB(init);
    return init;
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function setSession(sessionObj) {
    // Store ONLY non-sensitive display metadata (no passwords or secrets)
    if (!sessionObj) {
      localStorage.removeItem(SESSION_KEY);
      return;
    }
    const safeSession = {
      role: sessionObj.role,
      id: sessionObj.id,
      name: sessionObj.name,
      email: sessionObj.email,
      demoMode: true
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(safeSession));
  }

  global.RentSphereMock = {
    STORAGE_KEY,
    SESSION_KEY,
    loadDB,
    saveDB,
    resetDB,
    getSession,
    setSession
  };
})(window);
