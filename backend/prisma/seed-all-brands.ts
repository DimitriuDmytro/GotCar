import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface BrandData {
  name: string;
  slug: string;
  isPopular?: boolean;
  logoUrl?: string;
  models: string[];
}

const ALL_BRANDS: BrandData[] = [
  // 1. Top Premium & Popular in Ukraine
  {
    name: 'BMW',
    slug: 'bmw',
    isPopular: true,
    logoUrl: 'https://images.unsplash.com/photo-1555353540-64580b51c258?w=100&auto=format&fit=crop&q=80',
    models: [
      '1 Series', '2 Series', '2 Series Gran Coupe', '2 Series Active Tourer',
      '3 Series', '3 Series GT', '4 Series', '4 Series Gran Coupe',
      '5 Series', '5 Series GT', '6 Series', '6 Series Gran Turismo',
      '7 Series', '8 Series',
      'X1', 'X2', 'X3', 'X4', 'X5', 'X5 M', 'X6', 'X6 M', 'X7', 'XM', 'Z4',
      'i3', 'i4', 'i7', 'iX', 'iX1', 'iX3',
      'M2', 'M3', 'M4', 'M5', 'M8'
    ],
  },
  {
    name: 'Mercedes-Benz',
    slug: 'mercedes-benz',
    isPopular: true,
    logoUrl: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=100&auto=format&fit=crop&q=80',
    models: [
      'A-Class', 'B-Class', 'C-Class', 'CLA', 'CLS', 'E-Class', 'S-Class', 'G-Class',
      'GLA', 'GLB', 'GLC', 'GLC Coupe', 'GLE', 'GLE Coupe', 'GLS',
      'Maybach S-Class', 'Maybach GLS', 'SL', 'SLC', 'AMG GT', 'AMG GT 4-Door',
      'EQA', 'EQB', 'EQC', 'EQE', 'EQE SUV', 'EQS', 'EQS SUV',
      'V-Class', 'Vito', 'Sprinter', 'Citan'
    ],
  },
  {
    name: 'Audi',
    slug: 'audi',
    isPopular: true,
    logoUrl: 'https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?w=100&auto=format&fit=crop&q=80',
    models: [
      'A1', 'A3', 'A4', 'A4 Allroad', 'A5', 'A6', 'A6 Allroad', 'A7', 'A8',
      'Q2', 'Q3', 'Q3 Sportback', 'Q4 e-tron', 'Q5', 'Q5 Sportback', 'Q7', 'Q8',
      'e-tron', 'e-tron GT', 'TT', 'R8',
      'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'SQ5', 'SQ7', 'SQ8',
      'RS3', 'RS4', 'RS5', 'RS6', 'RS7', 'RS Q3', 'RS Q8'
    ],
  },
  {
    name: 'Volkswagen',
    slug: 'volkswagen',
    isPopular: true,
    logoUrl: 'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?w=100&auto=format&fit=crop&q=80',
    models: [
      'Arteon', 'Amarok', 'Beetle', 'Caddy', 'CC', 'Crafter',
      'Golf', 'Golf GTI', 'Golf R', 'Golf Alltrack', 'Golf Plus',
      'ID.3', 'ID.4', 'ID.5', 'ID.6', 'ID.7', 'ID.Buzz',
      'Jetta', 'Passat', 'Passat Alltrack', 'Passat CC', 'Polo',
      'Scirocco', 'Sharan', 'T-Cross', 'T-Roc', 'Taigo',
      'Tiguan', 'Tiguan Allspace', 'Touareg', 'Touran',
      'Transporter', 'Multivan', 'Caravelle'
    ],
  },
  {
    name: 'Skoda',
    slug: 'skoda',
    isPopular: true,
    models: [
      'Citigo', 'Fabia', 'Kamiq', 'Karoq', 'Kodiaq',
      'Octavia', 'Octavia RS', 'Octavia Scout',
      'Rapid', 'Roomster', 'Scala', 'Superb', 'Yeti', 'Enyaq iV'
    ],
  },
  {
    name: 'Toyota',
    slug: 'toyota',
    isPopular: true,
    logoUrl: 'https://images.unsplash.com/photo-1629897048514-3dd7414fe72a?w=100&auto=format&fit=crop&q=80',
    models: [
      'Auris', 'Avensis', 'Aygo', 'C-HR', 'Camry', 'Corolla', 'Corolla Cross',
      'FJ Cruiser', 'Fortuner', 'GR86', 'GR Supra', 'GR Yaris',
      'Highlander', 'Hilux', 'Land Cruiser 100', 'Land Cruiser 150 Prado',
      'Land Cruiser 200', 'Land Cruiser 300', 'Mirai', 'Prius', 'Proace',
      'RAV4', 'RAV4 Plug-in', 'Sequoia', 'Sienna', 'Tundra', 'Venza',
      'Yaris', 'Yaris Cross', 'bZ4X'
    ],
  },
  {
    name: 'Lexus',
    slug: 'lexus',
    isPopular: true,
    logoUrl: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=100&auto=format&fit=crop&q=80',
    models: [
      'CT 200h', 'ES 250', 'ES 300h', 'ES 350', 'GS 300', 'GS 350',
      'GX 460', 'GX 550', 'IS 250', 'IS 300', 'LC 500', 'LS 460', 'LS 500',
      'LX 450d', 'LX 570', 'LX 600', 'NX 200t', 'NX 250', 'NX 300h', 'NX 350h',
      'RC 350', 'RX 300', 'RX 350', 'RX 450h', 'RX 500h', 'RZ 450e', 'UX 200', 'UX 250h'
    ],
  },
  {
    name: 'Porsche',
    slug: 'porsche',
    isPopular: true,
    logoUrl: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=100&auto=format&fit=crop&q=80',
    models: [
      '718 Boxster', '718 Cayman', '911 Carrera', '911 Turbo', '911 GT3',
      'Panamera', 'Macan', 'Macan EV', 'Cayenne', 'Cayenne Coupe',
      'Taycan', 'Taycan Cross Turismo'
    ],
  },
  {
    name: 'Tesla',
    slug: 'tesla',
    isPopular: true,
    logoUrl: 'https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=100&auto=format&fit=crop&q=80',
    models: ['Model 3', 'Model Y', 'Model S', 'Model X', 'Cybertruck', 'Roadster'],
  },
  {
    name: 'Volvo',
    slug: 'volvo',
    isPopular: true,
    models: [
      'C40', 'C70', 'S40', 'S60', 'S60 Cross Country', 'S80', 'S90',
      'V40', 'V40 Cross Country', 'V60', 'V60 Cross Country', 'V90', 'V90 Cross Country',
      'XC40', 'XC60', 'XC70', 'XC90', 'EX30', 'EX90'
    ],
  },
  {
    name: 'Land Rover',
    slug: 'land-rover',
    isPopular: true,
    models: [
      'Defender', 'Discovery', 'Discovery Sport', 'Freelander',
      'Range Rover', 'Range Rover Evoque', 'Range Rover Sport', 'Range Rover Velar'
    ],
  },
  {
    name: 'Jaguar',
    slug: 'jaguar',
    isPopular: false,
    models: ['E-Pace', 'F-Pace', 'I-Pace', 'F-Type', 'XE', 'XF', 'XJ', 'XK'],
  },

  // 2. High-Volume Mass Market Brands in Ukraine
  {
    name: 'Renault',
    slug: 'renault',
    isPopular: true,
    models: [
      'Arkana', 'Austral', 'Captur', 'Clio', 'Duster', 'Espace', 'Fluence',
      'Grand Scenic', 'Kadjar', 'Kangoo', 'Koleos', 'Laguna', 'Latitude',
      'Lodgy', 'Logan', 'Megane', 'Sandero', 'Scenic', 'Symbol', 'Talisman',
      'Trafic', 'Twingo', 'Zoe'
    ],
  },
  {
    name: 'Peugeot',
    slug: 'peugeot',
    isPopular: true,
    models: [
      '107', '108', '206', '207', '208', '301', '307', '308', '407', '408',
      '508', '2008', '3008', '4008', '5008', 'Bipper', 'Boxer', 'Expert',
      'Partner', 'Rifter', 'Traveller'
    ],
  },
  {
    name: 'Citroën',
    slug: 'citroen',
    isPopular: true,
    models: [
      'Berlingo', 'C-Elysee', 'C1', 'C3', 'C3 Aircross', 'C4', 'C4 Cactus',
      'C4 Picasso', 'C4 SpaceTourer', 'C5', 'C5 Aircross', 'C5 X',
      'DS3', 'DS4', 'DS5', 'Grand C4 Picasso', 'Jumper', 'Jumpy', 'Nemo', 'SpaceTourer'
    ],
  },
  {
    name: 'Ford',
    slug: 'ford',
    isPopular: true,
    models: [
      'C-Max', 'EcoSport', 'Edge', 'Escape', 'Escort', 'Expedition', 'Explorer',
      'F-150', 'Fiesta', 'Focus', 'Fusion', 'Galaxy', 'Grand C-Max', 'Kuga',
      'Mondeo', 'Mustang', 'Mustang Mach-E', 'Puma', 'Ranger', 'S-Max',
      'Tourneo Connect', 'Tourneo Custom', 'Transit', 'Transit Custom'
    ],
  },
  {
    name: 'Hyundai',
    slug: 'hyundai',
    isPopular: true,
    models: [
      'Accent', 'Coupe', 'Creta', 'Elantra', 'Genesis', 'Getz', 'Grandeur',
      'H-1', 'i10', 'i20', 'i30', 'i40', 'Ioniq', 'Ioniq 5', 'Ioniq 6',
      'ix35', 'ix55', 'Kona', 'Matrix', 'Palisade', 'Santa Fe', 'Sonata',
      'Staria', 'Terracan', 'Tiburon', 'Trajet', 'Tucson', 'Veloster', 'Venue'
    ],
  },
  {
    name: 'Kia',
    slug: 'kia',
    isPopular: true,
    models: [
      'Carens', 'Carnival', 'Ceed', 'Cerato', 'EV6', 'EV9', 'Forte', 'K5',
      'Magentis', 'Mohave', 'Niro', 'Optima', 'Opirus', 'Picanto', 'ProCeed',
      'Rio', 'Sedona', 'Seltos', 'Sephia', 'Shuma', 'Sorento', 'Soul',
      'Spectra', 'Sportage', 'Stinger', 'Stonic', 'Telluride', 'Venga', 'XCeed'
    ],
  },
  {
    name: 'Nissan',
    slug: 'nissan',
    isPopular: true,
    models: [
      '350Z', '370Z', 'Almera', 'Almera Classic', 'Altima', 'Ariya', 'Armada',
      'GT-R', 'Juke', 'Leaf', 'Maxima', 'Micra', 'Murano', 'Navara', 'Note',
      'Pathfinder', 'Patrol', 'Primastar', 'Primera', 'Qashqai', 'Rogue',
      'Sentra', 'Teana', 'Terrano', 'Tiida', 'Versa', 'X-Trail'
    ],
  },
  {
    name: 'Honda',
    slug: 'honda',
    isPopular: true,
    models: [
      'Accord', 'Civic', 'Clarity', 'CR-V', 'CR-Z', 'Crosstour', 'e:NP1', 'e:NS1',
      'Element', 'Fit', 'FR-V', 'HR-V', 'Insight', 'Jazz', 'Legend',
      'Odyssey', 'Pilot', 'Prelude', 'Ridgeline', 'S2000', 'Stream', 'ZR-V'
    ],
  },
  {
    name: 'Mazda',
    slug: 'mazda',
    isPopular: true,
    models: [
      '2', '3', '5', '6', '626',
      'CX-3', 'CX-30', 'CX-5', 'CX-50', 'CX-60', 'CX-7', 'CX-8', 'CX-9', 'CX-90',
      'MPV', 'MX-30', 'MX-5 Miata', 'Premacy', 'RX-8'
    ],
  },
  {
    name: 'Subaru',
    slug: 'subaru',
    isPopular: true,
    models: [
      'Ascent', 'BRZ', 'Forester', 'Impreza', 'Impreza WRX', 'Justy',
      'Legacy', 'Levorg', 'Outback', 'Solterra', 'Tribeca', 'WRX', 'WRX STI',
      'XV', 'Crosstrek'
    ],
  },
  {
    name: 'Mitsubishi',
    slug: 'mitsubishi',
    isPopular: true,
    models: [
      'ASX', 'Colt', 'Eclipse', 'Eclipse Cross', 'Galant', 'Grandis', 'L200',
      'Lancer', 'Lancer Evolution', 'Mirage', 'Outlander', 'Outlander XL',
      'Pajero', 'Pajero Sport', 'Pajero Wagon', 'Space Star'
    ],
  },
  {
    name: 'Suzuki',
    slug: 'suzuki',
    isPopular: true,
    models: [
      'Alto', 'Baleno', 'Grand Vitara', 'Ignis', 'Jimny', 'Kizashi', 'Liana',
      'Splash', 'Swift', 'SX4', 'SX4 S-Cross', 'Vitara', 'XL-7'
    ],
  },
  {
    name: 'Jeep',
    slug: 'jeep',
    isPopular: true,
    models: [
      'Cherokee', 'Commander', 'Compass', 'Gladiator', 'Grand Cherokee',
      'Liberty', 'Patriot', 'Renegade', 'Wrangler', 'Wrangler Unlimited'
    ],
  },
  {
    name: 'Chevrolet',
    slug: 'chevrolet',
    isPopular: true,
    models: [
      'Aveo', 'Blazer', 'Bolt EV', 'Camaro', 'Captiva', 'Colorado', 'Corvette',
      'Cruze', 'Epica', 'Equinox', 'Evanda', 'Impala', 'Lacetti', 'Malibu',
      'Niva', 'Orlando', 'Silverado', 'Spark', 'Suburban', 'Tahoe',
      'Tracker', 'TrailBlazer', 'Traverse', 'Trax', 'Volt'
    ],
  },
  {
    name: 'Dodge',
    slug: 'dodge',
    isPopular: false,
    models: [
      'Caliber', 'Challenger', 'Charger', 'Dakota', 'Dart', 'Durango',
      'Grand Caravan', 'Journey', 'Magnum', 'Nitro', 'Viper'
    ],
  },
  {
    name: 'RAM',
    slug: 'ram',
    isPopular: false,
    models: ['1500', '2500', '3500', 'TRX', 'ProMaster'],
  },
  {
    name: 'MINI',
    slug: 'mini',
    isPopular: false,
    models: [
      'Cooper', 'Cooper S', 'Cooper SE', 'Clubman', 'Countryman',
      'Paceman', 'John Cooper Works'
    ],
  },
  {
    name: 'SEAT',
    slug: 'seat',
    isPopular: false,
    models: [
      'Alhambra', 'Altea', 'Arona', 'Ateca', 'Cordoba', 'Exeo',
      'Ibiza', 'Leon', 'Tarraco', 'Toledo'
    ],
  },
  {
    name: 'Cupra',
    slug: 'cupra',
    isPopular: false,
    models: ['Formentor', 'Born', 'Leon', 'Ateca', 'Tavascan'],
  },
  {
    name: 'Alfa Romeo',
    slug: 'alfa-romeo',
    isPopular: false,
    models: [
      '147', '156', '159', '166', 'Brera', 'Giulietta', 'Giulia',
      'GT', 'MiTo', 'Spider', 'Stelvio', 'Tonale'
    ],
  },
  {
    name: 'Fiat',
    slug: 'fiat',
    isPopular: false,
    models: [
      '500', '500X', '500L', '500e', 'Albea', 'Bravo', 'Croma', 'Doblo',
      'Ducato', 'Fiorino', 'Freemont', 'Grande Punto', 'Linea', 'Panda',
      'Punto', 'Qubo', 'Scudo', 'Sedici', 'Stilo', 'Talento', 'Tipo'
    ],
  },
  {
    name: 'Opel',
    slug: 'opel',
    isPopular: true,
    models: [
      'Adam', 'Agila', 'Antara', 'Astra', 'Cascada', 'Combo', 'Corsa',
      'Crossland X', 'Frontera', 'Grandland X', 'Insignia', 'Meriva', 'Mokka',
      'Movano', 'Omega', 'Signum', 'Tigra', 'Vectra', 'Vivaro', 'Zafira'
    ],
  },
  {
    name: 'Infiniti',
    slug: 'infiniti',
    isPopular: false,
    models: [
      'EX25', 'EX35', 'FX30d', 'FX35', 'FX37', 'FX45', 'FX50',
      'G25', 'G35', 'G37', 'JX35', 'M25', 'M35', 'M37',
      'Q30', 'Q50', 'Q60', 'Q70', 'QX30', 'QX50', 'QX55', 'QX56', 'QX60', 'QX70', 'QX80'
    ],
  },
  {
    name: 'Acura',
    slug: 'acura',
    isPopular: false,
    models: [
      'CL', 'ILX', 'Integra', 'MDX', 'NSX', 'RDX', 'RL', 'RLX',
      'RSX', 'TL', 'TLX', 'TSX', 'ZDX'
    ],
  },
  {
    name: 'Genesis',
    slug: 'genesis',
    isPopular: false,
    models: ['G70', 'G80', 'G90', 'GV60', 'GV70', 'GV80'],
  },
  {
    name: 'Chrysler',
    slug: 'chrysler',
    isPopular: false,
    models: [
      '200', '300', '300C', 'Aspen', 'Pacifica', 'PT Cruiser',
      'Sebring', 'Town & Country', 'Voyager'
    ],
  },
  {
    name: 'Cadillac',
    slug: 'cadillac',
    isPopular: false,
    models: [
      'ATS', 'CTS', 'DTS', 'Escalade', 'Lyriq', 'SRX', 'STS',
      'XT4', 'XT5', 'XT6', 'XTS'
    ],
  },
  {
    name: 'Lincoln',
    slug: 'lincoln',
    isPopular: false,
    models: [
      'Aviator', 'Continental', 'Corsair', 'MKC', 'MKS', 'MKT',
      'MKX', 'MKZ', 'Nautilus', 'Navigator', 'Town Car'
    ],
  },

  // 3. Modern Chinese EV & Crossover Giants (Huge in Ukraine)
  {
    name: 'BYD',
    slug: 'byd',
    isPopular: true,
    models: [
      'Dolphin', 'Han', 'Qin Plus', 'Seal', 'Seagull',
      'Song Plus', 'Song Pro', 'Tang', 'Yuan Plus (Atto 3)',
      'Yangwang U8', 'Frigate 07'
    ],
  },
  {
    name: 'Zeekr',
    slug: 'zeekr',
    isPopular: true,
    models: ['001', '007', '009', 'X', '001 FR'],
  },
  {
    name: 'Geely',
    slug: 'geely',
    isPopular: false,
    models: [
      'Atlas', 'Atlas Pro', 'Coolray', 'Emgrand', 'Emgrand 7',
      'Emgrand X7', 'Geometry C', 'Monjaro', 'Okavango', 'Tugella'
    ],
  },
  {
    name: 'Chery',
    slug: 'chery',
    isPopular: false,
    models: [
      'Amulet', 'Arrizo 7', 'Arrizo 8', 'Beat', 'Eastar', 'Elara', 'Kimo',
      'M11', 'QQ', 'Tiggo', 'Tiggo 2', 'Tiggo 2 Pro', 'Tiggo 4', 'Tiggo 4 Pro',
      'Tiggo 7', 'Tiggo 7 Pro', 'Tiggo 8', 'Tiggo 8 Pro'
    ],
  },
  {
    name: 'Haval',
    slug: 'haval',
    isPopular: false,
    models: ['Dargo', 'H2', 'H6', 'H9', 'Jolion', 'M6'],
  },
  {
    name: 'MG',
    slug: 'mg',
    isPopular: false,
    models: ['3', '4', '5', '6', 'HS', 'Marvel R', 'ONE', 'ZS', 'ZS EV'],
  },
  {
    name: 'smart',
    slug: 'smart',
    isPopular: false,
    models: ['fortwo', 'forfour', 'roadster', '#1', '#3'],
  },

  // 4. Luxury & Supercars
  {
    name: 'Maserati',
    slug: 'maserati',
    isPopular: false,
    models: ['Ghibli', 'GranCabrio', 'GranTurismo', 'Grecale', 'Levante', 'MC20', 'Quattroporte'],
  },
  {
    name: 'Bentley',
    slug: 'bentley',
    isPopular: false,
    models: ['Bentayga', 'Continental GT', 'Flying Spur', 'Mulsanne'],
  },
  {
    name: 'Aston Martin',
    slug: 'aston-martin',
    isPopular: false,
    models: ['DB9', 'DB11', 'DB12', 'DBS', 'DBX', 'Vantage'],
  },
  {
    name: 'Rolls-Royce',
    slug: 'rolls-royce',
    isPopular: false,
    models: ['Cullinan', 'Dawn', 'Ghost', 'Phantom', 'Spectre', 'Wraith'],
  },
  {
    name: 'Ferrari',
    slug: 'ferrari',
    isPopular: false,
    models: ['296 GTB', '458 Italia', '488 GTB', '812 Superfast', 'F8 Tributo', 'Portofino', 'Purosangue', 'Roma', 'SF90 Stradale'],
  },
  {
    name: 'Lamborghini',
    slug: 'lamborghini',
    isPopular: false,
    models: ['Aventador', 'Huracan', 'Revuelto', 'Urus'],
  },

  // 5. Popular Budget & Ukrainian Classics
  {
    name: 'Daewoo',
    slug: 'daewoo',
    isPopular: true,
    models: ['Espero', 'Gentra', 'Lanos', 'Leganza', 'Matiz', 'Nexia', 'Nubira', 'Sens', 'Tacuma'],
  },
  {
    name: 'ЗАЗ',
    slug: 'zaz',
    isPopular: true,
    models: ['1102 Таврія', '1103 Славута', '1105 Дана', 'Forza', 'Lanos', 'Sens', 'Vida'],
  },
  {
    name: 'ВАЗ / Lada',
    slug: 'vaz-lada',
    isPopular: false,
    models: [
      '2101', '2102', '2103', '2104', '2105', '2106', '2107', '2108', '2109', '21099',
      '2110', '2111', '2112', '2113', '2114', '2115',
      'Granta', 'Kalina', 'Largus', 'Niva (4x4)', 'Niva Travel', 'Priora', 'Samara', 'Vesta', 'XRAY'
    ],
  },
  {
    name: 'ГАЗ',
    slug: 'gaz',
    isPopular: false,
    models: ['24 Волга', '3102 Волга', '3110 Волга', 'Газель', 'Соболь'],
  },
  {
    name: 'УАЗ',
    slug: 'uaz',
    isPopular: false,
    models: ['469', '3151', 'Буханка (452)', 'Патріот', 'Хантер'],
  },
];

async function main() {
  console.log(`🚀 Starting comprehensive vehicle brand and model import...`);
  let brandsAdded = 0;
  let modelsAdded = 0;

  for (const b of ALL_BRANDS) {
    const brand = await prisma.brand.upsert({
      where: { name: b.name },
      update: {
        isPopular: Boolean(b.isPopular),
        logoUrl: b.logoUrl || undefined,
      },
      create: {
        name: b.name,
        slug: b.slug,
        isPopular: Boolean(b.isPopular),
        logoUrl: b.logoUrl || null,
      },
    });
    brandsAdded++;

    for (const m of b.models) {
      const modelSlug = m
        .toLowerCase()
        .replace(/[^a-z0-9а-яіїєґ]+/gi, '-')
        .replace(/^-|-$/g, '') || 'model';

      await prisma.model.upsert({
        where: {
          brandId_name: {
            brandId: brand.id,
            name: m,
          },
        },
        update: {},
        create: {
          brandId: brand.id,
          name: m,
          slug: modelSlug,
        },
      });
      modelsAdded++;
    }
  }

  console.log(`✅ Success! Processed ${brandsAdded} brands and seeded ${modelsAdded} total models in database.`);
}

main()
  .catch((e) => {
    console.error('❌ Error during brands seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
